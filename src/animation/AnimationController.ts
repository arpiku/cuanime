import { AnimationStep, Algorithm, WmmaShape } from "./types";
import { NaiveGemmAnimator } from "./NaiveGemmAnimator";
import { MultiThreadGemmAnimator } from "./MultiThreadGemmAnimator";
import { WmmaGemmAnimator } from "./WmmaGemmAnimator";

type Animator = NaiveGemmAnimator | MultiThreadGemmAnimator | WmmaGemmAnimator;

export class AnimationController {
  playing = false;
  speed = 2;
  algorithm: Algorithm = "naive";
  matrixSize = 32;
  threadCount = 4;
  wmmaShape: WmmaShape = { m: 16, n: 16, k: 16 };
  currentStepIndex = 0;

  private animator: Animator;
  private accumulator = 0;
  private onStepChange?: (step: AnimationStep, stepIndex: number, totalSteps: number) => void;
  private completedC: Set<string> = new Set();
  private currentStep: AnimationStep | null = null;

  constructor(onStepChange?: (step: AnimationStep, stepIndex: number, totalSteps: number) => void) {
    this.onStepChange = onStepChange;
    this.animator = this.createAnimator();
  }

  private createAnimator(): Animator {
    const s = this.matrixSize;
    if (this.algorithm === "naive") {
      return new NaiveGemmAnimator(s, s, s);
    } else if (this.algorithm === "multithread") {
      return new MultiThreadGemmAnimator(s, s, s, this.threadCount);
    } else {
      return new WmmaGemmAnimator(s, s, s, this.wmmaShape.m, this.wmmaShape.n, this.wmmaShape.k);
    }
  }

  private getStepsPerSecond(): number {
    const base = this.algorithm === "naive" ? 15 : this.algorithm === "multithread" ? 12 : 8;
    return base * Math.max(1, this.matrixSize / 32);
  }

  regenerate(): void {
    this.animator = this.createAnimator();
    this.currentStepIndex = 0;
    this.completedC.clear();
    this.accumulator = 0;
    this.currentStep = null;
    const firstStep = this.animator.next();
    if (firstStep) {
      this.processCompletedCells(firstStep);
      this.currentStep = this.enrichStep(firstStep);
    }
    this.emitStep();
  }

  private processCompletedCells(step: AnimationStep): void {
    for (const [r, c] of step.completedC) {
      this.completedC.add(`${r},${c}`);
    }
  }

  private enrichStep(step: AnimationStep): AnimationStep {
    const allCompleted: [number, number][] = [];
    for (const key of this.completedC) {
      const [r, c] = key.split(",").map(Number);
      allCompleted.push([r, c]);
    }
    return { ...step, completedC: allCompleted };
  }

  private emitStep(): void {
    if (this.onStepChange && this.currentStep) {
      this.onStepChange(this.currentStep, this.currentStepIndex, this.animator.totalSteps);
    }
  }

  setCallback(cb: (step: AnimationStep, stepIndex: number, totalSteps: number) => void): void {
    this.onStepChange = cb;
  }

  play(): void {
    this.playing = true;
  }

  pause(): void {
    this.playing = false;
  }

  togglePlay(): void {
    this.playing = !this.playing;
  }

  stepForward(): void {
    if (this.currentStepIndex < this.animator.totalSteps - 1) {
      const step = this.animator.next();
      if (step) {
        this.processCompletedCells(step);
        this.currentStep = this.enrichStep(step);
        this.currentStepIndex++;
        this.emitStep();
      }
    }
  }

  reset(): void {
    this.regenerate();
    this.playing = false;
  }

  setSpeed(s: number): void {
    this.speed = s;
  }

  setAlgorithm(a: Algorithm): void {
    this.algorithm = a;
    this.regenerate();
  }

  setMatrixSize(s: number): void {
    this.matrixSize = s;
    this.regenerate();
  }

  setThreadCount(t: number): void {
    this.threadCount = t;
    this.regenerate();
  }

  setWmmaShape(shape: WmmaShape): void {
    this.wmmaShape = shape;
    this.regenerate();
  }

  update(dt: number): void {
    if (!this.playing) return;

    this.accumulator += dt;
    const stepInterval = 1.0 / (this.getStepsPerSecond() * this.speed);

    while (this.accumulator >= stepInterval) {
      this.accumulator -= stepInterval;
      if (this.currentStepIndex < this.animator.totalSteps - 1) {
        const step = this.animator.next();
        if (step) {
          this.processCompletedCells(step);
          this.currentStep = this.enrichStep(step);
          this.currentStepIndex++;
        }
      } else {
        this.playing = false;
        this.emitStep();
        break;
      }
    }

    this.emitStep();
  }

  getCurrentStep(): AnimationStep {
    if (!this.currentStep) {
      const step = this.animator.next();
      if (step) {
        this.processCompletedCells(step);
        this.currentStep = this.enrichStep(step);
      }
    }
    return this.currentStep!;
  }

  isFinished(): boolean {
    return this.currentStepIndex >= this.animator.totalSteps - 1;
  }

  getTotalSteps(): number {
    return this.animator.totalSteps;
  }
}
import { AnimationStep } from "./types";

export class NaiveGemmAnimator {
  readonly m: number;
  readonly n: number;
  readonly k: number;
  readonly totalSteps: number;

  private i = 0;
  private j = 0;
  private kk = -1;
  private completed = false;

  constructor(m: number, n: number, k: number) {
    this.m = m;
    this.n = n;
    this.k = k;
    this.totalSteps = m * n * (k + 1);
  }

  get currentStep(): number {
    if (this.completed) return this.totalSteps - 1;
    const stepsPerCell = this.k + 1;
    const cellIndex = this.i * this.n + this.j;
    return cellIndex * stepsPerCell + this.kk + 1;
  }

  reset(): void {
    this.i = 0;
    this.j = 0;
    this.kk = -1;
    this.completed = false;
  }

  next(): AnimationStep | null {
    if (this.completed) return null;

    this.kk++;
    if (this.kk < this.k) {
      return {
        highlightA: [[this.i, this.kk]],
        highlightB: [[this.kk, this.j]],
        highlightC: [[this.i, this.j]],
        activeK: this.kk,
        tileK: null,
        completedC: [],
        description: `C[${this.i}][${this.j}] += A[${this.i}][${this.kk}] * B[${this.kk}][${this.j}]  (k=${this.kk})`,
      };
    }

    const ci = this.i;
    const cj = this.j;
    const step: AnimationStep = {
      highlightA: [],
      highlightB: [],
      highlightC: [[ci, cj]],
      activeK: null,
      tileK: null,
      completedC: [[ci, cj]],
      description: `C[${ci}][${cj}] computed`,
    };

    this.kk = -1;
    this.j++;
    if (this.j >= this.n) {
      this.j = 0;
      this.i++;
      if (this.i >= this.m) {
        this.completed = true;
      }
    }

    return step;
  }

  isFinished(): boolean {
    return this.completed;
  }
}
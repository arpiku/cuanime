import { AnimationStep } from "./types";

export class MultiThreadGemmAnimator {
  readonly m: number;
  readonly n: number;
  readonly k: number;
  readonly threadCount: number;
  readonly totalSteps: number;

  private i = 0;
  private jStart = 0;
  private kk = -1;
  private completed = false;

  constructor(m: number, n: number, k: number, threadCount: number) {
    this.m = m;
    this.n = n;
    this.k = k;
    this.threadCount = Math.min(threadCount, n);
    this.totalSteps = m * Math.ceil(n / this.threadCount) * (k + 1);
  }

  get currentStep(): number {
    if (this.completed) return this.totalSteps - 1;
    const stepsPerBatch = this.k + 1;
    const batchCol = Math.floor(this.jStart / this.threadCount);
    const batchIndex = this.i * Math.ceil(this.n / this.threadCount) + batchCol;
    return batchIndex * stepsPerBatch + this.kk + 1;
  }

  reset(): void {
    this.i = 0;
    this.jStart = 0;
    this.kk = -1;
    this.completed = false;
  }

  next(): AnimationStep | null {
    if (this.completed) return null;

    this.kk++;

    if (this.kk < this.k) {
      const actualThreads = Math.min(this.threadCount, this.n - this.jStart);
      const aCells: [number, number][] = [[this.i, this.kk]];
      const bCells: [number, number][] = [];
      const cCells: [number, number][] = [];

      for (let t = 0; t < actualThreads; t++) {
        const j = this.jStart + t;
        bCells.push([this.kk, j]);
        cCells.push([this.i, j]);
      }

      return {
        highlightA: aCells,
        highlightB: bCells,
        highlightC: cCells,
        activeK: this.kk,
        tileK: null,
        completedC: [],
        description: `Threads 0-${actualThreads - 1}: C[${this.i}][${this.jStart}-${this.jStart + actualThreads - 1}] += A[${this.i}][${this.kk}] * B[${this.kk}][${this.jStart}-${this.jStart + actualThreads - 1}]  (k=${this.kk})`,
      };
    }

    const ci = this.i;
    const cjStart = this.jStart;
    const actualThreads = Math.min(this.threadCount, this.n - this.jStart);
    const cCells: [number, number][] = [];
    for (let t = 0; t < actualThreads; t++) {
      cCells.push([ci, cjStart + t]);
    }

    const step: AnimationStep = {
      highlightA: [],
      highlightB: [],
      highlightC: cCells,
      activeK: null,
      tileK: null,
      completedC: cCells,
      description: `Threads 0-${actualThreads - 1}: C[${ci}][${cjStart}-${cjStart + actualThreads - 1}] computed`,
    };

    this.kk = -1;
    this.jStart += this.threadCount;
    if (this.jStart >= this.n) {
      this.jStart = 0;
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
import { AnimationStep } from "./types";

export class WmmaGemmAnimator {
  readonly m: number;
  readonly n: number;
  readonly k: number;
  readonly tileM: number;
  readonly tileN: number;
  readonly tileK: number;
  readonly tilesM: number;
  readonly tilesN: number;
  readonly tilesK: number;
  readonly totalSteps: number;

  private ti = 0;
  private tj = 0;
  private tk = -1;
  private completed = false;

  constructor(m: number, n: number, k: number, tileM: number, tileN: number, tileK: number) {
    this.m = m;
    this.n = n;
    this.k = k;
    this.tileM = Math.min(tileM, m);
    this.tileN = Math.min(tileN, n);
    this.tileK = Math.min(tileK, k);
    this.tilesM = Math.ceil(m / this.tileM);
    this.tilesN = Math.ceil(n / this.tileN);
    this.tilesK = Math.ceil(k / this.tileK);
    this.totalSteps = this.tilesM * this.tilesN * (this.tilesK + 1);
  }

  get currentStep(): number {
    if (this.completed) return this.totalSteps - 1;
    const stepsPerTile = this.tilesK + 1;
    const tileIndex = this.ti * this.tilesN + this.tj;
    return tileIndex * stepsPerTile + this.tk + 1;
  }

  reset(): void {
    this.ti = 0;
    this.tj = 0;
    this.tk = -1;
    this.completed = false;
  }

  next(): AnimationStep | null {
    if (this.completed) return null;

    this.tk++;
    if (this.tk < this.tilesK) {
      const rowStart = this.ti * this.tileM;
      const colStart = this.tj * this.tileN;
      const kStart = this.tk * this.tileK;
      const rowEnd = Math.min(rowStart + this.tileM, this.m);
      const colEnd = Math.min(colStart + this.tileN, this.n);
      const kEnd = Math.min(kStart + this.tileK, this.k);

      const aCells: [number, number][] = [];
      const bCells: [number, number][] = [];
      const cCells: [number, number][] = [];

      for (let ii = rowStart; ii < rowEnd; ii++) {
        for (let kk = kStart; kk < kEnd; kk++) {
          aCells.push([ii, kk]);
        }
      }
      for (let kk = kStart; kk < kEnd; kk++) {
        for (let jj = colStart; jj < colEnd; jj++) {
          bCells.push([kk, jj]);
        }
      }
      for (let ii = rowStart; ii < rowEnd; ii++) {
        for (let jj = colStart; jj < colEnd; jj++) {
          cCells.push([ii, jj]);
        }
      }

      return {
        highlightA: aCells,
        highlightB: bCells,
        highlightC: cCells,
        activeK: null,
        tileK: this.tk,
        completedC: [],
        description: `WMMA ${this.tileM}×${this.tileN}×${this.tileK}: Tile C[${this.ti},${this.tj}] += A[${this.ti},${this.tk}] * B[${this.tk},${this.tj}]`,
      };
    }

    const rowStart = this.ti * this.tileM;
    const colStart = this.tj * this.tileN;
    const rowEnd = Math.min(rowStart + this.tileM, this.m);
    const colEnd = Math.min(colStart + this.tileN, this.n);
    const cCells: [number, number][] = [];
    for (let ii = rowStart; ii < rowEnd; ii++) {
      for (let jj = colStart; jj < colEnd; jj++) {
        cCells.push([ii, jj]);
      }
    }

    const step: AnimationStep = {
      highlightA: [],
      highlightB: [],
      highlightC: cCells,
      activeK: null,
      tileK: null,
      completedC: cCells,
      description: `Tile C[${this.ti},${this.tj}] computed`,
    };

    this.tk = -1;
    this.tj++;
    if (this.tj >= this.tilesN) {
      this.tj = 0;
      this.ti++;
      if (this.ti >= this.tilesM) {
        this.completed = true;
      }
    }

    return step;
  }

  isFinished(): boolean {
    return this.completed;
  }
}
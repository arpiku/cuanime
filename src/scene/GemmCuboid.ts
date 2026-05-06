import * as THREE from "three";
import { MatrixFace } from "./MatrixFace";
import { GridLines } from "./GridLines";

export class GemmCuboid {
  faceA: MatrixFace;
  faceB: MatrixFace;
  faceC: MatrixFace;
  gridA: GridLines;
  gridB: GridLines;
  gridC: GridLines;
  group: THREE.Group;

  private m: number;
  private n: number;
  private k: number;
  private cellSize: number;
  private gap: number;

  constructor(m: number, n: number, k: number, cellSize = 1, gap = 0.05) {
    this.m = m;
    this.n = n;
    this.k = k;
    this.cellSize = cellSize;
    this.gap = gap;
    this.group = new THREE.Group();

    this.faceC = new MatrixFace(m, n, "xy", cellSize, gap);
    this.faceA = new MatrixFace(m, k, "yz", cellSize, gap);
    this.faceB = new MatrixFace(k, n, "xz", cellSize, gap);

    this.gridC = new GridLines(m, n, "xy", cellSize, gap);
    this.gridA = new GridLines(m, k, "yz", cellSize, gap);
    this.gridB = new GridLines(k, n, "xz", cellSize, gap);

    this.group.add(this.faceC.getObject());
    this.group.add(this.faceA.getObject());
    this.group.add(this.faceB.getObject());
    this.group.add(this.gridC.getObject());
    this.group.add(this.gridA.getObject());
    this.group.add(this.gridB.getObject());

    this.centerGroup();
  }

  private centerGroup(): void {
    const step = this.cellSize + this.gap;
    const hs = this.cellSize / 2;

    const cx = ((this.n - 1) * step) / 2;
    const cy = ((this.m - 1) * step) / 2;
    const cz = -((this.k - 1) * step) / 2;

    this.group.position.set(-cx, -cy, -cz);
  }

  resetAll(): void {
    this.faceA.resetAll();
    this.faceB.resetAll();
    this.faceC.resetAll();
  }

  getCellWorldPosition(face: MatrixFace, row: number, col: number): THREE.Vector3 {
    return face.cellPosition(row, col);
  }

  resize(m: number, n: number, k: number): void {
    this.m = m;
    this.n = n;
    this.k = k;

    this.group.remove(this.faceA.getObject());
    this.group.remove(this.faceB.getObject());
    this.group.remove(this.faceC.getObject());
    this.group.remove(this.gridA.getObject());
    this.group.remove(this.gridB.getObject());
    this.group.remove(this.gridC.getObject());

    this.faceA.dispose();
    this.faceB.dispose();
    this.faceC.dispose();
    this.gridA.dispose();
    this.gridB.dispose();
    this.gridC.dispose();

    this.faceC = new MatrixFace(m, n, "xy", this.cellSize, this.gap);
    this.faceA = new MatrixFace(m, k, "yz", this.cellSize, this.gap);
    this.faceB = new MatrixFace(k, n, "xz", this.cellSize, this.gap);
    this.gridC = new GridLines(m, n, "xy", this.cellSize, this.gap);
    this.gridA = new GridLines(m, k, "yz", this.cellSize, this.gap);
    this.gridB = new GridLines(k, n, "xz", this.cellSize, this.gap);

    this.group.add(this.faceA.getObject());
    this.group.add(this.faceB.getObject());
    this.group.add(this.faceC.getObject());
    this.group.add(this.gridA.getObject());
    this.group.add(this.gridB.getObject());
    this.group.add(this.gridC.getObject());

    this.centerGroup();
  }

  dispose(): void {
    this.faceA.dispose();
    this.faceB.dispose();
    this.faceC.dispose();
    this.gridA.dispose();
    this.gridB.dispose();
    this.gridC.dispose();
  }
}
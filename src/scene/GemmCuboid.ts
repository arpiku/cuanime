import * as THREE from "three";
import { MatrixFace } from "./MatrixFace";
import { GridLines } from "./GridLines";
import { FaceBorder } from "./FaceBorder";
import { createTextSprite, disposeTextSprite } from "@/utils/labels";
import { PALETTE } from "@/utils/colors";

const FACE_GAP = 0.15;

export class GemmCuboid {
  faceA: MatrixFace;
  faceB: MatrixFace;
  faceC: MatrixFace;
  gridA: GridLines;
  gridB: GridLines;
  gridC: GridLines;
  borderA: FaceBorder;
  borderB: FaceBorder;
  borderC: FaceBorder;
  group: THREE.Group;

  containerA: THREE.Group;
  containerB: THREE.Group;
  containerC: THREE.Group;

  private labelA: ReturnType<typeof createTextSprite> | null = null;
  private labelB: ReturnType<typeof createTextSprite> | null = null;
  private labelC: ReturnType<typeof createTextSprite> | null = null;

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

    this.containerC = new THREE.Group();
    this.containerA = new THREE.Group();
    this.containerB = new THREE.Group();

    this.containerC.position.set(0, 0, FACE_GAP);
    this.containerA.position.set(-FACE_GAP, 0, 0);
    this.containerB.position.set(0, -FACE_GAP, 0);

    this.faceC = new MatrixFace(m, n, "xy", cellSize, gap, PALETTE.defaultCellC);
    this.faceA = new MatrixFace(m, k, "yz", cellSize, gap, PALETTE.defaultCellA);
    this.faceB = new MatrixFace(k, n, "xz", cellSize, gap, PALETTE.defaultCellB);

    this.gridC = new GridLines(m, n, "xy", cellSize, gap);
    this.gridA = new GridLines(m, k, "yz", cellSize, gap);
    this.gridB = new GridLines(k, n, "xz", cellSize, gap);

    this.borderC = new FaceBorder(m, n, "xy", cellSize, gap, PALETTE.highlightC);
    this.borderA = new FaceBorder(m, k, "yz", cellSize, gap, PALETTE.highlightA);
    this.borderB = new FaceBorder(k, n, "xz", cellSize, gap, PALETTE.highlightB);

    this.containerC.add(this.faceC.getObject());
    this.containerC.add(this.gridC.getObject());
    this.containerC.add(this.borderC.getObject());

    this.containerA.add(this.faceA.getObject());
    this.containerA.add(this.gridA.getObject());
    this.containerA.add(this.borderA.getObject());

    this.containerB.add(this.faceB.getObject());
    this.containerB.add(this.gridB.getObject());
    this.containerB.add(this.borderB.getObject());

    this.group.add(this.containerC);
    this.group.add(this.containerA);
    this.group.add(this.containerB);

    this.createLabels();

    this.centerGroup();
  }

  private createLabels(): void {
    this.disposeLabels();

    this.labelA = createTextSprite(`A (${this.m}×${this.k})`, "#00ff88");
    this.labelB = createTextSprite(`B (${this.k}×${this.n})`, "#00ccff");
    this.labelC = createTextSprite(`C (${this.m}×${this.n})`, "#ff006e");

    this.positionLabel(this.labelA, "yz");
    this.positionLabel(this.labelB, "xz");
    this.positionLabel(this.labelC, "xy");

    this.containerA.add(this.labelA.sprite);
    this.containerB.add(this.labelB.sprite);
    this.containerC.add(this.labelC.sprite);
  }

  private positionLabel(label: ReturnType<typeof createTextSprite>, plane: "xy" | "yz" | "xz"): void {
    const step = this.cellSize + this.gap;
    const offset = 2.5;

    switch (plane) {
      case "xy": {
        const cx = ((this.n - 1) * step) / 2;
        const cy = ((this.m - 1) * step) / 2;
        label.sprite.position.set(cx, cy, offset);
        break;
      }
      case "yz": {
        const cy = ((this.m - 1) * step) / 2;
        const cz = -((this.k - 1) * step) / 2;
        label.sprite.position.set(-offset, cy, cz);
        break;
      }
      case "xz": {
        const cx = ((this.n - 1) * step) / 2;
        const cz = -((this.k - 1) * step) / 2;
        label.sprite.position.set(cx, -offset, cz);
        break;
      }
    }
  }

  private disposeLabels(): void {
    if (this.labelA) {
      this.containerA.remove(this.labelA.sprite);
      disposeTextSprite(this.labelA);
      this.labelA = null;
    }
    if (this.labelB) {
      this.containerB.remove(this.labelB.sprite);
      disposeTextSprite(this.labelB);
      this.labelB = null;
    }
    if (this.labelC) {
      this.containerC.remove(this.labelC.sprite);
      disposeTextSprite(this.labelC);
      this.labelC = null;
    }
  }

  private centerGroup(): void {
    const step = this.cellSize + this.gap;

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
    const local = face.cellPosition(row, col);
    if (face === this.faceC) {
      return local.add(this.containerC.position);
    } else if (face === this.faceA) {
      return local.add(this.containerA.position);
    } else {
      return local.add(this.containerB.position);
    }
  }

  resize(m: number, n: number, k: number): void {
    this.m = m;
    this.n = n;
    this.k = k;

    this.containerC.remove(this.faceC.getObject());
    this.containerC.remove(this.gridC.getObject());
    this.containerC.remove(this.borderC.getObject());
    this.containerA.remove(this.faceA.getObject());
    this.containerA.remove(this.gridA.getObject());
    this.containerA.remove(this.borderA.getObject());
    this.containerB.remove(this.faceB.getObject());
    this.containerB.remove(this.gridB.getObject());
    this.containerB.remove(this.borderB.getObject());

    this.faceA.dispose();
    this.faceB.dispose();
    this.faceC.dispose();
    this.gridA.dispose();
    this.gridB.dispose();
    this.gridC.dispose();
    this.borderA.dispose();
    this.borderB.dispose();
    this.borderC.dispose();

    this.faceC = new MatrixFace(m, n, "xy", this.cellSize, this.gap, PALETTE.defaultCellC);
    this.faceA = new MatrixFace(m, k, "yz", this.cellSize, this.gap, PALETTE.defaultCellA);
    this.faceB = new MatrixFace(k, n, "xz", this.cellSize, this.gap, PALETTE.defaultCellB);
    this.gridC = new GridLines(m, n, "xy", this.cellSize, this.gap);
    this.gridA = new GridLines(m, k, "yz", this.cellSize, this.gap);
    this.gridB = new GridLines(k, n, "xz", this.cellSize, this.gap);
    this.borderC = new FaceBorder(m, n, "xy", this.cellSize, this.gap, PALETTE.highlightC);
    this.borderA = new FaceBorder(m, k, "yz", this.cellSize, this.gap, PALETTE.highlightA);
    this.borderB = new FaceBorder(k, n, "xz", this.cellSize, this.gap, PALETTE.highlightB);

    this.containerC.add(this.faceC.getObject());
    this.containerC.add(this.gridC.getObject());
    this.containerC.add(this.borderC.getObject());
    this.containerA.add(this.faceA.getObject());
    this.containerA.add(this.gridA.getObject());
    this.containerA.add(this.borderA.getObject());
    this.containerB.add(this.faceB.getObject());
    this.containerB.add(this.gridB.getObject());
    this.containerB.add(this.borderB.getObject());

    this.createLabels();

    this.centerGroup();
  }

  dispose(): void {
    this.faceA.dispose();
    this.faceB.dispose();
    this.faceC.dispose();
    this.gridA.dispose();
    this.gridB.dispose();
    this.gridC.dispose();
    this.borderA.dispose();
    this.borderB.dispose();
    this.borderC.dispose();
    this.disposeLabels();
  }
}
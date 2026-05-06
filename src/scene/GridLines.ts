import * as THREE from "three";
import { PALETTE } from "@/utils/colors";

type FacePlane = "xy" | "yz" | "xz";

export class GridLines {
  object: THREE.LineSegments;
  private rows: number;
  private cols: number;
  private plane: FacePlane;
  private group: THREE.Group;

  constructor(rows: number, cols: number, plane: FacePlane, cellSize = 1, gap = 0.05) {
    this.rows = rows;
    this.cols = cols;
    this.plane = plane;
    this.group = new THREE.Group();

    const step = cellSize + gap;
    const hs = cellSize / 2;
    const positions: number[] = [];

    const addLine = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
      positions.push(x1, y1, z1, x2, y2, z2);
    };

    if (plane === "xy") {
      const xMin = -hs;
      const xMax = (cols - 1) * step + hs;
      const yMin = -hs;
      const yMax = (rows - 1) * step + hs;

      for (let r = 0; r <= rows; r++) {
        const y = -hs + r * step;
        addLine(xMin, y, 0, xMax, y, 0);
      }
      for (let c = 0; c <= cols; c++) {
        const x = -hs + c * step;
        addLine(x, yMin, 0, x, yMax, 0);
      }
    } else if (plane === "yz") {
      const yMin = -hs;
      const yMax = (rows - 1) * step + hs;
      const zNear = hs;
      const zFar = -((cols - 1) * step + hs);

      for (let r = 0; r <= rows; r++) {
        const y = -hs + r * step;
        addLine(0, y, zNear, 0, y, zFar);
      }
      for (let c = 0; c <= cols; c++) {
        const z = -(c * step);
        const zLo = z - hs;
        const zHi = z + hs;
        addLine(0, yMin, zLo, 0, yMax, zLo);
        if (c < cols) {
          addLine(0, yMin, zHi, 0, yMax, zHi);
        }
      }
    } else {
      const xMin = -hs;
      const xMax = (cols - 1) * step + hs;
      const zNear = hs;
      const zFar = -((rows - 1) * step + hs);

      for (let r = 0; r <= rows; r++) {
        const z = -(r * step);
        const zLo = z - hs;
        const zHi = z + hs;
        addLine(xMin, 0, zLo, xMax, 0, zLo);
        if (r < rows) {
          addLine(xMin, 0, zHi, xMax, 0, zHi);
        }
      }
      for (let c = 0; c <= cols; c++) {
        const x = -hs + c * step;
        addLine(x, 0, zNear, x, 0, zFar);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    const material = new THREE.LineBasicMaterial({
      color: PALETTE.gridLine,
      transparent: true,
      opacity: 0.4,
    });

    this.object = new THREE.LineSegments(geometry, material);
    this.group.add(this.object);
  }

  getObject(): THREE.Object3D {
    return this.group;
  }

  dispose(): void {
    this.object.geometry.dispose();
    (this.object.material as THREE.LineBasicMaterial).dispose();
  }
}
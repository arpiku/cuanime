import * as THREE from "three";

type FacePlane = "xy" | "yz" | "xz";

export class FaceBorder {
  object: THREE.LineSegments;
  private group: THREE.Group;

  constructor(
    rows: number,
    cols: number,
    plane: FacePlane,
    cellSize: number,
    gap: number,
    color: number
  ) {
    this.group = new THREE.Group();

    const step = cellSize + gap;
    const pad = cellSize / 2 + gap;

    const positions: number[] = [];
    const corners = computeCorners(rows, cols, plane, step, pad);

    for (let i = 0; i < 4; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 4];
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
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

function computeCorners(
  rows: number,
  cols: number,
  plane: FacePlane,
  step: number,
  pad: number
): THREE.Vector3[] {
  switch (plane) {
    case "xy": {
      const xMin = -pad;
      const xMax = (cols - 1) * step + pad;
      const yMin = -pad;
      const yMax = (rows - 1) * step + pad;
      return [
        new THREE.Vector3(xMin, yMax, 0),
        new THREE.Vector3(xMax, yMax, 0),
        new THREE.Vector3(xMax, yMin, 0),
        new THREE.Vector3(xMin, yMin, 0),
      ];
    }
    case "yz": {
      const yMin = -pad;
      const yMax = (rows - 1) * step + pad;
      const zMin = -((cols - 1) * step + pad);
      const zMax = pad;
      return [
        new THREE.Vector3(0, yMax, zMax),
        new THREE.Vector3(0, yMax, zMin),
        new THREE.Vector3(0, yMin, zMin),
        new THREE.Vector3(0, yMin, zMax),
      ];
    }
    case "xz": {
      const xMin = -pad;
      const xMax = (cols - 1) * step + pad;
      const zMin = -((rows - 1) * step + pad);
      const zMax = pad;
      return [
        new THREE.Vector3(xMin, 0, zMax),
        new THREE.Vector3(xMax, 0, zMax),
        new THREE.Vector3(xMax, 0, zMin),
        new THREE.Vector3(xMin, 0, zMin),
      ];
    }
  }
}
import * as THREE from "three";
import { PALETTE, hexToArray } from "@/utils/colors";

type FacePlane = "xy" | "yz" | "xz";

export class MatrixFace {
  mesh: THREE.InstancedMesh;
  rows: number;
  cols: number;
  plane: FacePlane;
  cellSize: number;
  gap: number;
  defaultColor: number;

  private colorAttr: THREE.InstancedBufferAttribute;
  private opacityAttr: THREE.InstancedBufferAttribute;
  private emissiveAttr: THREE.InstancedBufferAttribute;
  private colors: Float32Array;
  private opacities: Float32Array;
  private emissives: Float32Array;
  private group: THREE.Group;

  constructor(
    rows: number,
    cols: number,
    plane: FacePlane,
    cellSize = 1,
    gap = 0.05,
    defaultColor?: number
  ) {
    this.rows = rows;
    this.cols = cols;
    this.plane = plane;
    this.cellSize = cellSize;
    this.gap = gap;
    this.defaultColor = defaultColor ?? PALETTE.defaultCell;
    this.group = new THREE.Group();

    const geometry = new THREE.PlaneGeometry(cellSize, cellSize);
    const totalCells = rows * cols;
    const dc = hexToArray(this.defaultColor);

    this.colors = new Float32Array(totalCells * 3);
    this.opacities = new Float32Array(totalCells);
    this.emissives = new Float32Array(totalCells);

    for (let i = 0; i < totalCells; i++) {
      this.colors[i * 3] = dc[0];
      this.colors[i * 3 + 1] = dc[1];
      this.colors[i * 3 + 2] = dc[2];
      this.opacities[i] = 1.0;
      this.emissives[i] = 0.0;
    }

    this.colorAttr = new THREE.InstancedBufferAttribute(this.colors, 3);
    this.opacityAttr = new THREE.InstancedBufferAttribute(this.opacities, 1);
    this.emissiveAttr = new THREE.InstancedBufferAttribute(this.emissives, 1);

    const material = new THREE.ShaderMaterial({
      vertexShader: `
        attribute vec3 aColor;
        attribute float aOpacity;
        attribute float aEmissive;
        varying vec3 vColor;
        varying float vOpacity;
        varying float vEmissive;
        void main() {
          vColor = aColor;
          vOpacity = aOpacity;
          vEmissive = aEmissive;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vOpacity;
        varying float vEmissive;
        void main() {
          vec3 color = vColor + vColor * vEmissive * 2.0;
          gl_FragColor = vec4(color, vOpacity);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mesh = new THREE.InstancedMesh(geometry, material, totalCells);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute("aColor", this.colorAttr);
    this.geometry.setAttribute("aOpacity", this.opacityAttr);
    this.geometry.setAttribute("aEmissive", this.emissiveAttr);

    this.positionCells();
    this.group.add(this.mesh);
  }

  get geometry(): THREE.InstancedBufferGeometry {
    return this.mesh.geometry as THREE.InstancedBufferGeometry;
  }

  private faceQuaternion(): THREE.Quaternion {
    switch (this.plane) {
      case "xy":
        return new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0));
      case "yz":
        return new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
      case "xz":
        return new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    }
  }

  private positionCells(): void {
    const stepSize = this.cellSize + this.gap;
    const matrix = new THREE.Matrix4();
    const quat = this.faceQuaternion();
    const scale = new THREE.Vector3(1, 1, 1);

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const idx = r * this.cols + c;
        const pos = this.cellPosition(r, c, stepSize);
        matrix.compose(pos, quat, scale);
        this.mesh.setMatrixAt(idx, matrix);
      }
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }

  cellPosition(row: number, col: number, stepSize?: number): THREE.Vector3 {
    const s = stepSize ?? (this.cellSize + this.gap);

    switch (this.plane) {
      case "xy":
        return new THREE.Vector3(col * s, (this.rows - 1 - row) * s, 0);
      case "yz":
        return new THREE.Vector3(0, (this.rows - 1 - row) * s, -(col * s));
      case "xz":
        return new THREE.Vector3(col * s, 0, -(row * s));
    }
  }

  centerPosition(): THREE.Vector3 {
    const s = this.cellSize + this.gap;
    switch (this.plane) {
      case "xy":
        return new THREE.Vector3(((this.cols - 1) * s) / 2, ((this.rows - 1) * s) / 2, 0);
      case "yz":
        return new THREE.Vector3(0, ((this.rows - 1) * s) / 2, -((this.cols - 1) * s) / 2);
      case "xz":
        return new THREE.Vector3(((this.cols - 1) * s) / 2, 0, -((this.rows - 1) * s) / 2);
    }
  }

  getObject(): THREE.Object3D {
    return this.group;
  }

  resetAll(): void {
    const dc = hexToArray(this.defaultColor);
    for (let i = 0; i < this.rows * this.cols; i++) {
      this.colors[i * 3] = dc[0];
      this.colors[i * 3 + 1] = dc[1];
      this.colors[i * 3 + 2] = dc[2];
      this.opacities[i] = 1.0;
      this.emissives[i] = 0.0;
    }
    this.colorAttr.needsUpdate = true;
    this.opacityAttr.needsUpdate = true;
    this.emissiveAttr.needsUpdate = true;
  }

  setCellColor(row: number, col: number, color: number, emissive = 0.0): void {
    const idx = row * this.cols + col;
    if (idx < 0 || idx >= this.rows * this.cols) return;
    const [r, g, b] = hexToArray(color);
    this.colors[idx * 3] = r;
    this.colors[idx * 3 + 1] = g;
    this.colors[idx * 3 + 2] = b;
    this.emissives[idx] = emissive;
    this.colorAttr.needsUpdate = true;
    this.emissiveAttr.needsUpdate = true;
  }

  setCellsColor(cells: [number, number][], color: number, emissive = 0.0): void {
    const [cr, cg, cb] = hexToArray(color);
    for (const [r, c] of cells) {
      const idx = r * this.cols + c;
      if (idx < 0 || idx >= this.rows * this.cols) continue;
      this.colors[idx * 3] = cr;
      this.colors[idx * 3 + 1] = cg;
      this.colors[idx * 3 + 2] = cb;
      this.emissives[idx] = emissive;
    }
    this.colorAttr.needsUpdate = true;
    this.emissiveAttr.needsUpdate = true;
  }

  resize(rows: number, cols: number): void {
    this.rows = rows;
    this.cols = cols;
    this.group.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.ShaderMaterial).dispose();

    const newFace = new MatrixFace(rows, cols, this.plane, this.cellSize, this.gap, this.defaultColor);
    this.mesh = newFace.mesh;
    this.colors = newFace.colors;
    this.opacities = newFace.opacities;
    this.emissives = newFace.emissives;
    this.colorAttr = newFace.colorAttr;
    this.opacityAttr = newFace.opacityAttr;
    this.emissiveAttr = newFace.emissiveAttr;
    this.group.add(this.mesh);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.ShaderMaterial).dispose();
  }
}
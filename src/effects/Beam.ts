import * as THREE from "three";
import { PALETTE } from "@/utils/colors";

export class Beam {
  line: THREE.Line;
  private geometry: THREE.BufferGeometry;
  private material: THREE.LineBasicMaterial;
  private points: THREE.Vector3[];
  private progress: number = 0;
  private active: boolean = false;

  constructor() {
    this.geometry = new THREE.BufferGeometry();
    this.material = new THREE.LineBasicMaterial({
      color: PALETTE.activeBeam,
      transparent: true,
      opacity: 0.9,
      linewidth: 2,
    });
    this.line = new THREE.Line(this.geometry, this.material);
    this.line.visible = false;
    this.points = [];
  }

  setObject3D(obj: THREE.Object3D): void {
    // no-op, line is added externally
  }

  setPath(points: THREE.Vector3[]): void {
    this.points = points;
    this.progress = 0;
    this.active = true;
    this.line.visible = true;
    this.updateGeometry();
  }

  updateProgress(t: number): void {
    this.progress = Math.min(t, 1.0);

    const opacity = 0.5 + 0.5 * Math.sin(this.progress * Math.PI);
    this.material.opacity = opacity;

    this.updateGeometry();
  }

  private updateGeometry(): void {
    if (this.points.length < 2) return;

    const startIdx = Math.floor(this.progress * (this.points.length - 1));
    const fraction = this.progress * (this.points.length - 1) - startIdx;

    const visiblePoints: THREE.Vector3[] = [];
    for (let i = 0; i <= startIdx && i < this.points.length - 1; i++) {
      visiblePoints.push(this.points[i].clone());
    }

    if (startIdx < this.points.length - 1) {
      const p0 = this.points[startIdx];
      const p1 = this.points[startIdx + 1];
      visiblePoints.push(new THREE.Vector3().lerpVectors(p0, p1, fraction));
    }

    if (visiblePoints.length < 2) {
      this.line.visible = false;
      return;
    }

    const positions = new Float32Array(visiblePoints.length * 3);
    visiblePoints.forEach((p, i) => {
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });

    this.geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    this.geometry.attributes.position.needsUpdate = true;
  }

  hide(): void {
    this.active = false;
    this.line.visible = false;
    this.points = [];
    this.progress = 0;
  }

  isActive(): boolean {
    return this.active;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
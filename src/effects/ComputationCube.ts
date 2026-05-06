import * as THREE from "three";
import { PALETTE } from "@/utils/colors";

export class ComputationCube {
  group: THREE.Group;
  private mesh: THREE.Mesh;
  private edges: THREE.LineSegments;
  private meshMaterial: THREE.MeshBasicMaterial;
  private edgeMaterial: THREE.LineBasicMaterial;
  private baseSize: THREE.Vector3;
  private visible: boolean = false;

  constructor() {
    this.group = new THREE.Group();
    this.baseSize = new THREE.Vector3(1, 1, 1);

    const geometry = new THREE.BoxGeometry(1, 1, 1);

    this.meshMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.activeBeam,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(geometry, this.meshMaterial);
    this.mesh.visible = false;

    const edgeGeo = new THREE.EdgesGeometry(geometry);
    this.edgeMaterial = new THREE.LineBasicMaterial({
      color: PALETTE.activeBeam,
      transparent: true,
      opacity: 0.95,
    });
    this.edges = new THREE.LineSegments(edgeGeo, this.edgeMaterial);
    this.edges.visible = false;

    this.group.add(this.mesh);
    this.group.add(this.edges);
  }

  show(position: THREE.Vector3, size: THREE.Vector3): void {
    this.visible = true;
    this.mesh.visible = true;
    this.edges.visible = true;

    this.baseSize.copy(size);
    this.group.position.copy(position);
    this.mesh.scale.copy(size);
    this.edges.scale.copy(size);
  }

  hide(): void {
    this.visible = false;
    this.mesh.visible = false;
    this.edges.visible = false;
  }

  update(): void {
    if (!this.visible) return;
    this.mesh.scale.copy(this.baseSize);
    this.edges.scale.copy(this.baseSize);
  }

  isVisible(): boolean {
    return this.visible;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.meshMaterial.dispose();
    this.edges.geometry.dispose();
    this.edgeMaterial.dispose();
  }
}
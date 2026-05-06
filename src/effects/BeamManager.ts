import * as THREE from "three";
import { Beam } from "@/effects/Beam";

export class BeamManager {
  beams: Beam[];
  private poolSize: number;
  private group: THREE.Group;

  constructor(poolSize = 16) {
    this.poolSize = poolSize;
    this.group = new THREE.Group();
    this.beams = [];

    for (let i = 0; i < poolSize; i++) {
      const beam = new Beam();
      this.beams.push(beam);
      this.group.add(beam.line);
    }
  }

  getObject(): THREE.Object3D {
    return this.group;
  }

  hideAll(): void {
    for (const beam of this.beams) {
      beam.hide();
    }
  }

  getBeam(index: number): Beam {
    if (index >= this.beams.length) {
      const beam = new Beam();
      this.beams.push(beam);
      this.group.add(beam.line);
    }
    return this.beams[index];
  }

  dispose(): void {
    for (const beam of this.beams) {
      beam.dispose();
    }
  }
}
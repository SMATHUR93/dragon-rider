import * as THREE from 'three';
import { SimpleGun } from './SimpleGun';

export class DoubleGun {
  constructor() {
    this.gun1 = new SimpleGun();
    this.gun2 = new SimpleGun();
    this.gun2.mesh.position.y += 14;
    this.mesh = new THREE.Group();
    this.mesh.add(this.gun1.mesh);
    this.mesh.add(this.gun2.mesh);
  }
  downtime() { return 0.15; }
  damage()   { return this.gun1.damage() + this.gun2.damage(); }
  getMuzzleWorldPos() { return this.gun1.getMuzzleWorldPos(); }
}

import * as THREE from 'three';

const flameMat = () => new THREE.MeshStandardMaterial({
  color: 0xff6600, flatShading: true, roughness: 0.4, metalness: 0.3,
});

export class FlameGun {
  constructor() {
    this.mesh = FlameGun.createMesh();
    this._lastShot = 0;
  }
  static createMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 22), flameMat());
    body.rotation.z = Math.PI / 2; g.add(body);
    // Wider flared nozzle tip
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(6, 3, 12), flameMat());
    tip.rotation.z = Math.PI / 2; tip.position.x = 17; g.add(tip);
    return g;
  }
  isFlame()  { return true; }
  downtime() { return 0.08; }
  damage()   { return 2; }
  getMuzzleWorldPos() {
    const v = new THREE.Vector3();
    this.mesh.getWorldPosition(v);
    return v.add(new THREE.Vector3(25, 0, 0));
  }
}

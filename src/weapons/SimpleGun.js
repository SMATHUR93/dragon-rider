import * as THREE from 'three';

const metalMat = () => new THREE.MeshStandardMaterial({
  color: 0x222222, flatShading: true, roughness: 0.5, metalness: 1.0,
});

export class SimpleGun {
  constructor() {
    this.mesh = SimpleGun.createMesh();
    this.mesh.position.set(25, -8, 28);
    this._lastShot = 0;
  }
  static createMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 20), metalMat());
    body.rotation.z = Math.PI / 2; g.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 20), metalMat());
    barrel.rotation.z = Math.PI / 2; barrel.position.x = 20; g.add(barrel);
    return g;
  }
  downtime() { return 0.1; }
  damage()   { return 1; }
  // Returns world-space muzzle position for use by caller
  getMuzzleWorldPos() {
    const v = new THREE.Vector3();
    this.mesh.getWorldPosition(v);
    return v.add(new THREE.Vector3(25, 0, 0));
  }
}

import * as THREE from 'three';

const metalMat = () => new THREE.MeshStandardMaterial({
  color: 0x222222, flatShading: true, roughness: 0.5, metalness: 1.0,
});

export class BetterGun {
  constructor() {
    this.mesh = BetterGun.createMesh();
    this.mesh.position.set(-3, -5, 28);
  }
  static createMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 30), metalMat());
    body.rotation.z = Math.PI / 2; body.position.x = 15; g.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 20), metalMat());
    barrel.rotation.z = Math.PI / 2; barrel.position.x = 40; g.add(barrel);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 7.5), metalMat());
    tip.rotation.z = Math.PI / 2; tip.position.x = 53.75; g.add(tip);
    return g;
  }
  downtime() { return 0.1; }
  damage()   { return 5; }
  getMuzzleWorldPos() {
    const v = new THREE.Vector3();
    this.mesh.getWorldPosition(v);
    return v.add(new THREE.Vector3(57, 0, 0));
  }
}

import { useMemo, forwardRef, useImperativeHandle } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const FLAME_POOL    = 50;
const STANDARD_POOL = 30;
const MAX_DIST      = 4000;

const makeSlots = (n) => Array.from({ length: n }, () => ({
  active:    false,
  damage:    1,
  speed:     300,
  tag:       'aerial',
  direction: new THREE.Vector3(1, 0, 0),
  meshRef:   { current: null },
}));

const ProjectilesHolder = forwardRef((_, ref) => {
  const flamePool    = useMemo(() => makeSlots(FLAME_POOL),    []);
  const standardPool = useMemo(() => makeSlots(STANDARD_POOL), []);

  const flameMeshRefs    = useMemo(() => Array.from({ length: FLAME_POOL    }, () => ({ current: null })), []);
  const standardMeshRefs = useMemo(() => Array.from({ length: STANDARD_POOL }, () => ({ current: null })), []);

  function spawnInto(pool, damage, pos, dir, speed, tag, isFlame) {
    const slot = pool.find(p => !p.active);
    if (!slot) return;
    slot.active    = true;
    slot.damage    = damage;
    slot.speed     = speed;
    slot.tag       = tag;
    slot.direction.copy(dir).normalize();
    const m = slot.meshRef.current;
    if (m) {
      m.position.copy(pos);
      if (isFlame) {
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), slot.direction);
      }
      m.visible = true;
    }
  }

  useImperativeHandle(ref, () => ({
    // style: 'flame' | 'standard' (default 'standard')
    spawnProjectile(damage, pos, dir, speed, tag = 'aerial', style = 'standard') {
      if (style === 'flame') {
        spawnInto(flamePool, damage, pos, dir, speed, tag, true);
      } else {
        spawnInto(standardPool, damage, pos, dir, speed, tag, false);
      }
    },

    getActive() {
      const fromPool = (pool) => pool
        .filter(p => p.active && p.meshRef.current)
        .map(p => ({
          mesh:   p.meshRef.current,
          damage: p.damage,
          tag:    p.tag,
          deactivate() { p.active = false; p.meshRef.current.visible = false; },
        }));
      return [...fromPool(flamePool), ...fromPool(standardPool)];
    },
  }));

  useFrame((_, delta) => {
    const allPools = [flamePool, standardPool];
    for (const pool of allPools) {
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        const m = p.meshRef.current;
        if (!m) continue;
        m.position.addScaledVector(p.direction, p.speed * delta);
        const r2 = m.position.x * m.position.x + m.position.z * m.position.z;
        if (r2 > MAX_DIST * MAX_DIST) { p.active = false; m.visible = false; }
      }
    }
  });

  return (
    <>
      {/* Flame projectiles — long tapered orange */}
      {flamePool.map((p, i) => (
        <mesh
          key={`f${i}`}
          ref={el => { flameMeshRefs[i].current = el; p.meshRef = flameMeshRefs[i]; }}
          visible={false}
        >
          <cylinderGeometry args={[5, 0.5, 200, 8]} />
          <meshBasicMaterial color={0xff5500} transparent opacity={0.9} />
        </mesh>
      ))}

      {/* Standard projectiles — compact yellow cylinder for enemies/castle */}
      {standardPool.map((p, i) => (
        <mesh
          key={`s${i}`}
          ref={el => { standardMeshRefs[i].current = el; p.meshRef = standardMeshRefs[i]; }}
          visible={false}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[1.5, 1.5, 18]} />
          <meshBasicMaterial color={0xffdd44} />
        </mesh>
      ))}
    </>
  );
});

export default ProjectilesHolder;

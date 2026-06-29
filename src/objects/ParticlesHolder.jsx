import { useRef, useMemo, createContext, useContext } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const POOL = 60;
export const ParticlesContext = createContext(null);
export const useParticles = () => useContext(ParticlesContext);

const ParticlesHolder = ({ children }) => {
  const pool = useMemo(() =>
    Array.from({ length: POOL }, () => ({
      active:    false,
      elapsed:   0,
      duration:  0.6,
      baseScale: 1,
      start:     new THREE.Vector3(),
      target:    new THREE.Vector3(),
      rotVel:    new THREE.Vector3(),
      meshRef:   { current: null },
    })), []);

  const meshRefs = useMemo(() => Array.from({ length: POOL }, () => ({ current: null })), []);

  const spawnParticles = (pos, density, color, scale) => {
    for (let d = 0; d < density; d++) {
      const p = pool.find(x => !x.active) ?? pool[d % POOL];
      p.active    = true;
      p.elapsed   = 0;
      p.duration  = 0.35 + Math.random() * 0.45;
      p.baseScale = scale;
      p.start.copy(pos);
      p.target.set(
        pos.x + (-1 + Math.random() * 2) * 55,
        pos.y + (-1 + Math.random() * 2) * 55,
        pos.z + (-1 + Math.random() * 2) * 55,
      );
      p.rotVel.set(Math.random() * 0.4, Math.random() * 0.4, Math.random() * 0.4);
      const m = p.meshRef.current;
      if (m) {
        m.material.color.set(color);
        m.material.needsUpdate = true;
        m.position.copy(pos);
        m.scale.setScalar(scale);
        m.visible = true;
      }
    }
  };

  useFrame((_, delta) => {
    for (let i = 0; i < POOL; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.elapsed += delta;
      const t = Math.min(p.elapsed / p.duration, 1);
      const m = p.meshRef.current;
      if (!m) continue;
      m.position.lerpVectors(p.start, p.target, t);
      m.scale.setScalar(Math.max(p.baseScale * (1 - t), 0.01));
      m.rotation.x += p.rotVel.x;
      m.rotation.y += p.rotVel.y;
      m.rotation.z += p.rotVel.z;
      if (t >= 1) { p.active = false; m.visible = false; m.scale.setScalar(1); }
    }
  });

  return (
    <ParticlesContext.Provider value={spawnParticles}>
      {pool.map((p, i) => (
        <mesh
          key={i}
          ref={el => { meshRefs[i].current = el; p.meshRef = meshRefs[i]; }}
          visible={false}
        >
          <tetrahedronGeometry args={[3, 0]} />
          <meshPhongMaterial color={0xff4400} shininess={0} flatShading />
        </mesh>
      ))}
      {children}
    </ParticlesContext.Provider>
  );
};

export default ParticlesHolder;

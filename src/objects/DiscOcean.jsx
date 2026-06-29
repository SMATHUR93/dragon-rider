import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { OCEAN, DISC } from '../constants/gameConfig';
import { COLOR_SEA } from '../constants/colors';

const DiscOcean = ({ seaColorRef }) => {
  const meshRef = useRef();
  const gameRef = useGame();

  const { geometry, waveData } = useMemo(() => {
    const size = DISC.oceanRadius * 2;
    const geo = new THREE.PlaneGeometry(size, size, OCEAN.segments, OCEAN.segments);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    const pos = geo.attributes.position;
    const waves = [];
    for (let i = 0; i < pos.count; i++) {
      const r = Math.sqrt(pos.getX(i) ** 2 + pos.getZ(i) ** 2);
      const amp = r < 10 ? 0 : OCEAN.wavesAmp * (0.5 + Math.random() * 0.5);
      waves.push({
        baseY: pos.getY(i),
        ang:   Math.random() * Math.PI * 2,
        amp,
        speed: OCEAN.wavesSpeed * (0.6 + Math.random() * 0.8),
      });
    }
    return { geometry: geo, waveData: waves };
  }, []);

  useFrame((_, delta) => {
    const g = gameRef.current;
    if (g.paused) return;
    const dt  = delta * 1000;
    const pos = geometry.attributes.position;
    for (let i = 0; i < waveData.length; i++) {
      const w = waveData[i];
      w.ang += w.speed * dt;
      pos.setY(i, w.baseY + Math.sin(w.ang) * w.amp);
    }
    pos.needsUpdate = true;
    if (meshRef.current && seaColorRef?.current != null)
      meshRef.current.material.color.setHex(seaColorRef.current);
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, OCEAN.y, 0]} receiveShadow>
      <meshPhongMaterial color={COLOR_SEA[0]} />
    </mesh>
  );
};

export default DiscOcean;

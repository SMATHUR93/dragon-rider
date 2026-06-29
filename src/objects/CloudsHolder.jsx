import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGame } from '../context/GameContext';
import { CLOUD } from '../constants/gameConfig';

const CloudCluster = ({ position, blocks }) => (
  <group position={position}>
    {blocks.map((b, i) => (
      <mesh key={i} position={b.pos} castShadow>
        <boxGeometry args={[b.w, b.h, b.d]} />
        <meshPhongMaterial color={CLOUD.color} transparent opacity={CLOUD.opacity} flatShading />
      </mesh>
    ))}
  </group>
);

const CloudsHolder = () => {
  const groupRef = useRef();
  const gameRef  = useGame();

  const clouds = useMemo(() => {
    const result = [];
    for (let i = 0; i < CLOUD.count; i++) {
      const angle  = (i / CLOUD.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const radius = CLOUD.minRadius + Math.random() * (CLOUD.maxRadius - CLOUD.minRadius);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = CLOUD.altitude + (Math.random() - 0.5) * 200;

      const blocks = CLOUD.blockW.map((w, j) => ({
        w,
        h: CLOUD.blockH[j],
        d: CLOUD.blockD[j],
        pos: [
          (Math.random() - 0.5) * w * 2.4,
          (Math.random() - 0.5) * CLOUD.blockH[j] * 0.6,
          (Math.random() - 0.5) * CLOUD.blockD[j] * 2.0,
        ],
      }));

      result.push({ position: [x, y, z], blocks });
    }
    return result;
  }, []);

  useFrame((_, delta) => {
    const g = gameRef.current;
    if (g.paused) return;
    if (groupRef.current)
      groupRef.current.rotation.y += CLOUD.rotateSpeed * delta;
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, i) => (
        <CloudCluster key={i} position={c.position} blocks={c.blocks} />
      ))}
    </group>
  );
};

export default CloudsHolder;

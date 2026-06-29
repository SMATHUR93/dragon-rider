import { useRef, useMemo, forwardRef, useImperativeHandle } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGame } from '../context/GameContext';
import { WORLD, OCEAN } from '../constants/gameConfig';
import { COLOR_COINS } from '../constants/colors';
import { useParticles } from './ParticlesHolder';

const POOL = 20;

const CoinsHolder = forwardRef(({ airplaneRef, vehicleId }, ref) => {
  const gameRef = useGame();
  const spawnParticles = useParticles();

  const pool = useMemo(() =>
    Array.from({ length: POOL }, () => ({
      active: false,
      spawnAngle: 0,   // angle at spawn time — used to cull when plane laps past
      meshRef: { current: null },
    })), []);

  const meshRefs = useMemo(() => Array.from({ length: POOL }, () => ({ current: null })), []);

  useImperativeHandle(ref, () => ({
    spawnCoins() {
      const g = gameRef.current;
      const n = 1 + Math.floor(Math.random() * 8);
      const currentAngle = (g.planeAngle || 0);
      const spawnAngle   = currentAngle + Math.PI * 0.25; // fixed angle ahead
      const baseRadius   = (g.planeOrbitRadius || (g.planeMinRadius + g.planeMaxRadius) * 0.5);
      // Coins in a radial line at the spawn angle, spread across radius around plane's orbit
      const radialStep = 44;
      const halfSpan   = Math.floor(n / 2);
      let spawned = 0;
      for (let i = 0; i < POOL && spawned < n; i++) {
        if (!pool[i].active) {
          const r = baseRadius + (spawned - halfSpan) * radialStep;
          const m = pool[i].meshRef.current;
          if (m) {
            m.position.set(
              Math.cos(spawnAngle) * r,
              vehicleId === 'boat' ? OCEAN.y + 10 : WORLD.planeDefaultHeight,
              Math.sin(spawnAngle) * r
            );
            m.visible = true;
          }
          pool[i].active     = true;
          pool[i].spawnAngle = currentAngle;
          spawned++;
        }
      }
      g.statistics.coinsSpawned += spawned;
    },

    reset() {
      for (let i = 0; i < POOL; i++) {
        pool[i].active = false;
        const m = pool[i].meshRef.current;
        if (m) m.visible = false;
      }
    },
  }));

  useFrame((_, delta) => {
    const g = gameRef.current;
    if (g.status !== 'playing' || g.paused) return;
    const planePos = airplaneRef.current?.getPosition?.();
    if (!planePos) return;

    for (let i = 0; i < POOL; i++) {
      const coin = pool[i];
      if (!coin.active) continue;
      const m = coin.meshRef.current;
      if (!m) continue;

      m.rotation.y += delta * 1.5;

      if (m.position.distanceTo(planePos) < WORLD.coinDistanceTolerance) {
        spawnParticles(m.position.clone(), 5, COLOR_COINS, 0.8);
        g.coins += 1;
        g.statistics.coinsCollected += 1;
        coin.active = false;
        m.visible   = false;
        continue;
      }

      // Deactivate once plane has orbited a full lap past when this coin was spawned
      if ((g.planeAngle || 0) - coin.spawnAngle > Math.PI * 2) { coin.active = false; m.visible = false; }
    }
  });

  return (
    <>
      {pool.map((p, i) => (
        <mesh
          key={i}
          ref={el => { meshRefs[i].current = el; p.meshRef = meshRefs[i]; }}
          visible={false}
          castShadow
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[8, 8, 2, 10]} />
          <meshPhongMaterial color={COLOR_COINS} shininess={1} flatShading />
        </mesh>
      ))}
    </>
  );
});

export default CoinsHolder;

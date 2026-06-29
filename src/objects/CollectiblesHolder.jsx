import { useMemo, forwardRef, useImperativeHandle } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGame } from '../context/GameContext';
import { WORLD, OCEAN } from '../constants/gameConfig';
import { useParticles } from './ParticlesHolder';

const POOL = 6;
const PICKUP_RADIUS = 40;   // scaled up for 2× world

// Per-type visual config: [bubbleColor, innerColor, innerGeometry]
const TYPE_CFG = {
  simpleGun: { bubble: 0x55cc66, inner: 0x22aa44 },
  doubleGun: { bubble: 0x4499ff, inner: 0x1166cc },
  betterGun: { bubble: 0xffcc00, inner: 0xcc8800 },
  flameGun:  { bubble: 0xff6600, inner: 0xdd3300 },
  heart:     { bubble: 0xff4466, inner: 0xdd1133 },
};

const CollectiblesHolder = forwardRef(({ airplaneRef, vehicleId }, ref) => {
  const gameRef = useGame();
  const spawnParticles = useParticles();

  const pool = useMemo(() =>
    Array.from({ length: POOL }, () => ({
      active:     false,
      popping:    false,
      spawnAngle: 0,
      onCollect:  null,
      elapsed:    0,
      type:       'simpleGun',
      groupRef:   { current: null },
    })), []);

  const groupRefs = useMemo(() => Array.from({ length: POOL }, () => ({ current: null })), []);

  const spawn = (type, onCollect) => {
    const slot = pool.find(p => !p.active && !p.popping);
    if (!slot) return;
    const g = gameRef.current;
    const baseAngle  = (g.planeAngle || 0);
    const spawnAngle = baseAngle + Math.PI * 0.3 + Math.random() * 0.2;
    const r = (g.planeOrbitRadius || (g.planeMinRadius + g.planeMaxRadius) * 0.5);
    slot.active     = true;
    slot.popping    = false;
    slot.spawnAngle = baseAngle;
    slot.onCollect  = onCollect;
    slot.elapsed    = 0;
    slot.type       = type;
    const grp = slot.groupRef.current;
    if (grp) {
      grp.position.set(
        Math.cos(spawnAngle) * r,
        vehicleId === 'boat' ? OCEAN.y + 22 : WORLD.planeDefaultHeight,
        Math.sin(spawnAngle) * r
      );
      // Show only the child group matching this type, hide others
      grp.children.forEach(child => {
        child.visible = (child.userData.type === type);
      });
      grp.visible = true;
      grp.scale.setScalar(1);
    }
  };

  useImperativeHandle(ref, () => ({
    spawnSimpleGun(cb)  { spawn('simpleGun', cb); },
    spawnDoubleGun(cb)  { spawn('doubleGun', cb); },
    spawnBetterGun(cb)  { spawn('betterGun', cb); },
    spawnFlameGun(cb)   { spawn('flameGun',  cb); },
    spawnHeart(cb)      { spawn('heart', cb); },

    reset() {
      for (const p of pool) {
        p.active  = false;
        p.popping = false;
        const grp = p.groupRef.current;
        if (grp) { grp.visible = false; grp.scale.setScalar(1); }
      }
    },
  }));

  useFrame((_, delta) => {
    const g = gameRef.current;
    if (g.paused) return;
    const planePos = airplaneRef.current?.getPosition?.();

    for (const slot of pool) {
      const grp = slot.groupRef.current;
      if (!grp) continue;

      if (slot.popping) {
        slot.elapsed += delta;
        const t = Math.min(slot.elapsed / 0.5, 1);
        const s = t < 0.5 ? 1 + t * 2 : 3 - (t - 0.5) * 6;
        grp.scale.setScalar(Math.max(s, 0.01));
        if (t >= 1) { slot.popping = false; grp.visible = false; }
        continue;
      }

      if (!slot.active) continue;

      grp.rotation.y += delta * 0.8;

      const cfg = TYPE_CFG[slot.type] || TYPE_CFG.simpleGun;
      if (planePos && planePos.distanceTo(grp.position) < PICKUP_RADIUS) {
        spawnParticles(grp.position.clone(), 20, cfg.bubble, 4);
        slot.onCollect?.();
        slot.active  = false;
        slot.popping = true;
        slot.elapsed = 0;
        continue;
      }

      if ((g.planeAngle || 0) - slot.spawnAngle > Math.PI * 2) {
        slot.active = false;
        grp.visible = false;
      }
    }
  });

  return (
    <>
      {pool.map((slot, i) => (
        <group
          key={i}
          ref={el => { groupRefs[i].current = el; slot.groupRef = groupRefs[i]; }}
          visible={false}
        >
          {/* SimpleGun — green bubble + gun barrel shape */}
          <group userData={{ type: 'simpleGun' }} visible={false}>
            <mesh>
              <sphereGeometry args={[18, 16, 16]} />
              <meshPhongMaterial color={TYPE_CFG.simpleGun.bubble} transparent opacity={0.35} flatShading />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[2.5, 2.5, 22, 6]} />
              <meshPhongMaterial color={TYPE_CFG.simpleGun.inner} flatShading />
            </mesh>
          </group>

          {/* DoubleGun — blue bubble + two stacked barrels */}
          <group userData={{ type: 'doubleGun' }} visible={false}>
            <mesh>
              <sphereGeometry args={[18, 16, 16]} />
              <meshPhongMaterial color={TYPE_CFG.doubleGun.bubble} transparent opacity={0.35} flatShading />
            </mesh>
            {[-5, 5].map((z, j) => (
              <mesh key={j} position={[0, z, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[2, 2, 22, 6]} />
                <meshPhongMaterial color={TYPE_CFG.doubleGun.inner} flatShading />
              </mesh>
            ))}
          </group>

          {/* BetterGun — gold bubble + chunky barrel */}
          <group userData={{ type: 'betterGun' }} visible={false}>
            <mesh>
              <sphereGeometry args={[18, 16, 16]} />
              <meshPhongMaterial color={TYPE_CFG.betterGun.bubble} transparent opacity={0.35} flatShading />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[4, 4, 26, 6]} />
              <meshPhongMaterial color={TYPE_CFG.betterGun.inner} flatShading />
            </mesh>
          </group>

          {/* FlameGun — orange bubble + flared nozzle barrel */}
          <group userData={{ type: 'flameGun' }} visible={false}>
            <mesh>
              <sphereGeometry args={[18, 16, 16]} />
              <meshPhongMaterial color={TYPE_CFG.flameGun.bubble} transparent opacity={0.35} flatShading />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[4, 3, 24, 6]} />
              <meshPhongMaterial color={TYPE_CFG.flameGun.inner} flatShading />
            </mesh>
            <mesh position={[14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[6, 4, 10, 6]} />
              <meshPhongMaterial color={TYPE_CFG.flameGun.inner} flatShading />
            </mesh>
          </group>

          {/* Heart — red bubble + sphere */}
          <group userData={{ type: 'heart' }} visible={false}>
            <mesh>
              <sphereGeometry args={[18, 16, 16]} />
              <meshPhongMaterial color={TYPE_CFG.heart.bubble} transparent opacity={0.40} flatShading />
            </mesh>
            <mesh scale={[0.6, 0.6, 0.6]}>
              <sphereGeometry args={[12, 8, 8]} />
              <meshPhongMaterial color={TYPE_CFG.heart.inner} flatShading />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
});

export default CollectiblesHolder;

import { useMemo, useRef, forwardRef, useImperativeHandle, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGame } from '../context/GameContext';
import { WORLD } from '../constants/gameConfig';
import { useParticles } from './ParticlesHolder';
import Colors from '../constants/colors';

const POOL        = 5;
const ENEMY_SPEED = 0.22;
const HIT_RADIUS  = 52;

const EnemyAirplanesHolder = forwardRef(({ airplaneRef, projectilesRef }, ref) => {
  const gameRef        = useGame();
  const spawnParticles = useParticles();

  // One ref per pool slot — stable array
  const groupRefs = useRef(Array.from({ length: POOL }, () => ({ current: null })));
  // Wing pivot refs per slot: [{L, R}, ...]
  const wingRefs  = useRef(Array.from({ length: POOL }, () => ({ L: null, R: null })));

  const pool = useMemo(() =>
    Array.from({ length: POOL }, () => ({
      active:      false,
      spawnAngle:  0,
      angle:       0,
      orbitRadius: 600,
      orbitSpeed:  ENEMY_SPEED,
    })), []);

  // Hide all groups synchronously before first paint
  useLayoutEffect(() => {
    groupRefs.current.forEach(r => { if (r.current) r.current.visible = false; });
  }, []);

  useImperativeHandle(ref, () => ({
    spawnAirplane() {
      const idx = pool.findIndex(p => !p.active);
      if (idx === -1) return;
      const slot = pool[idx];
      const g    = gameRef.current;

      const baseR    = g.planeOrbitRadius || (g.planeMinRadius + g.planeMaxRadius) * 0.5;
      const spawnAng = (g.planeAngle || 0) + Math.PI + (Math.random() - 0.5) * 0.6;

      slot.active      = true;
      slot.spawnAngle  = g.planeAngle || 0;
      slot.angle       = spawnAng;
      slot.orbitRadius = baseR + (Math.random() - 0.5) * 200;
      slot.orbitSpeed  = -ENEMY_SPEED * (0.85 + Math.random() * 0.3); // negative = counter-orbit

      const m = groupRefs.current[idx].current;
      if (m) {
        m.position.set(
          Math.cos(spawnAng) * slot.orbitRadius,
          WORLD.planeDefaultHeight,
          Math.sin(spawnAng) * slot.orbitRadius
        );
        m.visible = true;
      }
    },

    reset() {
      for (let i = 0; i < POOL; i++) {
        pool[i].active = false;
        const m = groupRefs.current[i].current;
        if (m) m.visible = false;
      }
    },
  }));

  useFrame((_, delta) => {
    const g = gameRef.current;
    if (g.status !== 'playing' || g.paused) return;

    const planePos = airplaneRef.current?.getPosition?.();
    if (!planePos) return;

    const activeProjectiles = (projectilesRef?.current?.getActive?.() ?? [])
      .filter(p => p.tag === 'aerial' || p.tag === 'fire');

    const now = Date.now();

    for (let i = 0; i < POOL; i++) {
      const enemy = pool[i];

      // Wing flap — runs regardless of active so parked wyverns still flap when visible
      const wr = wingRefs.current[i];
      if (wr.L && wr.R) {
        const flap = Math.sin(now * 0.004 + i) * 0.25;
        wr.L.rotation.x =  flap;
        wr.R.rotation.x = -flap;
      }

      if (!enemy.active) continue;

      const m = groupRefs.current[i].current;
      if (!m) continue;

      enemy.angle += enemy.orbitSpeed * delta;
      m.position.set(
        Math.cos(enemy.angle) * enemy.orbitRadius,
        WORLD.planeDefaultHeight,
        Math.sin(enemy.angle) * enemy.orbitRadius
      );
      m.rotation.y = -enemy.angle + Math.PI / 2;
      m.rotation.z = 0;
      m.rotation.x = 0;

      // Cull after full lap (works for both orbit directions)
      if (Math.abs(enemy.angle - enemy.spawnAngle) > Math.PI * 2) {
        enemy.active = false;
        m.visible    = false;
        continue;
      }

      // Player collision
      if (planePos.distanceTo(m.position) < HIT_RADIUS && Date.now() / 1000 > g.ceasefireUntil) {
        spawnParticles(m.position.clone(), 15, Colors.red, 3);
        airplaneRef.current?.gethit(m.position.clone());
        g.lifes = Math.max(0, g.lifes - 1);
        g.statistics.lifesLost += 1;
        enemy.active = false;
        m.visible    = false;
        if (g.lifes <= 0) g.status = 'gameover';
        continue;
      }

      // Projectile collision — distance check (AABB unreliable at small scale)
      const PROJ_HIT = 55;
      for (const proj of activeProjectiles) {
        if (proj.mesh.position.distanceTo(m.position) < PROJ_HIT) {
          spawnParticles(proj.mesh.position.clone(), 6, 0xffaa00, 2);
          proj.deactivate();
          spawnParticles(m.position.clone(), 10, 0xff4400, 3);
          spawnParticles(m.position.clone(), 8,  0xffaa00, 2);
          g.statistics.enemiesKilled += 1;
          enemy.active = false;
          m.visible    = false;
          break;
        }
      }
    }
  });

  return (
    <>
      {pool.map((_, i) => (
        <group
          key={i}
          ref={el => { groupRefs.current[i].current = el; }}
          scale={[0.22, 0.22, 0.22]}
        >
          {/* ── Wyvern body ── */}
          <mesh castShadow>
            <boxGeometry args={[80, 28, 34]} />
            <meshPhongMaterial color={0x8b1a1a} flatShading />
          </mesh>

          {/* Neck */}
          <mesh position={[48, 10, 0]} castShadow>
            <boxGeometry args={[38, 20, 20]} />
            <meshPhongMaterial color={0x8b1a1a} flatShading />
          </mesh>

          {/* Head */}
          <mesh position={[72, 18, 0]} castShadow>
            <boxGeometry args={[32, 24, 24]} />
            <meshPhongMaterial color={0x8b1a1a} flatShading />
          </mesh>

          {/* Snout */}
          <mesh position={[90, 12, 0]} castShadow>
            <boxGeometry args={[20, 14, 16]} />
            <meshPhongMaterial color={0x8b1a1a} flatShading />
          </mesh>

          {/* Eyes — glowing yellow */}
          <mesh position={[84, 22, 10]}>
            <boxGeometry args={[4, 6, 4]} />
            <meshPhongMaterial color={0xffcc00} flatShading />
          </mesh>
          <mesh position={[84, 22, -10]}>
            <boxGeometry args={[4, 6, 4]} />
            <meshPhongMaterial color={0xffcc00} flatShading />
          </mesh>

          {/* Small horns */}
          <mesh position={[68, 32, 10]} rotation={[0, 0, -0.4]} castShadow>
            <cylinderGeometry args={[1, 3, 16, 4]} />
            <meshPhongMaterial color={0x551111} flatShading />
          </mesh>
          <mesh position={[68, 32, -10]} rotation={[0, 0, -0.4]} castShadow>
            <cylinderGeometry args={[1, 3, 16, 4]} />
            <meshPhongMaterial color={0x551111} flatShading />
          </mesh>

          {/* ── Wings — pivot groups for flap animation ── */}
          <group ref={el => { wingRefs.current[i].L = el; }} position={[0, 10, 22]}>
            <mesh position={[0, 0, 32]} castShadow>
              <boxGeometry args={[48, 4, 60]} />
              <meshPhongMaterial color={0xaa2222} flatShading />
            </mesh>
            <mesh position={[-14, 0, 64]} castShadow>
              <boxGeometry args={[30, 3, 38]} />
              <meshPhongMaterial color={0x882222} flatShading />
            </mesh>
          </group>

          <group ref={el => { wingRefs.current[i].R = el; }} position={[0, 10, -22]}>
            <mesh position={[0, 0, -32]} castShadow>
              <boxGeometry args={[48, 4, 60]} />
              <meshPhongMaterial color={0xaa2222} flatShading />
            </mesh>
            <mesh position={[-14, 0, -64]} castShadow>
              <boxGeometry args={[30, 3, 38]} />
              <meshPhongMaterial color={0x882222} flatShading />
            </mesh>
          </group>

          {/* ── Tail ── */}
          <mesh position={[-50, -6, 0]} castShadow>
            <boxGeometry args={[55, 14, 16]} />
            <meshPhongMaterial color={0x8b1a1a} flatShading />
          </mesh>
          <mesh position={[-78, -12, 0]} castShadow>
            <boxGeometry args={[20, 8, 8]} />
            <meshPhongMaterial color={0xcc3333} flatShading />
          </mesh>

        </group>
      ))}
    </>
  );
});

export default EnemyAirplanesHolder;

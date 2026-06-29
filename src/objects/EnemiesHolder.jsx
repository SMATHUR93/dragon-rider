import { useRef, useMemo, forwardRef, useImperativeHandle } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { WORLD, OCEAN } from '../constants/gameConfig';
import { useParticles } from './ParticlesHolder';
import Colors from '../constants/colors';

const POOL = 10;

const EnemiesHolder = forwardRef(({ airplaneRef, projectilesRef, vehicleId }, ref) => {
  const gameRef = useGame();
  const spawnParticles = useParticles();

  const pool = useMemo(() =>
    Array.from({ length: POOL }, () => ({
      active: false, spawnAngle: 0, hitpoints: 3,
      meshRef: { current: null },
    })), []);

  const meshRefs = useMemo(() => Array.from({ length: POOL }, () => ({ current: null })), []);

  useImperativeHandle(ref, () => ({
    spawnEnemies() {
      const g = gameRef.current;
      const baseAngle  = (g.planeAngle || 0);
      const fwdAngle   = baseAngle + Math.PI * 0.35;  // fixed angle ahead
      const baseRadius = (g.planeOrbitRadius || (g.planeMinRadius + g.planeMaxRadius) * 0.5);
      const n = Math.min(g.level, POOL);
      const radialStep = 110;
      const halfSpan   = Math.floor(n / 2);
      let spawned = 0;
      for (let i = 0; i < POOL && spawned < n; i++) {
        if (!pool[i].active) {
          const r = baseRadius + (spawned - halfSpan) * radialStep;
          const m = pool[i].meshRef.current;
          if (m) {
            m.position.set(
              Math.cos(fwdAngle) * r,
              vehicleId === 'boat' ? OCEAN.y + 8 : WORLD.planeDefaultHeight,
              Math.sin(fwdAngle) * r
            );
            m.visible = true;
          }
          pool[i].active     = true;
          pool[i].hitpoints  = 3;
          pool[i].spawnAngle = baseAngle;
          spawned++;
        }
      }
      g.statistics.enemiesSpawned += spawned;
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

    const activeProjectiles = (projectilesRef?.current?.getActive?.() ?? [])
      .filter(p => p.tag === 'aerial' || p.tag === 'fire');

    for (let i = 0; i < POOL; i++) {
      const enemy = pool[i];
      if (!enemy.active) continue;

      const m = enemy.meshRef.current;
      if (!m) continue;

      m.rotation.y += delta * 0.8;
      m.rotation.z += delta * 0.5;

      // Plane collision
      const dist = planePos.distanceTo(m.position);
      if (dist < WORLD.enemyDistanceTolerance && Date.now() / 1000 > g.ceasefireUntil) {
        spawnParticles(m.position.clone(), 15, Colors.red, 3);
        airplaneRef.current?.gethit(m.position.clone());
        g.lifes = Math.max(0, g.lifes - 1);
        g.statistics.lifesLost += 1;
        enemy.active = false;
        m.visible    = false;
        if (g.lifes <= 0) g.status = 'gameover';
        continue;
      }

      // Cull when plane has completed a full lap past spawn
      if ((g.planeAngle || 0) - enemy.spawnAngle > Math.PI * 2) { enemy.active = false; m.visible = false; continue; }

      // Projectile AABB collision
      const myBox = new THREE.Box3().setFromObject(m);
      for (const proj of activeProjectiles) {
        const projBox = new THREE.Box3().setFromObject(proj.mesh);
        if (myBox.intersectsBox(projBox)) {
          spawnParticles(proj.mesh.position.clone(), 5, Colors.brownDark, 1);
          proj.deactivate();
          enemy.hitpoints -= proj.damage;
        }
      }
      if (enemy.hitpoints <= 0) {
        spawnParticles(m.position.clone(), 10, 0xff4400, 3);
        spawnParticles(m.position.clone(), 8,  0xffaa00, 2);
        g.statistics.enemiesKilled += 1;
        enemy.active = false;
        m.visible    = false;
      }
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
        >
          <tetrahedronGeometry args={[18, 2]} />
          <meshPhongMaterial
            color={Colors.red}
            shininess={0}
            flatShading
          />
        </mesh>
      ))}
    </>
  );
});

export default EnemiesHolder;

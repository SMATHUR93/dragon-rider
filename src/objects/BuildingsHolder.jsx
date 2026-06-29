import { useMemo, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { useParticles } from './ParticlesHolder';
import Colors from '../constants/colors';

const CASTLE_FIRE_RANGE      = 600;
const CASTLE_FIRE_COOLDOWN   = 1.8;
const CASTLE_MAX_HP          = 4;   // one tower per hit
const HUT_HIT_RADIUS         = 150;
const CASTLE_HIT_RADIUS      = 160;
const CASTLE_PROJ_SPEED      = 700;
const FLAK_SPREAD            = 0.18;
const CASTLE_SHOT_HIT_RADIUS = 40;

// ─── Hut visual — two damage states ──────────────────────────────────────────
// Hut: roof blown off when destroyed, walls charred
const Hut = ({ hp }) => (
  <group>
    <mesh position={[0, 12, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[22, 24, 24, 6]} />
      <meshPhongMaterial color={hp > 0 ? 0xd4a96a : 0x3a2010} flatShading />
    </mesh>
    {hp > 0 && (
      <mesh position={[0, 32, 0]} castShadow>
        <coneGeometry args={[28, 20, 6]} />
        <meshPhongMaterial color={0xc17f3a} flatShading />
      </mesh>
    )}
    <mesh position={[22, 6, 0]} castShadow>
      <boxGeometry args={[2, 14, 10]} />
      <meshPhongMaterial color={0x5a3a1a} flatShading />
    </mesh>
  </group>
);

// ─── Castle visual — towers disappear per hit (hp 4→3→2→1→0) ─────────────────
const TOWER_POSITIONS = [[-26,-26],[26,-26],[26,26],[-26,26]];

const Castle = ({ hp }) => (
  <group>
    {/* Main keep — darkens as hp drops */}
    <mesh position={[0, 40, 0]} castShadow receiveShadow>
      <boxGeometry args={[60, 80, 60]} />
      <meshPhongMaterial
        color={hp >= 3 ? 0x8a8070 : hp === 2 ? 0x6a6058 : hp === 1 ? 0x4a4040 : 0x2a2828}
        flatShading
      />
    </mesh>
    {/* Battlements — only when hp > 2 */}
    {hp > 2 && [[-22,-22],[22,-22],[22,22],[-22,22]].map(([bx,bz],i) => (
      <mesh key={i} position={[bx, 86, bz]} castShadow>
        <boxGeometry args={[14, 12, 14]} />
        <meshPhongMaterial color={0x7a7060} flatShading />
      </mesh>
    ))}
    {/* Corner towers — one removed per hit */}
    {TOWER_POSITIONS.slice(0, hp).map(([tx,tz],i) => (
      <group key={i} position={[tx, 0, tz]}>
        <mesh position={[0, 48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[12, 13, 96, 6]} />
          <meshPhongMaterial color={0x8a8070} flatShading />
        </mesh>
        <mesh position={[0, 100, 0]} castShadow>
          <coneGeometry args={[14, 20, 6]} />
          <meshPhongMaterial color={0x6a5a4a} flatShading />
        </mesh>
      </group>
    ))}
    {/* Gate */}
    <mesh position={[-10, 18, 31]} castShadow>
      <boxGeometry args={[6, 36, 4]} />
      <meshPhongMaterial color={0x6a6058} flatShading />
    </mesh>
    <mesh position={[10, 18, 31]} castShadow>
      <boxGeometry args={[6, 36, 4]} />
      <meshPhongMaterial color={0x6a6058} flatShading />
    </mesh>
    <mesh position={[0, 38, 31]} castShadow>
      <boxGeometry args={[26, 6, 4]} />
      <meshPhongMaterial color={0x6a6058} flatShading />
    </mesh>
  </group>
);

// ─── BuildingsHolder ──────────────────────────────────────────────────────────
const BuildingsHolder = forwardRef(({ airplaneRef, projectilesRef, patches = [] }, ref) => {
  const gameRef        = useGame();
  const spawnParticles = useParticles();

  // Game state (mutable, not React state) — hp, active, lastShot, extinguish
  const gameState = useMemo(() => {
    const list = [];
    for (const patch of patches) {
      for (const b of (patch.buildings || [])) {
        list.push({
          type:       b.type,
          worldPos:   new THREE.Vector3(patch.pos[0] + b.x, patch.h + 2, patch.pos[2] + b.z),
          hp:         b.type === 'castle' ? CASTLE_MAX_HP : 1,
          active:     true,
          lastShot:   0,
          extinguish: null,  // holds the stop-function returned by spawnFire
        });
      }
    }
    return list;
  }, [patches]);

  // React state for rendering — array of hp values (null = destroyed/hidden)
  const [hpState, setHpState] = useState(() => gameState.map(b => b.hp));

  const damageBuilding = useCallback((idx, newHp) => {
    setHpState(prev => {
      const next = [...prev];
      next[idx] = Math.max(0, newHp);
      return next;
    });
  }, []);

  useImperativeHandle(ref, () => ({
    reset() {
      for (let i = 0; i < gameState.length; i++) {
        gameState[i].extinguish?.();
        gameState[i].extinguish = null;
        gameState[i].active   = true;
        gameState[i].hp       = gameState[i].type === 'castle' ? CASTLE_MAX_HP : 1;
        gameState[i].lastShot = 0;
      }
      setHpState(gameState.map(b => b.hp));
    },
  }));

  useFrame(() => {
    const g = gameRef.current;
    if (g.status !== 'playing' || g.paused) return;

    const planePos = airplaneRef.current?.getPosition?.();
    if (!planePos) return;

    const now = Date.now() / 1000;
    const groundProjectiles = (projectilesRef?.current?.getActive?.() ?? [])
      .filter(p => p.tag === 'ground' || p.tag === 'fire');

    // Castle flak hitting player
    const castleProjectiles = (projectilesRef?.current?.getActive?.() ?? [])
      .filter(p => p.tag === 'castle');
    for (const proj of castleProjectiles) {
      if (proj.mesh.position.distanceTo(planePos) < CASTLE_SHOT_HIT_RADIUS &&
          now > g.ceasefireUntil) {
        spawnParticles(proj.mesh.position.clone(), 6, Colors.red, 2);
        proj.deactivate();
        airplaneRef.current?.gethit(proj.mesh.position.clone());
        g.lifes = Math.max(0, g.lifes - 1);
        g.statistics.lifesLost += 1;
        if (g.lifes <= 0) g.status = 'gameover';
      }
    }

    for (let idx = 0; idx < gameState.length; idx++) {
      const bldg = gameState[idx];
      if (!bldg.active) continue;

      // Castle proximity fire — predictive aim + flak burst
      if (bldg.type === 'castle') {
        const dist = bldg.worldPos.distanceTo(planePos);
        if (dist < CASTLE_FIRE_RANGE && now - bldg.lastShot > CASTLE_FIRE_COOLDOWN) {
          bldg.lastShot = now;
          const travelTime    = dist / CASTLE_PROJ_SPEED;
          const predictedAngle = (g.planeAngle || 0) + (g.planeOrbitSpeed || 0) * travelTime;
          const predictedPos   = new THREE.Vector3(
            Math.cos(predictedAngle) * (g.planeOrbitRadius || 600),
            planePos.y,
            Math.sin(predictedAngle) * (g.planeOrbitRadius || 600)
          );
          const baseDir = predictedPos.clone().sub(bldg.worldPos).normalize();
          for (let s = -1; s <= 1; s++) {
            const a = s * FLAK_SPREAD;
            const flakDir = new THREE.Vector3(
              baseDir.x * Math.cos(a) - baseDir.z * Math.sin(a),
              baseDir.y,
              baseDir.x * Math.sin(a) + baseDir.z * Math.cos(a)
            ).normalize();
            projectilesRef.current?.spawnProjectile(1, bldg.worldPos.clone(), flakDir, CASTLE_PROJ_SPEED, 'castle');
          }
        }
      }

      // Ground projectile hits
      const hitRadius = bldg.type === 'castle' ? CASTLE_HIT_RADIUS : HUT_HIT_RADIUS;
      for (const proj of groundProjectiles) {
        const dx = bldg.worldPos.x - proj.mesh.position.x;
        const dz = bldg.worldPos.z - proj.mesh.position.z;
        if (Math.sqrt(dx * dx + dz * dz) < hitRadius) {
          spawnParticles(proj.mesh.position.clone(), 5, Colors.brownDark, 1);
          proj.deactivate();
          bldg.hp -= proj.damage;

          // Start a persistent fire on this building (replace previous if any)
          bldg.extinguish?.();
          bldg.extinguish = spawnFire(bldg.worldPos.clone());

          if (bldg.hp <= 0) {
            spawnParticles(bldg.worldPos.clone(), 20, Colors.red, 3);
            bldg.active = false;
            // Extinguish fire — leave ruin, no more flames
            bldg.extinguish?.();
            bldg.extinguish = null;
            if (bldg.type === 'castle') {
              g.statistics.enemiesKilled += 1;
            } else {
              const bonus = 2 + Math.floor(Math.random() * 4);
              g.coins += bonus;
              g.statistics.coinsCollected += bonus;
              if (Math.random() < 0.4 && g.lifes < g.maxLifes)
                g.lifes = Math.min(g.maxLifes, g.lifes + 1);
            }
            damageBuilding(idx, 0);
          } else {
            spawnParticles(bldg.worldPos.clone(), 8, Colors.brownDark, 2);
            damageBuilding(idx, bldg.hp);
          }
          break;
        }
      }
    }
  });

  return (
    <>
      {gameState.map((bldg, i) => {
        const hp = hpState[i] ?? 0;
        return (
          <group key={i} position={[bldg.worldPos.x, bldg.worldPos.y, bldg.worldPos.z]}>
            {bldg.type === 'castle'
              ? <Castle hp={hp} />
              : <Hut    hp={hp} />
            }
          </group>
        );
      })}
    </>
  );
});

export default BuildingsHolder;

import { useRef, forwardRef, useImperativeHandle, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { OCEAN, CAMERA } from '../constants/gameConfig';

const SCALE         = 0.28;
// Ride at OCEAN.y + half wave amplitude so the hull visually sits on the water surface
const BOAT_Y        = OCEAN.y + OCEAN.wavesAmp * 0.5 + 1;
const ISLAND_MARGIN = 50;

const FishingBoat = forwardRef(({ mouseRef, ambientRef, projectilesRef, mouseButtonRef, flameModeRef, skin = {}, patches = [] }, ref) => {
  const groupRef    = useRef();
  const gameRef     = useGame();
  const keysRef     = useRef({ w: false, a: false, s: false, d: false });
  const zoomRef     = useRef(CAMERA.zoomDefault);
  const elapsedRef  = useRef(0);
  const weaponRef   = useRef(null);
  const lastShotRef = useRef(0);

  // Skin defaults: vivid tug orange hull, crisp white superstructure, near-black iron trim
  const primary   = skin.primary   ?? 0xc8400a;
  const secondary = skin.secondary ?? 0xf2ede4;
  const accent    = skin.accent    ?? 0x1a1a1a;

  useEffect(() => {
    const down = (e) => {
      if (e.key === 'w' || e.key === 'W') keysRef.current.w = true;
      if (e.key === 's' || e.key === 'S') keysRef.current.s = true;
      if (e.key === 'a' || e.key === 'A') keysRef.current.a = true;
      if (e.key === 'd' || e.key === 'D') keysRef.current.d = true;
    };
    const up = (e) => {
      if (e.key === 'w' || e.key === 'W') keysRef.current.w = false;
      if (e.key === 's' || e.key === 'S') keysRef.current.s = false;
      if (e.key === 'a' || e.key === 'A') keysRef.current.a = false;
      if (e.key === 'd' || e.key === 'D') keysRef.current.d = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      zoomRef.current = Math.max(CAMERA.zoomMin,
        Math.min(CAMERA.zoomMax, zoomRef.current + e.deltaY * CAMERA.zoomSpeed));
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup',   up);
    window.addEventListener('wheel',   onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup',   up);
      window.removeEventListener('wheel',   onWheel);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    getPosition: () => groupRef.current?.position,

    equipWeapon(instance) {
      if (weaponRef.current && groupRef.current)
        groupRef.current.remove(weaponRef.current.mesh);
      weaponRef.current = instance;
      if (instance && groupRef.current) {
        // Place gun on bow deck in local coords (scale=0.28 applies)
        instance.mesh.position.set(70, 50, 0);
        instance.mesh.rotation.set(0, 0, 0);
        groupRef.current.add(instance.mesh);
      }
    },

    shoot() {
      const weapon = weaponRef.current;
      if (!weapon || !groupRef.current) return;
      const g = gameRef.current;
      const now = Date.now() / 1000;
      if (now - lastShotRef.current < weapon.downtime()) return;
      lastShotRef.current = now;
      // Fire along boat's local +X (bow direction) in world space
      const worldDir = new THREE.Vector3(1, 0, 0)
        .applyQuaternion(groupRef.current.quaternion)
        .normalize();
      // Muzzle slightly ahead of bow at deck height
      const muzzle = groupRef.current.position.clone()
        .addScaledVector(worldDir, 30);
      muzzle.y = groupRef.current.position.y + 4;

      if (weapon.isFlame?.()) {
        const angleDeg = flameModeRef?.current ?? 90;
        if (angleDeg >= 90) {
          projectilesRef.current?.spawnProjectile(weapon.damage(), muzzle, worldDir, 1200);
        } else {
          const rad = (angleDeg * Math.PI) / 180;
          const groundDir = new THREE.Vector3(
            worldDir.x * Math.cos(rad),
            -Math.sin(rad),
            worldDir.z * Math.cos(rad)
          ).normalize();
          projectilesRef.current?.spawnProjectile(weapon.damage(), muzzle, groundDir, 900, 'ground');
        }
      } else {
        projectilesRef.current?.spawnProjectile(weapon.damage(), muzzle, worldDir, 1200);
      }
      g.statistics.shotsFired += 1;
    },

    gethit(enemyPos) {
      const g = gameRef.current;
      const boat = groupRef.current;
      if (!boat) return;
      const diff = boat.position.clone().sub(enemyPos);
      const d = diff.length();
      g.planeCollisionSpeedX = 80 * diff.x / d;
      g.planeCollisionSpeedY = 40 * diff.y / d;
      if (ambientRef?.current) ambientRef.current.intensity = 2;
    },

    reset() {
      if (groupRef.current) {
        groupRef.current.position.set(0, BOAT_Y, 0);
        groupRef.current.rotation.set(0, 0, 0);
      }
      if (weaponRef.current && groupRef.current)
        groupRef.current.remove(weaponRef.current.mesh);
      weaponRef.current = null;
    },
  }));

  useFrame((state, delta) => {
    const g    = gameRef.current;
    if (g.paused) return;
    const dt   = delta * 1000;
    const boat = groupRef.current;
    if (!boat) return;

    elapsedRef.current += delta;

    if (g.status === 'playing') {
      const keys  = keysRef.current;
      const accel = 0.35;

      if (keys.w) {
        g.planeOrbitSpeed = Math.min(g.planeOrbitSpeedMax, g.planeOrbitSpeed + accel * delta);
      } else if (keys.s) {
        g.planeOrbitSpeed = Math.max(g.planeOrbitSpeedMin, g.planeOrbitSpeed - accel * delta);
      } else {
        g.planeOrbitSpeed = Math.max(g.planeOrbitSpeedMin, g.planeOrbitSpeed - accel * 0.25 * delta);
      }
      if (!g.planeOrbitSpeed) g.planeOrbitSpeed = g.planeOrbitSpeedMin;
      g.planeAngle += g.planeOrbitSpeed * delta;

      if (!g.planeOrbitRadius) g.planeOrbitRadius = (g.planeMinRadius + g.planeMaxRadius) * 0.5;

      if (keys.a) g.planeOrbitRadius = Math.min(g.planeMaxRadius, g.planeOrbitRadius + g.planeRadialSpeed * delta);
      if (keys.d) g.planeOrbitRadius = Math.max(g.planeMinRadius, g.planeOrbitRadius - g.planeRadialSpeed * delta);

      // Island avoidance — world-space XZ circle push
      let bx = Math.cos(g.planeAngle) * g.planeOrbitRadius;
      let bz = Math.sin(g.planeAngle) * g.planeOrbitRadius;
      for (const p of patches) {
        const px = p.pos[0], pz = p.pos[2];
        const dx = bx - px, dz = bz - pz;
        const dist = Math.sqrt(dx * dx + dz * dz);
        const clearance = p.rx + ISLAND_MARGIN;
        if (dist < clearance && dist > 0.001) {
          const push = (clearance - dist) / dist;
          bx += dx * push;
          bz += dz * push;
        }
      }
      const resolvedR = Math.sqrt(bx * bx + bz * bz);
      g.planeOrbitRadius = Math.max(g.planeMinRadius, Math.min(g.planeMaxRadius, resolvedR));

      g.planeSpeed = (g.planeOrbitSpeed - g.planeOrbitSpeedMin) /
                     (g.planeOrbitSpeedMax - g.planeOrbitSpeedMin);

      // Gentle bob — amplitude small so hull stays above waterline
      const bob = Math.sin(elapsedRef.current * 1.8) * 2;
      boat.position.y = BOAT_Y + bob;
      boat.position.x = Math.cos(g.planeAngle) * g.planeOrbitRadius;
      boat.position.z = Math.sin(g.planeAngle) * g.planeOrbitRadius;

      boat.rotation.y = -g.planeAngle - Math.PI / 2;
      const bankTarget = keys.d ? -0.07 : keys.a ? 0.07 : 0;
      boat.rotation.z += (bankTarget - boat.rotation.z) * dt * 0.005;
      boat.rotation.x  = Math.sin(elapsedRef.current * 1.8) * 0.022;

      // Camera — low behind boat, horizon-level forward view
      const camAngle = g.planeAngle - 0.28;
      const z = zoomRef.current;
      const camDist = (g.planeOrbitRadius + 340) * z;
      state.camera.position.set(
        Math.cos(camAngle) * camDist,
        boat.position.y + 48 * z,
        Math.sin(camAngle) * camDist
      );
      const lookAheadAngle = g.planeAngle + 0.12;
      const lookR = g.planeOrbitRadius + 180;
      state.camera.lookAt(
        Math.cos(lookAheadAngle) * lookR,
        boat.position.y,
        Math.sin(lookAheadAngle) * lookR
      );

      if (mouseButtonRef?.current) ref.current?.shoot();

    } else if (g.status === 'gameover') {
      g.speed *= 0.99;
      boat.rotation.z += 0.0004 * dt;
      boat.position.y -= 0.3 * delta;
      if (boat.position.y < -60) g.status = 'waitingReplay';
    }

    if (ambientRef?.current)
      ambientRef.current.intensity += (0.5 - ambientRef.current.intensity) * dt * 0.005;
  });

  return (
    // All geometry is BoxGeometry / CylinderGeometry — fully closed solids, no winding issues.
    // Local coords ~200 units, scale=0.28 → ~56 world units long.
    // BOAT_Y = OCEAN.y so local y=0 is the waterline; hull extends below and superstructure above.
    <group ref={groupRef} scale={[SCALE, SCALE, SCALE]} position={[0, BOAT_Y, 0]}>

      {/* ── Hull body — main solid below waterline, tapered bow via three stacked boxes ── */}
      {/* Centre hull block */}
      <mesh position={[0, -10, 0]} castShadow receiveShadow>
        <boxGeometry args={[180, 22, 90]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      {/* Bow taper — narrower forward box stacked in front */}
      <mesh position={[95, -6, 0]} castShadow receiveShadow>
        <boxGeometry args={[30, 16, 70]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      {/* Bow tip wedge */}
      <mesh position={[118, -2, 0]} castShadow receiveShadow>
        <boxGeometry args={[16, 10, 44]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* ── Waterline rub rail ── */}
      <mesh position={[0, 3, 0]} castShadow>
        <boxGeometry args={[196, 7, 98]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* ── Main deck ── */}
      <mesh position={[0, 10, 0]} castShadow receiveShadow>
        <boxGeometry args={[190, 6, 92]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* ── Wheelhouse — tall boxy bridge, set forward (tug style) ── */}
      <mesh position={[32, 52, 0]} castShadow receiveShadow>
        <boxGeometry args={[72, 76, 58]} />
        <meshPhongMaterial color={secondary} flatShading />
      </mesh>
      {/* Wheelhouse roof */}
      <mesh position={[32, 92, 0]} castShadow>
        <boxGeometry args={[76, 9, 62]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      {/* Bridge wings */}
      <mesh position={[32, 52, 43]} castShadow>
        <boxGeometry args={[56, 52, 12]} />
        <meshPhongMaterial color={secondary} flatShading />
      </mesh>
      <mesh position={[32, 52, -43]} castShadow>
        <boxGeometry args={[56, 52, 12]} />
        <meshPhongMaterial color={secondary} flatShading />
      </mesh>

      {/* ── Exhaust funnel ── */}
      <mesh position={[-8, 108, 0]} castShadow>
        <cylinderGeometry args={[12, 16, 48, 7]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      {/* Funnel colour band */}
      <mesh position={[-8, 130, 0]} castShadow>
        <cylinderGeometry args={[13, 13, 10, 7]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* ── Mast + cross-arm ── */}
      <mesh position={[-36, 126, 0]} castShadow>
        <cylinderGeometry args={[2.5, 4, 76, 5]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[-36, 162, 0]} castShadow>
        <boxGeometry args={[4, 4, 54]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* ── Stern work deck ── */}
      <mesh position={[-76, 36, 0]} castShadow>
        <cylinderGeometry args={[7, 7, 28, 6]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[-56, 26, 38]} castShadow>
        <boxGeometry args={[18, 8, 8]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[-56, 26, -38]} castShadow>
        <boxGeometry args={[18, 8, 8]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* ── Bow rubber fender ── */}
      <mesh position={[126, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[13, 13, 26, 8]} />
        <meshPhongMaterial color={0x111111} flatShading />
      </mesh>

    </group>
  );
});

export default FishingBoat;

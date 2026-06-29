import { useRef, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { WORLD, CAMERA } from '../constants/gameConfig';
import { makeQuad } from '../utils/math';
import Rider from './Rider';

const Dragon = forwardRef(({ mouseRef, ambientRef, projectilesRef, mouseButtonRef, flameModeRef, skin = {} }, ref) => {
  const groupRef  = useRef();
  const wingLRef  = useRef();
  const wingRRef  = useRef();
  const riderRef  = useRef();
  const gameRef   = useGame();
  const keysRef   = useRef({ w: false, a: false, s: false, d: false });
  const zoomRef   = useRef(CAMERA.zoomDefault);
  const elapsedRef = useRef(0);

  const weaponRef   = useRef(null);
  const lastShotRef = useRef(0);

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

  // Dragon scale colours — fall back to forest green
  const primary   = skin.primary   ?? 0x2d7a3a;
  const secondary = skin.secondary ?? 0x4fc066;
  const accent    = skin.accent    ?? 0x1a3a1f;

  // Belly highlight — slightly lighter version of accent
  const belly = 0x3a6e44;

  // Main body — tapered torso (wide front, narrowing at tail junction)
  const bodyGeo = useMemo(() => {
    const fUL = [ 55,  22,  28], fUR = [ 55,  22, -28];
    const fLL = [ 55, -22,  28], fLR = [ 55, -22, -28];
    const bUL = [-55,  18,  22], bUR = [-55,  18, -22];
    const bLL = [-55, -18,  18], bLR = [-55, -18, -18];
    const verts = new Float32Array([
      ...makeQuad(fUL, fUR, fLL, fLR),
      ...makeQuad(bUR, bUL, bLR, bLL),
      ...makeQuad(bUR, bLR, fUR, fLR),
      ...makeQuad(fUL, fLL, bUL, bLL),
      ...makeQuad(bUL, bUR, fUL, fUR),
      ...makeQuad(fLL, fLR, bLL, bLR),
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useImperativeHandle(ref, () => ({
    getPosition: () => groupRef.current?.position,

    equipWeapon(instance) {
      if (weaponRef.current && groupRef.current)
        groupRef.current.remove(weaponRef.current.mesh);
      weaponRef.current = instance;
      if (instance && groupRef.current)
        groupRef.current.add(instance.mesh);
    },

    shoot() {
      const weapon = weaponRef.current;
      if (!weapon || !groupRef.current) return;
      const g = gameRef.current;
      const now = Date.now() / 1000;
      if (now - lastShotRef.current < weapon.downtime()) return;
      lastShotRef.current = now;

      const worldDir = new THREE.Vector3(1, 0, 0)
        .applyQuaternion(groupRef.current.quaternion)
        .normalize();

      const scale = groupRef.current.scale.x;
      const localOffset = weapon.getMuzzleWorldPos().sub(groupRef.current.position);
      const worldPos = groupRef.current.position.clone().addScaledVector(
        localOffset.normalize(), localOffset.length() * scale
      );

      const damage = weapon.damage();

      if (weapon.isFlame?.()) {
        const angleDeg = flameModeRef?.current ?? 90;
        const rad = (angleDeg * Math.PI) / 180;
        const fireDir = new THREE.Vector3(
          worldDir.x * Math.cos(Math.PI / 2 - rad),
          -Math.sin(Math.PI / 2 - rad),
          worldDir.z * Math.cos(Math.PI / 2 - rad)
        ).normalize();
        projectilesRef.current?.spawnProjectile(damage, worldPos, fireDir, 1200, 'fire', 'flame');
      } else {
        projectilesRef.current?.spawnProjectile(damage, worldPos, worldDir, 1200);
      }
      g.statistics.shotsFired += 1;
    },

    gethit(enemyPos) {
      const g = gameRef.current;
      const dragon = groupRef.current;
      if (!dragon) return;
      const diff = dragon.position.clone().sub(enemyPos);
      const d = diff.length();
      g.planeCollisionSpeedX = 100 * diff.x / d;
      g.planeCollisionSpeedY = 100 * diff.y / d;
      if (ambientRef?.current) ambientRef.current.intensity = 2;
    },

    reset() {
      if (groupRef.current) {
        groupRef.current.position.set(0, WORLD.planeDefaultHeight, 0);
        groupRef.current.rotation.set(0, 0, 0);
      }
      if (weaponRef.current && groupRef.current)
        groupRef.current.remove(weaponRef.current.mesh);
      weaponRef.current = null;
    },
  }));

  useFrame((state, delta) => {
    const g  = gameRef.current;
    if (g.paused) return;
    const dt = delta * 1000;
    const dragon = groupRef.current;
    if (!dragon) return;

    // Wing flap — gentle sine sweep
    elapsedRef.current += delta;
    const flapAngle = Math.sin(elapsedRef.current * 3.5) * 0.28;
    if (wingLRef.current) wingLRef.current.rotation.x =  flapAngle;
    if (wingRRef.current) wingRRef.current.rotation.x = -flapAngle;

    if (g.status === 'playing') {
      const keys = keysRef.current;

      const accel = 0.6;
      if (keys.w) {
        g.planeOrbitSpeed = Math.min(g.planeOrbitSpeedMax, g.planeOrbitSpeed + accel * delta);
      } else if (keys.s) {
        g.planeOrbitSpeed = Math.max(g.planeOrbitSpeedMin, g.planeOrbitSpeed - accel * delta);
      }
      if (!keys.w && !keys.s) {
        g.planeOrbitSpeed = Math.max(g.planeOrbitSpeedMin, g.planeOrbitSpeed - accel * 0.3 * delta);
      }
      if (!g.planeOrbitSpeed) g.planeOrbitSpeed = g.planeOrbitSpeedMin;

      g.planeAngle += g.planeOrbitSpeed * delta;

      if (!g.planeOrbitRadius) g.planeOrbitRadius = (g.planeMinRadius + g.planeMaxRadius) * 0.5;
      if (keys.a) {
        g.planeOrbitRadius = Math.min(g.planeMaxRadius, g.planeOrbitRadius + g.planeRadialSpeed * delta);
      }
      if (keys.d) {
        g.planeOrbitRadius = Math.max(g.planeMinRadius, g.planeOrbitRadius - g.planeRadialSpeed * delta);
      }

      g.planeSpeed = (g.planeOrbitSpeed - g.planeOrbitSpeedMin) /
                     (g.planeOrbitSpeedMax - g.planeOrbitSpeedMin);

      const targetY = WORLD.planeDefaultHeight;
      g.planeCollisionDisplacementY += g.planeCollisionSpeedY;
      const finalY = targetY + g.planeCollisionDisplacementY;
      dragon.position.y += (finalY - dragon.position.y) * dt * 0.004;

      dragon.position.x = Math.cos(g.planeAngle) * g.planeOrbitRadius;
      dragon.position.z = Math.sin(g.planeAngle) * g.planeOrbitRadius;

      dragon.rotation.y = -g.planeAngle - Math.PI / 2;
      const bankTarget = keys.d ? -0.35 : keys.a ? 0.35 : 0.18;
      dragon.rotation.z += (bankTarget - dragon.rotation.z) * dt * 0.006;
      dragon.rotation.x = 0;

      g.planeCollisionSpeedY        += (0 - g.planeCollisionSpeedY)        * dt * 0.03;
      g.planeCollisionDisplacementY += (0 - g.planeCollisionDisplacementY) * dt * 0.01;

      const camAngle = g.planeAngle - 0.35;
      const z = zoomRef.current;
      const camDist  = (g.planeOrbitRadius + 760) * z;
      state.camera.position.set(
        Math.cos(camAngle) * camDist,
        dragon.position.y + 520 * z,
        Math.sin(camAngle) * camDist
      );
      state.camera.lookAt(dragon.position.x, dragon.position.y, dragon.position.z);

      if (mouseButtonRef?.current) ref.current?.shoot();

    } else if (g.status === 'gameover') {
      g.speed *= 0.99;
      dragon.rotation.z += (-Math.PI / 2 - dragon.rotation.z) * 0.0002 * dt;
      dragon.rotation.x += 0.0003 * dt;
      g.planeFallSpeed *= 1.05;
      dragon.position.y -= g.planeFallSpeed * dt;
      if (dragon.position.y < -200) g.status = 'waitingReplay';
    }

    riderRef.current?.updateHairs(g.speed ?? 0, delta);

    if (ambientRef?.current)
      ambientRef.current.intensity += (0.5 - ambientRef.current.intensity) * dt * 0.005;
  });

  return (
    <group ref={groupRef} scale={[0.25, 0.25, 0.25]} position={[0, WORLD.planeDefaultHeight, 0]}>

      {/* ── Main body torso ── */}
      <mesh castShadow receiveShadow>
        <primitive object={bodyGeo} attach="geometry" />
        <meshPhongMaterial color={primary} flatShading side={THREE.DoubleSide} />
      </mesh>

      {/* Belly scales */}
      <mesh position={[10, -22, 0]} castShadow>
        <boxGeometry args={[80, 6, 38]} />
        <meshPhongMaterial color={belly} flatShading />
      </mesh>

      {/* ── Neck ── */}
      <mesh position={[62, 14, 0]} castShadow receiveShadow>
        <boxGeometry args={[50, 28, 28]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* ── Head ── */}
      <mesh position={[90, 28, 0]} castShadow receiveShadow>
        <boxGeometry args={[44, 34, 36]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Snout */}
      <mesh position={[112, 20, 0]} castShadow receiveShadow>
        <boxGeometry args={[28, 16, 20]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Nostrils */}
      <mesh position={[126, 22, 6]}>
        <boxGeometry args={[4, 4, 5]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[126, 22, -6]}>
        <boxGeometry args={[4, 4, 5]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* Eyes */}
      <mesh position={[104, 34, 17]} castShadow>
        <boxGeometry args={[4, 8, 5]} />
        <meshPhongMaterial color={0xffdd00} flatShading /> {/* golden slit eyes */}
      </mesh>
      <mesh position={[104, 34, -17]} castShadow>
        <boxGeometry args={[4, 8, 5]} />
        <meshPhongMaterial color={0xffdd00} flatShading />
      </mesh>

      {/* Horns */}
      <mesh position={[88, 50, 14]} rotation={[0, 0, -0.5]} castShadow>
        <cylinderGeometry args={[2, 6, 24, 4]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[88, 50, -14]} rotation={[0, 0, -0.5]} castShadow>
        <cylinderGeometry args={[2, 6, 24, 4]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* ── Wings — pivot groups so rotation sweeps from root ── */}
      <group ref={wingLRef} position={[8, 16, 26]}>
        {/* Inner panel */}
        <mesh position={[0, 0, 36]} castShadow receiveShadow>
          <boxGeometry args={[62, 5, 68]} />
          <meshPhongMaterial color={secondary} flatShading />
        </mesh>
        {/* Outer tip */}
        <mesh position={[-18, 0, 80]} castShadow>
          <boxGeometry args={[42, 4, 48]} />
          <meshPhongMaterial color={secondary} flatShading />
        </mesh>
        {/* Wing claw */}
        <mesh position={[-36, 0, 92]} castShadow>
          <boxGeometry args={[8, 4, 8]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
      </group>

      <group ref={wingRRef} position={[8, 16, -26]}>
        <mesh position={[0, 0, -36]} castShadow receiveShadow>
          <boxGeometry args={[62, 5, 68]} />
          <meshPhongMaterial color={secondary} flatShading />
        </mesh>
        <mesh position={[-18, 0, -80]} castShadow>
          <boxGeometry args={[42, 4, 48]} />
          <meshPhongMaterial color={secondary} flatShading />
        </mesh>
        <mesh position={[-36, 0, -92]} castShadow>
          <boxGeometry args={[8, 4, 8]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
      </group>

      {/* ── Dorsal fin ── */}
      <mesh position={[-78, 10, 0]} castShadow>
        <boxGeometry args={[55, 22, 6]} />
        <meshPhongMaterial color={secondary} flatShading />
      </mesh>

      {/* ── Tail ── */}
      <mesh position={[-58, -5, 0]} castShadow receiveShadow>
        <boxGeometry args={[50, 18, 24]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      <mesh position={[-88, -12, 0]} castShadow>
        <boxGeometry args={[40, 12, 16]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      <mesh position={[-112, -18, 0]} castShadow>
        <boxGeometry args={[26, 8, 10]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* ── Front legs ── */}
      <mesh position={[38, -28, 22]} castShadow>
        <boxGeometry args={[12, 28, 12]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      <mesh position={[38, -28, -22]} castShadow>
        <boxGeometry args={[12, 28, 12]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      {/* Claws */}
      <mesh position={[38, -42, 22]} castShadow>
        <boxGeometry args={[14, 8, 16]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[38, -42, -22]} castShadow>
        <boxGeometry args={[14, 8, 16]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* ── Rider sits on back between neck and dorsal ── */}
      <group position={[18, 30, 0]}>
        <Rider ref={riderRef} />
      </group>

    </group>
  );
});

export default Dragon;

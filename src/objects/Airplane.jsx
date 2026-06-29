import { useRef, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { WORLD, CAMERA } from '../constants/gameConfig';
import { normalize, makeQuad, shapeGeo } from '../utils/math';
import Pilot from './Pilot';

const Airplane = forwardRef(({ mouseRef, ambientRef, projectilesRef, mouseButtonRef, flameModeRef, skin = {} }, ref) => {
  const groupRef  = useRef();
  const propRef   = useRef();
  const pilotRef  = useRef();
  const gameRef   = useGame();
  const keysRef   = useRef({ w: false, a: false, s: false, d: false });
  const zoomRef   = useRef(CAMERA.zoomDefault);

  const weaponRef   = useRef(null);
  const lastShotRef = useRef(0);

  // Track WASD key state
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

  // Skin colors — fall back to classic red palette
  const primary   = skin.primary   ?? 0xf25346;
  const secondary = skin.secondary ?? 0xd8d0d1;
  const accent    = skin.accent    ?? 0x59332e;

  // V2 cabin: explicit 8-corner BufferGeometry via makeQuad — no BoxGeometry hacking needed
  const cabinGeo = useMemo(() => {
    const fUL = [ 40,  25,  25], fUR = [ 40,  25, -25];
    const fLL = [ 40, -25,  25], fLR = [ 40, -25, -25];
    const bUL = [-40,  15,   5], bUR = [-40,  15,  -5];
    const bLL = [-40,   5,   5], bLR = [-40,   5,  -5];
    const verts = new Float32Array([
      ...makeQuad(fUL, fUR, fLL, fLR),  // front
      ...makeQuad(bUR, bUL, bLR, bLL),  // back (reversed winding for outward normal)
      ...makeQuad(bUR, bLR, fUR, fLR),  // right
      ...makeQuad(fUL, fLL, bUL, bLL),  // left
      ...makeQuad(bUL, bUR, fUL, fUR),  // top
      ...makeQuad(fLL, fLR, bLL, bLR),  // bottom
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const propGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(20, 10, 10, 1, 1, 1);
    shapeGeo(g, [
      [4, 0, -5, +5], [5, 0, -5, -5],
      [6, 0, +5, +5], [7, 0, +5, -5],
    ]);
    return g;
  }, []);

  const suspGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(4, 20, 4);
    g.translate(0, 10, 0);
    return g;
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

      // Direction: forward (+x) in plane's local space, rotated to world space
      const worldDir = new THREE.Vector3(1, 0, 0)
        .applyQuaternion(groupRef.current.quaternion)
        .normalize();

      // World-space muzzle position: plane position + local offset scaled
      const scale = groupRef.current.scale.x; // 0.25
      const localOffset = weapon.getMuzzleWorldPos().sub(groupRef.current.position);
      const worldPos = groupRef.current.position.clone().addScaledVector(
        localOffset.normalize(), localOffset.length() * scale
      );

      const damage = weapon.damage();

      // Flamethrower: angle dial (90°=straight horizontal, 15°=steep downward)
      if (weapon.isFlame?.()) {
        const angleDeg = flameModeRef?.current ?? 90;
        if (angleDeg >= 90) {
          projectilesRef.current?.spawnProjectile(damage, worldPos, worldDir, 1200);
        } else {
          const rad = (angleDeg * Math.PI) / 180;
          const groundDir = new THREE.Vector3(
            worldDir.x * Math.cos(rad),
            -Math.sin(rad),
            worldDir.z * Math.cos(rad)
          ).normalize();
          projectilesRef.current?.spawnProjectile(damage, worldPos.clone(), groundDir, 900, 'ground');
        }
      } else {
        projectilesRef.current?.spawnProjectile(damage, worldPos, worldDir, 1200);
      }
      g.statistics.shotsFired += 1;
    },

    gethit(enemyPos) {
      const g = gameRef.current;
      const plane = groupRef.current;
      if (!plane) return;
      const diff = plane.position.clone().sub(enemyPos);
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
      // Remove weapon
      if (weaponRef.current && groupRef.current)
        groupRef.current.remove(weaponRef.current.mesh);
      weaponRef.current = null;
    },
  }));

  useFrame((state, delta) => {
    const g  = gameRef.current;
    if (g.paused) return;
    const dt = delta * 1000;
    const mouse = mouseRef.current;
    const plane = groupRef.current;
    if (!plane) return;

    if (g.status === 'playing') {
      const keys = keysRef.current;

      // W/S — accelerate / decelerate orbit speed (rad/s)
      const accel = 0.6; // rad/s²
      if (keys.w) {
        g.planeOrbitSpeed = Math.min(g.planeOrbitSpeedMax, g.planeOrbitSpeed + accel * delta);
      } else if (keys.s) {
        g.planeOrbitSpeed = Math.max(g.planeOrbitSpeedMin, g.planeOrbitSpeed - accel * delta);
      }
      // Idle drift: coast toward min speed slowly
      if (!keys.w && !keys.s) {
        g.planeOrbitSpeed = Math.max(g.planeOrbitSpeedMin, g.planeOrbitSpeed - accel * 0.3 * delta);
      }
      // Initialise on first frame
      if (!g.planeOrbitSpeed) g.planeOrbitSpeed = g.planeOrbitSpeedMin;

      // Advance orbit angle
      g.planeAngle += g.planeOrbitSpeed * delta;

      // A/D — move outward (a) / inward (d) along radius
      if (!g.planeOrbitRadius) g.planeOrbitRadius = (g.planeMinRadius + g.planeMaxRadius) * 0.5;
      if (keys.a) {
        g.planeOrbitRadius = Math.min(g.planeMaxRadius, g.planeOrbitRadius + g.planeRadialSpeed * delta);
      }
      if (keys.d) {
        g.planeOrbitRadius = Math.max(g.planeMinRadius, g.planeOrbitRadius - g.planeRadialSpeed * delta);
      }

      // planeSpeed for GameLoop distance / propeller — map orbit speed to 0-1 range
      g.planeSpeed = (g.planeOrbitSpeed - g.planeOrbitSpeedMin) /
                     (g.planeOrbitSpeedMax - g.planeOrbitSpeedMin);

      // Altitude stays at default (no mouse altitude in WASD mode)
      const targetY = WORLD.planeDefaultHeight;
      g.planeCollisionDisplacementY += g.planeCollisionSpeedY;
      const finalY = targetY + g.planeCollisionDisplacementY;
      plane.position.y += (finalY - plane.position.y) * dt * 0.004;

      // Set XZ position from orbit angle + radius
      plane.position.x = Math.cos(g.planeAngle) * g.planeOrbitRadius;
      plane.position.z = Math.sin(g.planeAngle) * g.planeOrbitRadius;

      // Face tangent direction; bank based on radial input
      plane.rotation.y = -g.planeAngle - Math.PI / 2;
      const bankTarget = keys.d ? -0.35 : keys.a ? 0.35 : 0.18;
      plane.rotation.z += (bankTarget - plane.rotation.z) * dt * 0.006;
      plane.rotation.x = 0;

      g.planeCollisionSpeedY        += (0 - g.planeCollisionSpeedY)        * dt * 0.03;
      g.planeCollisionDisplacementY += (0 - g.planeCollisionDisplacementY) * dt * 0.01;

      // Camera: follow behind + above, always looking at disc center
      const camAngle = g.planeAngle - 0.35;
      const z = zoomRef.current;
      const camDist  = (g.planeOrbitRadius + 760) * z;
      state.camera.position.set(
        Math.cos(camAngle) * camDist,
        plane.position.y + 520 * z,
        Math.sin(camAngle) * camDist
      );
      state.camera.lookAt(plane.position.x, plane.position.y, plane.position.z);

      if (mouseButtonRef?.current) ref.current?.shoot();

    } else if (g.status === 'gameover') {
      g.speed *= 0.99;
      plane.rotation.z += (-Math.PI / 2 - plane.rotation.z) * 0.0002 * dt;
      plane.rotation.x += 0.0003 * dt;
      g.planeFallSpeed *= 1.05;
      plane.position.y -= g.planeFallSpeed * dt;
      if (plane.position.y < -200) g.status = 'waitingReplay';
    }

    if (propRef.current)
      propRef.current.rotation.x += 0.2 + g.planeSpeed * delta * 0.005 * 1000;

    pilotRef.current?.updateHairs(g.speed, delta);

    if (ambientRef?.current)
      ambientRef.current.intensity += (0.5 - ambientRef.current.intensity) * dt * 0.005;
  });

  return (
    <group ref={groupRef} scale={[0.25, 0.25, 0.25]} position={[0, WORLD.planeDefaultHeight, 0]}>
      {/* Cabin — tapered via explicit corner BufferGeometry */}
      <mesh castShadow receiveShadow>
        <primitive object={cabinGeo} attach="geometry" />
        <meshPhongMaterial color={primary} flatShading side={THREE.DoubleSide} />
      </mesh>

      {/* Engine */}
      <mesh position={[50, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[20, 50, 50]} />
        <meshPhongMaterial color={secondary} flatShading />
      </mesh>

      {/* Tail */}
      <mesh position={[-40, 20, 0]} castShadow receiveShadow>
        <boxGeometry args={[15, 20, 5]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Wings */}
      <mesh position={[0, 15, 0]} castShadow receiveShadow>
        <boxGeometry args={[30, 5, 120]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Windshield */}
      <mesh position={[20, 27, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 15, 20]} />
        <meshPhongMaterial color={secondary} transparent opacity={0.3} flatShading />
      </mesh>

      {/* Propeller hub + blades */}
      <group ref={propRef} position={[60, 0, 0]}>
        <mesh castShadow receiveShadow>
          <primitive object={propGeo} attach="geometry" />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
        <mesh position={[8, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 80, 10]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
        <mesh position={[8, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 80, 10]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
      </group>

      {/* Wheel guards */}
      <mesh position={[25, -20,  25]} castShadow receiveShadow>
        <boxGeometry args={[30, 15, 10]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>
      <mesh position={[25, -20, -25]} castShadow receiveShadow>
        <boxGeometry args={[30, 15, 10]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Wheels */}
      {[[25, -28, 25], [25, -28, -25]].map((pos, i) => (
        <group key={i} position={pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[24, 24, 4]} />
            <meshPhongMaterial color={accent} flatShading />
          </mesh>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[10, 10, 6]} />
            <meshPhongMaterial color={accent} flatShading />
          </mesh>
        </group>
      ))}
      <group position={[-35, -5, 0]} scale={[0.5, 0.5, 0.5]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[24, 24, 4]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[10, 10, 6]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
      </group>

      {/* Suspension strut */}
      <mesh position={[-35, -5, 0]} rotation={[0, 0, -0.3]} castShadow receiveShadow>
        <primitive object={suspGeo} attach="geometry" />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Pilot */}
      <group position={[5, 27, 0]}>
        <Pilot ref={pilotRef} />
      </group>
    </group>
  );
});

export default Airplane;

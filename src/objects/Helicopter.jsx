import { useRef, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { WORLD, CAMERA } from '../constants/gameConfig';
import { makeQuad } from '../utils/math';
import Pilot from './Pilot';

const Helicopter = forwardRef(({ mouseRef, ambientRef, projectilesRef, mouseButtonRef, flameModeRef, skin = {} }, ref) => {
  const groupRef     = useRef();
  const mainRotorRef = useRef();
  const tailRotorRef = useRef();
  const pilotRef     = useRef();
  const gameRef      = useGame();
  const keysRef      = useRef({ w: false, a: false, s: false, d: false });
  const zoomRef      = useRef(CAMERA.zoomDefault);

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

  const primary   = skin.primary   ?? 0xf4ce93;
  const secondary = skin.secondary ?? 0x59332e;
  const accent    = skin.accent    ?? 0x23190f;

  const fuselageGeo = useMemo(() => {
    const fUL = [ 55,  22,  22], fUR = [ 55,  22, -22];
    const fLL = [ 55, -18,  22], fLR = [ 55, -18, -22];
    const bUL = [-55,  18,  16], bUR = [-55,  18, -16];
    const bLL = [-55, -14,  16], bLR = [-55, -14, -16];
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

  const boomGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(5, 3, 90, 6);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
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
      // Flamethrower: angle dial (90°=straight horizontal, 15°=steep downward)
      if (weapon.isFlame?.()) {
        const angleDeg = flameModeRef?.current ?? 90;
        if (angleDeg >= 90) {
          projectilesRef.current?.spawnProjectile(weapon.damage(), worldPos, worldDir, 1200);
        } else {
          const rad = (angleDeg * Math.PI) / 180;
          const groundDir = new THREE.Vector3(
            worldDir.x * Math.cos(rad),
            -Math.sin(rad),
            worldDir.z * Math.cos(rad)
          ).normalize();
          projectilesRef.current?.spawnProjectile(weapon.damage(), worldPos.clone(), groundDir, 900, 'ground');
        }
      } else {
        projectilesRef.current?.spawnProjectile(weapon.damage(), worldPos, worldDir, 1200);
      }
      g.statistics.shotsFired += 1;
    },

    gethit(enemyPos) {
      const g = gameRef.current;
      const heli = groupRef.current;
      if (!heli) return;
      const diff = heli.position.clone().sub(enemyPos);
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
    const g = gameRef.current;
    if (g.paused) return;
    const dt   = delta * 1000;
    const heli = groupRef.current;
    if (!heli) return;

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
      heli.position.y += (finalY - heli.position.y) * dt * 0.004;

      heli.position.x = Math.cos(g.planeAngle) * g.planeOrbitRadius;
      heli.position.z = Math.sin(g.planeAngle) * g.planeOrbitRadius;

      // Helicopter faces tangent; slight tilt based on radial movement
      heli.rotation.y = -g.planeAngle - Math.PI / 2;
      const tiltTarget = keys.d ? -0.15 : keys.a ? 0.15 : 0;
      heli.rotation.z += (tiltTarget - heli.rotation.z) * dt * 0.006;
      heli.rotation.x = 0;

      g.planeCollisionSpeedY        += (0 - g.planeCollisionSpeedY)        * dt * 0.03;
      g.planeCollisionDisplacementY += (0 - g.planeCollisionDisplacementY) * dt * 0.01;

      const camAngle = g.planeAngle - 0.35;
      const z = zoomRef.current;
      const camDist  = (g.planeOrbitRadius + 760) * z;
      state.camera.position.set(
        Math.cos(camAngle) * camDist,
        heli.position.y + 520 * z,
        Math.sin(camAngle) * camDist
      );
      state.camera.lookAt(heli.position.x, heli.position.y, heli.position.z);

      if (mouseButtonRef?.current) ref.current?.shoot();

    } else if (g.status === 'gameover') {
      g.speed *= 0.99;
      heli.rotation.z += (-Math.PI / 2 - heli.rotation.z) * 0.0002 * dt;
      heli.rotation.x += 0.0003 * dt;
      g.planeFallSpeed *= 1.05;
      heli.position.y -= g.planeFallSpeed * dt;
      if (heli.position.y < -200) g.status = 'waitingReplay';
    }

    if (mainRotorRef.current)
      mainRotorRef.current.rotation.y += 0.15 + g.planeSpeed * delta * 3;
    if (tailRotorRef.current)
      tailRotorRef.current.rotation.z += 0.2 + g.planeSpeed * delta * 4;

    pilotRef.current?.updateHairs(g.speed, delta);

    if (ambientRef?.current)
      ambientRef.current.intensity += (0.5 - ambientRef.current.intensity) * dt * 0.005;
  });

  return (
    <group ref={groupRef} scale={[0.25, 0.25, 0.25]} position={[0, WORLD.planeDefaultHeight, 0]}>

      {/* Fuselage */}
      <mesh castShadow receiveShadow>
        <primitive object={fuselageGeo} attach="geometry" />
        <meshPhongMaterial color={primary} flatShading side={THREE.DoubleSide} />
      </mesh>

      {/* Cabin bubble */}
      <mesh position={[60, 5, 0]} castShadow>
        <sphereGeometry args={[22, 6, 5]} />
        <meshPhongMaterial color={primary} flatShading transparent opacity={0.85} />
      </mesh>

      {/* Cockpit window */}
      <mesh position={[62, 8, 0]}>
        <sphereGeometry args={[16, 5, 4]} />
        <meshPhongMaterial color={0x88ccff} transparent opacity={0.25} flatShading />
      </mesh>

      {/* Engine block */}
      <mesh position={[-20, 26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[7, 5, 18, 6]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* Tail boom */}
      <mesh position={[-95, 5, 0]} castShadow receiveShadow>
        <primitive object={boomGeo} attach="geometry" />
        <meshPhongMaterial color={secondary} flatShading />
      </mesh>

      {/* Tail fin vertical */}
      <mesh position={[-138, 18, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 30, 4]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Tail fin horizontal */}
      <mesh position={[-138, 8, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 5, 40]} />
        <meshPhongMaterial color={primary} flatShading />
      </mesh>

      {/* Main rotor mast */}
      <mesh position={[0, 28, 0]} castShadow>
        <cylinderGeometry args={[4, 4, 12, 6]} />
        <meshPhongMaterial color={accent} flatShading />
      </mesh>

      {/* Main rotor */}
      <group ref={mainRotorRef} position={[0, 36, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[6, 6, 8, 6]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
        {[0, Math.PI / 2].map((rot, i) => (
          <mesh key={i} rotation={[0, rot, 0]} castShadow>
            <boxGeometry args={[130, 4, 14]} />
            <meshPhongMaterial color={accent} flatShading />
          </mesh>
        ))}
      </group>

      {/* Tail rotor */}
      <group ref={tailRotorRef} position={[-140, 20, -6]}>
        <mesh castShadow>
          <cylinderGeometry args={[3, 3, 5, 5]} />
          <meshPhongMaterial color={accent} flatShading />
        </mesh>
        {[0, Math.PI / 2].map((rot, i) => (
          <mesh key={i} rotation={[rot, 0, 0]} castShadow>
            <boxGeometry args={[4, 38, 8]} />
            <meshPhongMaterial color={accent} flatShading />
          </mesh>
        ))}
      </group>

      {/* Landing skids */}
      {[-28, 28].map((z, i) => (
        <group key={i}>
          <mesh position={[ 25, -28, z]} castShadow receiveShadow>
            <boxGeometry args={[4, 14, 4]} />
            <meshPhongMaterial color={secondary} flatShading />
          </mesh>
          <mesh position={[-20, -28, z]} castShadow receiveShadow>
            <boxGeometry args={[4, 14, 4]} />
            <meshPhongMaterial color={secondary} flatShading />
          </mesh>
          <mesh position={[0, -36, z]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[3, 3, 70, 5]} />
            <meshPhongMaterial color={accent} flatShading />
          </mesh>
        </group>
      ))}

      {/* Pilot */}
      <group position={[15, 14, 0]}>
        <Pilot ref={pilotRef} />
      </group>
    </group>
  );
});

export default Helicopter;

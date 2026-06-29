import { useRef, useCallback, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useGame } from './context/GameContext';
import { useVehicle } from './context/VehicleContext';
import { useMousePos } from './hooks/useMousePos';
import { FlameGun } from './weapons/FlameGun';
import { makeInitialGame, generateIslands, WORLD, CAMERA, LIGHTING, FOG_NEAR, FOG_FAR } from './constants/gameConfig';
import { VEHICLES, DEFAULT_VEHICLE_ID, DEFAULT_SKIN_ID } from './constants/vehicles';
import { LEVEL_THEMES, COLOR_SEA } from './constants/colors';
import DiscWorld from './objects/DiscWorld';
import DiscOcean from './objects/DiscOcean';
import WorldFog from './objects/WorldFog';
import CloudsHolder from './objects/CloudsHolder';
import Dragon from './objects/Dragon';
import Helicopter from './objects/Helicopter';
import FishingBoat from './objects/FishingBoat';
import CoinsHolder from './objects/CoinsHolder';
import EnemiesHolder from './objects/EnemiesHolder';
import ProjectilesHolder from './objects/ProjectilesHolder';
import CollectiblesHolder from './objects/CollectiblesHolder';
import BuildingsHolder from './objects/BuildingsHolder';
import EnemyAirplanesHolder from './objects/EnemyAirplanesHolder';
import ParticlesHolder from './objects/ParticlesHolder';
import GameLoop from './ui/GameLoop';
import GameUI from './ui/GameUI';

const CameraSetup = () => {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(...CAMERA.initPos);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
};

const Scene = ({
  mouseRef, mouseButtonRef, flameModeRef, airplaneRef, coinsRef, enemiesRef,
  projectilesRef, collectiblesRef, buildingsRef, enemyAirplanesRef,
  ambientRef, seaColorRef, fogRef, hemiRef, applyTheme,
  onLevelUp, onFinish, vehicleId, skin, patches,
}) => (
  <>
    <CameraSetup />
    <fog ref={fogRef} attach="fog" args={[LEVEL_THEMES[0].fog, FOG_NEAR, FOG_FAR]} />
    <hemisphereLight ref={hemiRef} args={[LEVEL_THEMES[0].hemi, LIGHTING.hemiGround, LIGHTING.hemiIntensity]} />
    <ambientLight ref={ambientRef} color={LIGHTING.ambientColor} intensity={LIGHTING.ambientIntensity} />
    <directionalLight
      castShadow
      position={LIGHTING.sunPos}
      intensity={LIGHTING.sunIntensity}
      shadow-mapSize={[LIGHTING.shadowMapSize, LIGHTING.shadowMapSize]}
      shadow-camera-left={-LIGHTING.shadowExtent}
      shadow-camera-right={LIGHTING.shadowExtent}
      shadow-camera-top={LIGHTING.shadowExtent}
      shadow-camera-bottom={-LIGHTING.shadowExtent}
      shadow-camera-near={1}
      shadow-camera-far={LIGHTING.shadowFar}
    />
    <ParticlesHolder>
      <DiscWorld patches={patches} />
      <DiscOcean seaColorRef={seaColorRef} />
      <WorldFog />
      <CloudsHolder />
      {vehicleId === 'helicopter'
        ? <Helicopter
            ref={airplaneRef}
            mouseRef={mouseRef}
            mouseButtonRef={mouseButtonRef}
            flameModeRef={flameModeRef}
            ambientRef={ambientRef}
            projectilesRef={projectilesRef}
            skin={skin}
          />
        : vehicleId === 'boat'
        ? <FishingBoat
            ref={airplaneRef}
            mouseRef={mouseRef}
            mouseButtonRef={mouseButtonRef}
            flameModeRef={flameModeRef}
            ambientRef={ambientRef}
            projectilesRef={projectilesRef}
            skin={skin}
            patches={patches}
          />
        : <Dragon
            ref={airplaneRef}
            mouseRef={mouseRef}
            mouseButtonRef={mouseButtonRef}
            flameModeRef={flameModeRef}
            ambientRef={ambientRef}
            projectilesRef={projectilesRef}
            skin={skin}
          />
      }
      <CoinsHolder        ref={coinsRef}        airplaneRef={airplaneRef} vehicleId={vehicleId} />
      <EnemiesHolder      ref={enemiesRef}      airplaneRef={airplaneRef} projectilesRef={projectilesRef} vehicleId={vehicleId} />
      <ProjectilesHolder  ref={projectilesRef} />
      <CollectiblesHolder ref={collectiblesRef} airplaneRef={airplaneRef} vehicleId={vehicleId} />
      <BuildingsHolder    ref={buildingsRef}    airplaneRef={airplaneRef} projectilesRef={projectilesRef} patches={patches} />
      <EnemyAirplanesHolder ref={enemyAirplanesRef} airplaneRef={airplaneRef} projectilesRef={projectilesRef} vehicleId={vehicleId} />
      <GameLoop
        coinsRef={coinsRef}
        enemiesRef={enemiesRef}
        collectiblesRef={collectiblesRef}
        seaColorRef={seaColorRef}
        fogRef={fogRef}
        hemiRef={hemiRef}
        applyTheme={applyTheme}
        airplaneRef={airplaneRef}
        enemyAirplanesRef={enemyAirplanesRef}
        onLevelUp={onLevelUp}
        onFinish={onFinish}
      />
    </ParticlesHolder>
  </>
);

const App = () => {
  const mouseRef        = useMousePos();
  const gameRef         = useGame();
  const vehicleRef      = useVehicle();
  const mouseButtonRef  = useRef(false);
  const flameModeRef    = useRef(90); // degrees: 90=straight, 15=max ground angle
  const airplaneRef     = useRef();
  const coinsRef        = useRef();
  const enemiesRef      = useRef();
  const projectilesRef  = useRef();
  const collectiblesRef = useRef();
  const buildingsRef      = useRef();
  const enemyAirplanesRef = useRef();
  const ambientRef      = useRef();
  const seaColorRef     = useRef(COLOR_SEA[0]);
  const fogRef          = useRef();
  const hemiRef         = useRef();
  const canvasRef       = useRef();
  const announceLevelRef = useRef(null);

  const [activeVehicle, setActiveVehicle] = useState({
    vehicleId: DEFAULT_VEHICLE_ID,
    skin: VEHICLES[DEFAULT_VEHICLE_ID].skins[DEFAULT_SKIN_ID],
  });
  const [patches, setPatches] = useState(() => generateIslands(Math.floor(Math.random() * 0xffffff)));

  useEffect(() => {
    const onKeyDown = (e) => {
      const g = gameRef.current;
      if (e.code === 'KeyP' && g.status === 'playing') g.paused = !g.paused;
      if (e.code === 'Space') airplaneRef.current?.shoot();
      if (e.code === 'ArrowUp')   flameModeRef.current = Math.min(90, flameModeRef.current + 15);
      if (e.code === 'ArrowDown') flameModeRef.current = Math.max(15, flameModeRef.current - 15);
    };
    const onMouseDown = (e) => { if (e.button === 0) mouseButtonRef.current = true;  };
    const onMouseUp   = (e) => { if (e.button === 0) mouseButtonRef.current = false; };
    window.addEventListener('keydown',   onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup',   onMouseUp);
    return () => {
      window.removeEventListener('keydown',   onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup',   onMouseUp);
    };
  }, [gameRef]);

  const applyTheme = useCallback((level) => {
    const t = LEVEL_THEMES[(level - 1) % LEVEL_THEMES.length];
    seaColorRef.current = t.sea;
    if (fogRef.current)  fogRef.current.color.setHex(t.fog);
    if (hemiRef.current) hemiRef.current.color.setHex(t.hemi);
    if (canvasRef.current) canvasRef.current.style.background =
      `linear-gradient(${t.skyTop}, ${t.skyBot})`;
  }, []);

  const handleStart = useCallback(() => {
    const { vehicleId, skinId } = vehicleRef.current;
    const vehicle = VEHICLES[vehicleId] ?? VEHICLES[DEFAULT_VEHICLE_ID];
    const skin    = vehicle.skins[skinId] ?? vehicle.skins[DEFAULT_SKIN_ID];
    const fresh   = makeInitialGame(vehicle.physics);
    Object.assign(gameRef.current, fresh);
    gameRef.current.status         = 'playing';
    gameRef.current.vehicleId      = vehicleId;
    gameRef.current.ceasefireUntil = Date.now() / 1000 + 5;
    setActiveVehicle({ vehicleId, skin });
    setPatches(generateIslands(fresh.worldSeed));
    applyTheme(1);
    announceLevelRef.current?.(1);
    setTimeout(() => airplaneRef.current?.equipWeapon(new FlameGun()), 100);
  }, [gameRef, vehicleRef, applyTheme]);

  const handleLevelUp = useCallback((level) => {
    announceLevelRef.current?.(level);
  }, []);

  const handleFinish = useCallback(() => {
    gameRef.current.status = 'finished';
  }, [gameRef]);

  const handleReplay = useCallback(() => {
    const { vehicleId, skinId } = vehicleRef.current;
    const vehicle = VEHICLES[vehicleId] ?? VEHICLES[DEFAULT_VEHICLE_ID];
    const skin    = vehicle.skins[skinId] ?? vehicle.skins[DEFAULT_SKIN_ID];
    const fresh   = makeInitialGame(vehicle.physics);
    Object.assign(gameRef.current, fresh);
    gameRef.current.status         = 'playing';
    gameRef.current.vehicleId      = vehicleId;
    gameRef.current.ceasefireUntil = Date.now() / 1000 + 5;
    setActiveVehicle({ vehicleId, skin });
    setPatches(generateIslands(fresh.worldSeed));
    applyTheme(1);
    airplaneRef.current?.reset();
    coinsRef.current?.reset();
    enemiesRef.current?.reset();
    collectiblesRef.current?.reset();
    buildingsRef.current?.reset();
    enemyAirplanesRef.current?.reset();
    announceLevelRef.current?.(1);
  }, [gameRef, vehicleRef, applyTheme]);

  return (
    <>
      <GameUI
        onStart={handleStart}
        onReplay={handleReplay}
        onMountAnnouncer={(fn) => { announceLevelRef.current = fn; }}
      />
      <Canvas
        ref={canvasRef}
        shadows
        camera={{ fov: CAMERA.fov, near: CAMERA.near, far: CAMERA.far }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          width: '100%',
          height: '100%',
          background: `linear-gradient(${LEVEL_THEMES[0].skyTop}, ${LEVEL_THEMES[0].skyBot})`,
        }}
      >
        <Scene
          mouseRef={mouseRef}
          mouseButtonRef={mouseButtonRef}
          flameModeRef={flameModeRef}
          airplaneRef={airplaneRef}
          coinsRef={coinsRef}
          enemiesRef={enemiesRef}
          projectilesRef={projectilesRef}
          collectiblesRef={collectiblesRef}
          buildingsRef={buildingsRef}
          enemyAirplanesRef={enemyAirplanesRef}
          ambientRef={ambientRef}
          seaColorRef={seaColorRef}
          fogRef={fogRef}
          hemiRef={hemiRef}
          applyTheme={applyTheme}
          onLevelUp={handleLevelUp}
          onFinish={handleFinish}
          vehicleId={activeVehicle.vehicleId}
          skin={activeVehicle.skin}
          patches={patches}
        />
      </Canvas>
    </>
  );
};

export default App;

import { useFrame } from '@react-three/fiber';
import { useGame } from '../context/GameContext';
import { WORLD } from '../constants/gameConfig';
import { FlameGun } from '../weapons/FlameGun';

const DANGER_RADIUS   = 400;
const DANGER_COUNTDOWN = 10;

const GameLoop = ({
  coinsRef, enemiesRef, collectiblesRef, seaColorRef,
  fogRef, hemiRef, applyTheme,
  airplaneRef, enemyAirplanesRef, onLevelUp, onGameOver, onFinish,
}) => {
  const gameRef = useGame();

  useFrame((_, delta) => {
    const g = gameRef.current;

    if (g.status === 'intro' || g.status === 'waitingReplay' ||
        g.status === 'finished' || g.paused) return;

    const dt = delta * 1000;

    if (g.status === 'playing') {

      // Spawn one enemy airplane at game start (before distance gates kick in)
      if (!g._enemyPlaneStartSpawned) {
        g._enemyPlaneStartSpawned = true;
        enemyAirplanesRef?.current?.spawnAirplane();
      }

      // ── Danger zone: too close to centre ──────────────────────────────────
      const inDanger = (g.planeOrbitRadius > 0) && (g.planeOrbitRadius < DANGER_RADIUS);
      if (inDanger) {
        if (g.dangerZoneTimer === undefined) g.dangerZoneTimer = DANGER_COUNTDOWN;
        g.dangerZoneTimer -= delta;
        if (g.dangerZoneTimer <= 0) {
          g.status = 'gameover';
          g.dangerZoneTimer = undefined;
          return;
        }
      } else {
        g.dangerZoneTimer = undefined;
      }

      // Suppress spawning while in danger zone
      if (!inDanger) {
        g.baseSpeed += (g.targetBaseSpeed - g.baseSpeed) * dt * 0.02;
        g.speed      = g.baseSpeed * (g.planeSpeed || g.planeMinSpeed);
        g.distance  += g.speed * dt * WORLD.ratioSpeedDistance;
      }

      const df = Math.floor(g.distance);

      // Speed ramp
      if (df % WORLD.distanceForSpeedUpdate === 0 && df > g.speedLastUpdate) {
        g.speedLastUpdate = df;
        g.targetBaseSpeed += WORLD.incrementSpeedByTime * dt;
      }

      if (!inDanger) {
        // Coin spawning
        if (df % WORLD.distanceForCoinsSpawn === 0 && df > g.coinLastSpawn) {
          g.coinLastSpawn = df;
          coinsRef.current?.spawnCoins();
        }

        // Enemy spawning
        if (df % g.distanceForEnemiesSpawn === 0 && df > g.enemyLastSpawn) {
          g.enemyLastSpawn = df;
          enemiesRef.current?.spawnEnemies();

          // Enemy airplanes every other wave
          if (g.level >= 1) {
            g.enemyAirplaneCounter = (g.enemyAirplaneCounter || 0) + 1;
            if (g.enemyAirplaneCounter % 2 === 0)
              enemyAirplanesRef?.current?.spawnAirplane();
          }
        }
      }

      // Level progression
      if (df % WORLD.distanceForLevelUpdate === 0 && df > g.levelLastUpdate) {
        g.levelLastUpdate = df;
        g.level += 1;

        if (g.level > WORLD.levelCount) {
          g.status = 'finished';
          onFinish?.();
          return;
        }

        g.targetBaseSpeed = WORLD.initSpeed + WORLD.incrementSpeedByLevel * g.level;
        applyTheme?.(g.level);
        onLevelUp?.(g.level);
      }

      // Collectible spawning — FlameGun drops early, hearts fill lives
      if (!inDanger) {
        if (!g.spawnedFlameGun && g.distance > WORLD.flameGunLevelDrop * WORLD.distanceForLevelUpdate) {
          g.spawnedFlameGun = true;
          collectiblesRef.current?.spawnFlameGun(() =>
            airplaneRef.current?.equipWeapon(new FlameGun())
          );
        }

        // Heart collectible
        if (g.lifes < g.maxLifes &&
            (g.distance - g.lastLifeSpawn) > WORLD.pauseLifeSpawn &&
            Math.random() < 0.01 * delta * 60) {
          g.lastLifeSpawn = g.distance;
          collectiblesRef.current?.spawnHeart(() => {
            g.lifes = Math.min(g.maxLifes, g.lifes + 1);
          });
        }
      }
    }
  });

  return null;
};

export default GameLoop;

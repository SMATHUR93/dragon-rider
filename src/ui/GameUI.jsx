import { useEffect, useState, useRef, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { useVehicle } from '../context/VehicleContext';
import { WORLD } from '../constants/gameConfig';
import { VEHICLES, DEFAULT_VEHICLE_ID, DEFAULT_SKIN_ID } from '../constants/vehicles';
import './GameUI.css';

const CIRC = 502;

const StatBar = ({ label, value, max = 5, modifier }) => (
  <div className="stat-row">
    <span className="stat-row__label">{label}</span>
    <div className="stat-row__track">
      <div
        className={`stat-row__fill stat-row__fill--${modifier}`}
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  </div>
);

const GameUI = ({ onStart, onReplay, onMountAnnouncer }) => {
  const gameRef    = useGame();
  const vehicleRef = useVehicle();
  const levelAnnouncerRef = useRef(null);

  const [selectedVehicle, setSelectedVehicle] = useState(DEFAULT_VEHICLE_ID);
  const [selectedSkin,    setSelectedSkin]    = useState(DEFAULT_SKIN_ID);

  const [ui, setUi] = useState({
    status:          'intro',
    lifes:           VEHICLES[DEFAULT_VEHICLE_ID].physics.maxLifes,
    coins:           0,
    distance:        0,
    level:           1,
    progress:        0,
    stats:           null,
    dangerZoneTimer: undefined,
    vehicleId:       '',
  });

  useEffect(() => {
    const id = setInterval(() => {
      const g = gameRef.current;
      setUi({
        status:          g.status,
        lifes:           g.lifes,
        coins:           g.coins,
        distance:        Math.floor(g.distance),
        level:           Math.floor(g.level),
        progress:        (g.distance % WORLD.distanceForLevelUpdate) / WORLD.distanceForLevelUpdate,
        stats:           g.status === 'finished' ? { ...g.statistics } : null,
        dangerZoneTimer: g.dangerZoneTimer,
        vehicleId:       g.vehicleId || '',
      });
    }, 100);
    return () => clearInterval(id);
  }, [gameRef]);

  const announceLevel = useCallback((level) => {
    const el = levelAnnouncerRef.current;
    if (!el) return;
    el.querySelector('.new-level-num').textContent = level;
    el.style.visibility = 'visible';
    el.style.animationDuration = '1000ms';
    el.classList.add('animating');
    setTimeout(() => {
      el.style.visibility = 'hidden';
      el.classList.remove('animating');
    }, 1000);
  }, []);

  useEffect(() => {
    onMountAnnouncer?.(announceLevel);
  }, [announceLevel, onMountAnnouncer]);

  const handleStart = () => {
    vehicleRef.current = { vehicleId: selectedVehicle, skinId: selectedSkin };
    onStart();
  };

  const vehicle = VEHICLES[selectedVehicle];
  const skins   = Object.entries(vehicle.skins);

  const dashOffset = CIRC * (1 - ui.progress);

  // During intro show selected vehicle's heart count; once playing use live gameRef.maxLifes
  const heartsMax = ui.status === 'intro'
    ? vehicle.physics.maxLifes
    : (gameRef.current?.maxLifes ?? vehicle.physics.maxLifes);

  return (
    <div className="aviator-ui">

      {/* ── Intro / Vehicle Selection Screen ── */}
      {ui.status === 'intro' && (
        <div className="intro-screen">
          <h2>Dragon Rider</h2>
          <p>choose your ride</p>

          {/* Vehicle tabs */}
          <div className="vehicle-tabs">
            {Object.values(VEHICLES).map(v => (
              <button
                key={v.id}
                className={`vehicle-tab${selectedVehicle === v.id ? ' active' : ''}`}
                onClick={() => { setSelectedVehicle(v.id); setSelectedSkin(DEFAULT_SKIN_ID); }}
              >
                {v.emoji} {v.label}
              </button>
            ))}
          </div>

          {/* Skin dots */}
          <div className="skin-selector">
            {skins.map(([id, skin]) => (
              <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div
                  className={`skin-dot${selectedSkin === id ? ' active' : ''}`}
                  style={{ background: `#${skin.primary.toString(16).padStart(6, '0')}` }}
                  onClick={() => setSelectedSkin(id)}
                />
                <span className="skin-label">{skin.label}</span>
              </div>
            ))}
          </div>

          {/* Stat bars */}
          <div className="vehicle-stats">
            <StatBar label="Speed"   value={vehicle.stats.speed}   modifier="speed"   />
            <StatBar label="Agility" value={vehicle.stats.agility} modifier="agility" />
            <StatBar label="Armor"   value={vehicle.stats.armor}   modifier="armor"   />
          </div>

          {/* Flavor text */}
          <p className="vehicle-flavor">{vehicle.flavor}</p>

          <button className="start-btn" onClick={handleStart}>Start</button>
        </div>
      )}

      {/* ── Score Screen ── */}
      {ui.status === 'finished' && ui.stats && (
        <div className="score-screen">
          <div className="score-screen__card">
            <h2>Map Complete!</h2>
            <div className="score-screen__lines">
              <div>
                <span>Coins collected</span>
                <span>{ui.stats.coinsCollected} / {ui.stats.coinsSpawned}</span>
              </div>
              <div>
                <span>Enemies killed</span>
                <span>{ui.stats.enemiesKilled} / {ui.stats.enemiesSpawned}</span>
              </div>
              <div>
                <span>Shots fired</span>
                <span>{ui.stats.shotsFired}</span>
              </div>
              <div>
                <span>Lives lost</span>
                <span>{ui.stats.lifesLost}</span>
              </div>
            </div>
            <p>Thanks for playing!</p>
          </div>
        </div>
      )}

      {/* ── HUD ── */}
      <div className="aviator-header">
        <h1><span>the</span>Dragon Rider</h1>
        <div className="score">
          <div className="score__content">
            <div className="score__label">level</div>
            <div className="score__value score__value--level">{ui.level}</div>
            <svg className="level-circle" viewBox="0 0 200 200">
              <circle r="80" cx="100" cy="100" fill="none" stroke="#ab9c77" strokeWidth="24" />
              <circle r="80" cx="100" cy="100" fill="none" stroke="#f1d796" strokeWidth="14"
                strokeDasharray={CIRC} strokeDashoffset={dashOffset} />
            </svg>
          </div>
          <div className="score__content">
            <div className="score__label">distance</div>
            <div className="score__value score__value--dist">
              {String(ui.distance).padStart(4, '0')}
            </div>
          </div>
          <div className="score__content">
            <div className="score__label">coins</div>
            <div className="score__value score__value--coins">{ui.coins}</div>
          </div>
        </div>

        <div className="hearts">
          {Array.from({ length: heartsMax }, (_, i) => (
            <span key={i} className={`heart${i >= ui.lifes ? ' lost' : ''}`}>❤</span>
          ))}
        </div>
      </div>

      {/* ── Danger Zone Warning ── */}
      {ui.dangerZoneTimer !== undefined && (
        <div className="danger-warning">
          <span className="danger-warning__text">
            {ui.vehicleId === 'boat' ? '⚠ TOO CLOSE TO ISLAND ROCKS' : '⚠ TOO CLOSE TO CENTRE'}
          </span>
          <span className="danger-warning__timer">{Math.ceil(ui.dangerZoneTimer)}s</span>
        </div>
      )}

      {/* ── Level Announcer ── */}
      <div className="new-level" ref={levelAnnouncerRef}>
        <div className="new-level-label">Level</div>
        <div className="new-level-num">1</div>
      </div>

      {/* ── Replay overlay ── */}
      {ui.status === 'waitingReplay' && (
        <div className="replay-msg" onClick={onReplay}>Click to Replay</div>
      )}
    </div>
  );
};

export default GameUI;

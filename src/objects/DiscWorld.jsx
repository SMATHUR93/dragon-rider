import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DISC, CENTRAL_ISLAND, MOUNTAIN, PATCH, TREE, TREE_ROUND, TREE_PALM } from '../constants/gameConfig';

// ─── Tree variants ────────────────────────────────────────────────────────────

const TreePine = ({ position, scale = 1 }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, TREE.trunkHeight / 4, 0]} castShadow>
      <cylinderGeometry args={[TREE.trunkRadiusTop, TREE.trunkRadiusBot, TREE.trunkHeight, TREE.trunkSides]} />
      <meshPhongMaterial color={TREE.trunkColor} flatShading />
    </mesh>
    <mesh position={[0, TREE.cone1Y, 0]} castShadow>
      <coneGeometry args={[TREE.cone1Radius, TREE.cone1Height, TREE.cone1Sides]} />
      <meshPhongMaterial color={TREE.cone1Color} flatShading />
    </mesh>
    <mesh position={[0, TREE.cone2Y, 0]} castShadow>
      <coneGeometry args={[TREE.cone2Radius, TREE.cone2Height, TREE.cone2Sides]} />
      <meshPhongMaterial color={TREE.cone2Color} flatShading />
    </mesh>
  </group>
);

const TreeRound = ({ position, scale = 1 }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, TREE_ROUND.trunkHeight / 4, 0]} castShadow>
      <cylinderGeometry args={[TREE_ROUND.trunkRadiusTop, TREE_ROUND.trunkRadiusBot, TREE_ROUND.trunkHeight, TREE_ROUND.trunkSides]} />
      <meshPhongMaterial color={TREE_ROUND.trunkColor} flatShading />
    </mesh>
    <mesh position={[0, TREE_ROUND.canopyY, 0]} castShadow>
      <sphereGeometry args={[TREE_ROUND.canopyRadius, TREE_ROUND.canopyWidthSegs, TREE_ROUND.canopyHeightSegs]} />
      <meshPhongMaterial color={TREE_ROUND.canopyColor} flatShading />
    </mesh>
  </group>
);

const TreePalm = ({ position, scale = 1 }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, TREE_PALM.trunkHeight / 2, 0]} castShadow>
      <cylinderGeometry args={[TREE_PALM.trunkRadiusTop, TREE_PALM.trunkRadiusBot, TREE_PALM.trunkHeight, TREE_PALM.trunkSides]} />
      <meshPhongMaterial color={TREE_PALM.trunkColor} flatShading />
    </mesh>
    {TREE_PALM.fronds.map((f, i) => (
      <mesh
        key={i}
        position={[
          Math.cos(f.ay) * TREE_PALM.frondRadius * 0.5,
          TREE_PALM.trunkHeight + f.dy,
          Math.sin(f.ay) * TREE_PALM.frondRadius * 0.5,
        ]}
        rotation={[f.tx, f.ay, f.tz]}
        castShadow
      >
        <coneGeometry args={[TREE_PALM.frondRadius, TREE_PALM.frondHeight, TREE_PALM.frondSides]} />
        <meshPhongMaterial color={TREE_PALM.frondColor} flatShading />
      </mesh>
    ))}
  </group>
);

const AnyTree = ({ position, scale, treeType }) => {
  if (treeType === 'round') return <TreeRound position={position} scale={scale} />;
  if (treeType === 'palm')  return <TreePalm  position={position} scale={scale} />;
  return <TreePine position={position} scale={scale} />;
};

// ─── Buildings ────────────────────────────────────────────────────────────────

const Hut = () => (
  <group>
    <mesh position={[0, 12, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[22, 24, 24, 6]} />
      <meshPhongMaterial color={0xd4a96a} flatShading />
    </mesh>
    <mesh position={[0, 32, 0]} castShadow>
      <coneGeometry args={[28, 20, 6]} />
      <meshPhongMaterial color={0xc17f3a} flatShading />
    </mesh>
    {/* door */}
    <mesh position={[22, 6, 0]} castShadow>
      <boxGeometry args={[2, 14, 10]} />
      <meshPhongMaterial color={0x5a3a1a} flatShading />
    </mesh>
  </group>
);

const Castle = () => (
  <group>
    {/* Main keep */}
    <mesh position={[0, 40, 0]} castShadow receiveShadow>
      <boxGeometry args={[60, 80, 60]} />
      <meshPhongMaterial color={0x8a8070} flatShading />
    </mesh>
    {/* Battlements — 4 merlons on top */}
    {[[-22,-22],[22,-22],[22,22],[-22,22]].map(([bx,bz],i) => (
      <mesh key={i} position={[bx, 86, bz]} castShadow>
        <boxGeometry args={[14, 12, 14]} />
        <meshPhongMaterial color={0x7a7060} flatShading />
      </mesh>
    ))}
    {/* Corner towers */}
    {[[-26,-26],[26,-26],[26,26],[-26,26]].map(([tx,tz],i) => (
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
    {/* Gate — two pillars + lintel */}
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

const Building = ({ type, position }) => (
  <group position={position}>
    {type === 'castle' ? <Castle /> : <Hut />}
  </group>
);

// ─── Island patch ─────────────────────────────────────────────────────────────

const LandPatch = ({ position, rx, height = 18, color = 0x4a7c59, sides = 7, buildings = [] }) => {
  const beachR  = rx * (1 + PATCH.beachRim);
  const landTop = rx * PATCH.landTopMult;
  return (
    <group position={[position[0], 0, position[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[beachR, sides]} />
        <meshPhongMaterial color={PATCH.beachColor} flatShading />
      </mesh>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[landTop, rx, height, sides, 1]} />
        <meshPhongMaterial color={color} flatShading />
      </mesh>
      {buildings.map((b, i) => (
        <Building key={i} type={b.type} position={[b.x, height + 2, b.z]} />
      ))}
    </group>
  );
};

// ─── Far decorative islands ───────────────────────────────────────────────────

const Island = ({ position, color, size = 1 }) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <cylinderGeometry args={[size * 90, size * 110, size * 25, 6]} />
      <meshPhongMaterial color={color} flatShading />
    </mesh>
    <mesh position={[0, size * 12, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[size * 95, size * 110, size * 8, 6]} />
      <meshPhongMaterial color={0xd4a853} flatShading />
    </mesh>
  </group>
);

// ─── Mountain clouds ──────────────────────────────────────────────────────────

const MOUNTAIN_CLOUD_DEFS = [
  { a: 0.0,  r: 220, y: 310 }, { a: 0.9,  r: 240, y: 340 },
  { a: 1.8,  r: 210, y: 290 }, { a: 2.7,  r: 230, y: 320 },
  { a: 3.6,  r: 215, y: 355 }, { a: 4.5,  r: 245, y: 300 },
  { a: 5.4,  r: 225, y: 335 }, { a: 0.45, r: 200, y: 420 },
  { a: 1.35, r: 190, y: 440 }, { a: 2.25, r: 205, y: 410 },
  { a: 3.15, r: 195, y: 450 }, { a: 4.05, r: 185, y: 430 },
];
const MOUNTAIN_WISP_BLOCKS = [
  { ox:   0, oy:  0, oz:   0, w:  90, h: 28, d: 50 },
  { ox:  40, oy:  6, oz:  18, w:  70, h: 22, d: 38 },
  { ox: -35, oy:  4, oz: -15, w:  60, h: 20, d: 42 },
  { ox:  20, oy: -4, oz: -22, w:  55, h: 18, d: 35 },
  { ox: -20, oy:  8, oz:  20, w:  50, h: 16, d: 32 },
];

const MountainClouds = () => {
  const ringRef = useRef();
  useFrame((_, delta) => { if (ringRef.current) ringRef.current.rotation.y += 0.012 * delta; });
  const base = CENTRAL_ISLAND.worldY;
  return (
    <group ref={ringRef}>
      {MOUNTAIN_CLOUD_DEFS.map((c, ci) => (
        <group key={ci} position={[Math.cos(c.a) * c.r, base + c.y, Math.sin(c.a) * c.r]}>
          {MOUNTAIN_WISP_BLOCKS.map((b, bi) => (
            <mesh key={bi} position={[b.ox, b.oy, b.oz]}>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshPhongMaterial color={0xffffff} transparent opacity={0.55} depthWrite={false} flatShading />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

// ─── Tree cluster generation ──────────────────────────────────────────────────

const TREE_TYPES = ['pine', 'pine', 'round', 'palm']; // pine weighted 2x

function treeClusters(patchCenters) {
  const trees = [];
  patchCenters.forEach(([px, pz, pr, surfaceY = 10]) => {
    const count = Math.floor(TREE.clusterMin + Math.random() * TREE.clusterMax);
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2 + Math.random() * TREE.angleJitter;
      const r = pr * (TREE.placementInnerFrac + Math.random() * TREE.placementOuterFrac);
      trees.push({
        position: [px + Math.cos(a) * r, surfaceY, pz + Math.sin(a) * r],
        scale: TREE.scaleMin + Math.random() * TREE.scaleRange,
        treeType: TREE_TYPES[Math.floor(Math.random() * TREE_TYPES.length)],
      });
    }
  });
  return trees;
}

// ─── Central island geometry ──────────────────────────────────────────────────

function makeCentralIslandGeo() {
  const { bodyRadiusTop, bodyRadiusBot, bodyHeight, bodySides } = CENTRAL_ISLAND;
  const geo = new THREE.CylinderGeometry(bodyRadiusTop, bodyRadiusBot, bodyHeight, bodySides, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = pos.getX(i), bz = pos.getZ(i);
    const r  = Math.sqrt(bx * bx + bz * bz);
    const a  = Math.atan2(bz, bx);
    if (r > bodyRadiusTop * 0.4 && Math.abs(pos.getY(i)) < bodyHeight * 0.48) {
      const bay1 = Math.cos(a * 2 - 0.5) * 0.5 + 0.5;
      const bay2 = Math.cos(a * 3 + 1.2) * 0.5 + 0.5;
      const scale = 1 - bay1 * bay2 * 0.3;
      pos.setX(i, bx * scale);
      pos.setZ(i, bz * scale);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// ─── DiscWorld ────────────────────────────────────────────────────────────────

const DiscWorld = ({ patches = [] }) => {
  const centralGeo = useMemo(() => makeCentralIslandGeo(), []);

  const patchCenters = patches.map(p => [p.pos[0], p.pos[2], Math.max(p.rx, p.rz), p.h]);
  const centralTreeCenters = [
    [0, 0, 200, CENTRAL_ISLAND.worldY + CENTRAL_ISLAND.bodyHeight / 2 + 5],
    [160, 120, 110, CENTRAL_ISLAND.worldY + CENTRAL_ISLAND.bodyHeight / 2 + 5],
    [-140, 200, 90,  CENTRAL_ISLAND.worldY + CENTRAL_ISLAND.bodyHeight / 2 + 5],
    [100, -180, 100, CENTRAL_ISLAND.worldY + CENTRAL_ISLAND.bodyHeight / 2 + 5],
    [-200, -80,  80, CENTRAL_ISLAND.worldY + CENTRAL_ISLAND.bodyHeight / 2 + 5],
    [220,  -60,  70, CENTRAL_ISLAND.worldY + CENTRAL_ISLAND.bodyHeight / 2 + 5],
  ];
  const trees = useMemo(() => treeClusters([...centralTreeCenters, ...patchCenters]), [patches]);

  const R = DISC.radius;

  return (
    <group>
      {/* Disc rim wall — open-ended, fully below ocean */}
      <mesh position={[0, DISC.rimWallY, 0]} receiveShadow>
        <cylinderGeometry args={[R, R + DISC.rimWallExtra, DISC.rimWallHeight, 32, 1, true]} />
        <meshPhongMaterial color={DISC.rimWallColor} flatShading />
      </mesh>

      {/* Central island */}
      <group position={[0, CENTRAL_ISLAND.worldY, 0]}>
        <mesh geometry={centralGeo} receiveShadow castShadow>
          <meshPhongMaterial color={CENTRAL_ISLAND.bodyColor} flatShading />
        </mesh>
        <mesh position={[0, -CENTRAL_ISLAND.worldY, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[CENTRAL_ISLAND.beachRadiusBot, CENTRAL_ISLAND.bodySides]} />
          <meshPhongMaterial color={CENTRAL_ISLAND.beachColor} flatShading />
        </mesh>
        <group position={[0, MOUNTAIN.localY, 0]}>
          {MOUNTAIN.tiers.map((t, i) => (
            <mesh key={i} position={[0, t.stackY || 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[t.radiusTop, t.radiusBot, t.height, t.sides]} />
              <meshPhongMaterial color={t.color} flatShading />
            </mesh>
          ))}
        </group>
      </group>

      <MountainClouds />

      {/* Archipelago patches */}
      {patches.map((p, i) => (
        <LandPatch
          key={i}
          position={p.pos}
          rx={p.rx} rz={p.rz} height={p.h}
          color={p.color} sides={p.sides}
        />
      ))}

      {/* Trees */}
      {trees.map((t, i) => (
        <AnyTree key={i} position={t.position} scale={t.scale} treeType={t.treeType} />
      ))}

      {/* Far decorative islands */}
      <Island position={[R + 320,  -4,   360]} color={0xd4a853} size={1.8} />
      <Island position={[-R - 380, -4,  -240]} color={0x3d2b1f} size={1.5} />
      <Island position={[240,  -4, R + 300]}   color={0x4a7c59} size={1.7} />
      <Island position={[-300, -4, -R - 330]}  color={0x8b7355} size={1.4} />
      <Island position={[R + 280,  -4, -R - 200]} color={0xc8a96e} size={1.2} />
      <Island position={[-R - 260, -4,  R + 220]} color={0x556b2f} size={1.3} />

      {/* Rocks on central island */}
      {MOUNTAIN.rockAngles.map((a, i) => (
        <mesh key={i}
          position={[
            Math.cos(a) * MOUNTAIN.rockRadius,
            MOUNTAIN.rockY,
            Math.sin(a) * MOUNTAIN.rockRadius,
          ]}
          castShadow
        >
          <dodecahedronGeometry args={[MOUNTAIN.rockBaseSize + i * MOUNTAIN.rockSizeStep, 0]} />
          <meshPhongMaterial color={MOUNTAIN.rockColor} flatShading />
        </mesh>
      ))}
    </group>
  );
};

export default DiscWorld;

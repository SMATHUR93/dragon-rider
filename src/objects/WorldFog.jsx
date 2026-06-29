import * as THREE from 'three';
import { FOG_RINGS, FOG_COLOR, WORLD } from '../constants/gameConfig';

const WorldFog = () => (
  <>
    {FOG_RINGS.map(({ r, h, o }, i) => (
      <mesh key={i} position={[0, WORLD.planeDefaultHeight, 0]}>
        <cylinderGeometry args={[r, r, h, 64, 1, true]} />
        <meshBasicMaterial
          color={FOG_COLOR}
          transparent
          opacity={o}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    ))}
  </>
);

export default WorldFog;

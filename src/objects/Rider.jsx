import { useRef, useMemo, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';

const Rider = forwardRef((_, ref) => {
  const hairsTopRef = useRef();
  const angleRef = useRef(0);

  const hairGeos = useMemo(() =>
    Array.from({ length: 12 }, () => {
      const g = new THREE.BoxGeometry(3, 3, 3);
      g.translate(0, 1.5, 0);
      return g;
    }), []);

  useImperativeHandle(ref, () => ({
    updateHairs(speed, delta) {
      const kids = hairsTopRef.current?.children;
      if (!kids) return;
      for (let i = 0; i < kids.length; i++)
        kids[i].scale.y = 0.75 + Math.cos(angleRef.current + i / 3) * 0.25;
      angleRef.current += speed * delta * 1000 * 40;
    },
  }));

  return (
    <group>
      {/* Lower body / legs */}
      <mesh position={[0, -12, 0]} castShadow>
        <boxGeometry args={[18, 22, 16]} />
        <meshPhongMaterial color={0x3a2a6e} flatShading />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 4, 0]} castShadow>
        <boxGeometry args={[15, 20, 15]} />
        <meshPhongMaterial color={0x5a3a9e} flatShading />
      </mesh>

      {/* Cape — flowing behind */}
      <mesh position={[-9, 2, 0]} castShadow>
        <boxGeometry args={[4, 18, 14]} />
        <meshPhongMaterial color={0xcc4400} flatShading />
      </mesh>

      {/* Head */}
      <mesh position={[0, 18, 0]} castShadow>
        <boxGeometry args={[12, 12, 12]} />
        <meshPhongMaterial color={0xF5986E} flatShading />
      </mesh>

      {/* Hair base plate */}
      <mesh position={[0, 25, 0]}>
        <boxGeometry args={[11, 1, 11]} />
        <meshLambertMaterial color={0xffffff} />
      </mesh>

      {/* Side locks */}
      <mesh position={[-5, 18, 6]} castShadow>
        <boxGeometry args={[2, 14, 2]} />
        <meshLambertMaterial color={0xffffff} />
      </mesh>
      <mesh position={[-5, 18, -6]} castShadow>
        <boxGeometry args={[2, 14, 2]} />
        <meshLambertMaterial color={0xffffff} />
      </mesh>

      {/* Flowing top hair — bouncing strands */}
      <group position={[-4, 25, -4]} ref={hairsTopRef}>
        {hairGeos.map((geo, i) => (
          <mesh
            key={i}
            position={[
              -3 + Math.floor(i / 3) * 3,
              0,
              -3 + (i % 3) * 3,
            ]}
            castShadow
          >
            <primitive object={geo} attach="geometry" />
            <meshLambertMaterial color={0xffffff} />
          </mesh>
        ))}
      </group>
    </group>
  );
});

export default Rider;

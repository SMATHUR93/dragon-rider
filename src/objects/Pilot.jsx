import { useRef, useMemo, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';
import Colors from '../constants/colors';

const Pilot = forwardRef((_, ref) => {
  const hairsTopRef = useRef();
  const angleRef = useRef(0);

  const hairGeos = useMemo(() =>
    Array.from({ length: 12 }, () => {
      const g = new THREE.BoxGeometry(4, 4, 4);
      g.translate(0, 2, 0);
      return g;
    }), []);

  const sideGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(12, 4, 2);
    g.translate(-6, 0, 0);
    return g;
  }, []);

  useImperativeHandle(ref, () => ({
    updateHairs(speed, delta) {
      const kids = hairsTopRef.current?.children;
      if (!kids) return;
      for (let i = 0; i < kids.length; i++)
        kids[i].scale.y = 0.75 + Math.cos(angleRef.current + i / 3) * 0.25;
      angleRef.current += speed * delta * 1000 * 40;
    },
  }));

  const hairMat = <meshLambertMaterial color={Colors.brown} />;
  const faceMat = <meshLambertMaterial color={Colors.pink} />;

  return (
    <group>
      <mesh position={[2, -12, 0]} castShadow>
        <boxGeometry args={[15, 15, 15]} />
        <meshPhongMaterial color={Colors.brown} flatShading />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[10, 10, 10]} />
        <meshLambertMaterial color={Colors.pink} />
      </mesh>
      <mesh position={[0, 0, -6]}><boxGeometry args={[2, 3, 2]} />{faceMat}</mesh>
      <mesh position={[0, 0,  6]}><boxGeometry args={[2, 3, 2]} />{faceMat}</mesh>
      <mesh position={[6, 0,  3]}><boxGeometry args={[5, 5, 5]} />{hairMat}</mesh>
      <mesh position={[6, 0, -3]}><boxGeometry args={[5, 5, 5]} />{hairMat}</mesh>
      <mesh><boxGeometry args={[11, 1, 11]} />{hairMat}</mesh>
      <group position={[-5, 5, 0]}>
        <group ref={hairsTopRef}>
          {hairGeos.map((geo, i) => (
            <mesh key={i} position={[-4 + Math.floor(i / 3) * 4, 0, -4 + (i % 3) * 4]} castShadow>
              <primitive object={geo} attach="geometry" />
              <meshLambertMaterial color={Colors.brown} />
            </mesh>
          ))}
        </group>
        <mesh position={[8, -2,  6]} castShadow>
          <primitive object={sideGeo} attach="geometry" />
          <meshLambertMaterial color={Colors.brown} />
        </mesh>
        <mesh position={[8, -2, -6]} castShadow>
          <primitive object={sideGeo} attach="geometry" />
          <meshLambertMaterial color={Colors.brown} />
        </mesh>
        <mesh position={[-1, -4, 0]} castShadow>
          <boxGeometry args={[2, 8, 10]} />
          <meshLambertMaterial color={Colors.brown} />
        </mesh>
      </group>
    </group>
  );
});

export default Pilot;

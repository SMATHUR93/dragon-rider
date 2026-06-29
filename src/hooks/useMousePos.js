import { useRef, useEffect } from 'react';

export function useMousePos() {
  const pos = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => {
      pos.current.x = -1 + (e.clientX / window.innerWidth)  * 2;
      pos.current.y =  1 - (e.clientY / window.innerHeight) * 2;
    };
    const onTouch = (e) => {
      e.preventDefault();
      pos.current.x = -1 + (e.touches[0].pageX / window.innerWidth)  * 2;
      pos.current.y =  1 - (e.touches[0].pageY / window.innerHeight) * 2;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onTouch, { passive: false });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onTouch);
    };
  }, []);
  return pos;
}

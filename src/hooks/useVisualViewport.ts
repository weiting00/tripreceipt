import { useEffect } from 'react';

/**
 * 把 visualViewport 的可視高度/寬度/偏移寫成 CSS 變數。
 * iOS 鍵盤彈起時，fixed 元素可被限制在鍵盤上方，而不是被蓋住。
 */
export function useVisualViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      const root = document.documentElement.style;
      root.setProperty('--vvh', `${vv.height}px`);
      root.setProperty('--vvw', `${vv.width}px`);
      root.setProperty('--vvo', `${vv.offsetTop}px`);
    };

    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
}

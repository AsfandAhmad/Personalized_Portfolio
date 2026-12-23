import dynamic from 'next/dynamic';
import { Component, useEffect, useState } from 'react';
import { useRichMotion } from '@/components/ui';
import { useSite } from '@/components/layout/SiteContext';

const SceneCanvas = dynamic(() => import('./SceneCanvas'), { ssr: false });

class Guard extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch() { this.props.onFail(); }

  render() { return this.state.failed ? null : this.props.children; }
}

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}

/**
 * Lazy 3D scene. `children` is the still image: shown on phones, with reduced
 * motion, without WebGL, when 3D is off in admin, and until the scene is ready.
 */
export default function Scene3D({ variant, className = '', children = null }) {
  const rich = useRichMotion();
  const { theme, settings } = useSite();
  const [start, setStart] = useState(false);
  const [ready, setReady] = useState(false);
  const wanted = rich && settings.motion.scene3d;

  useEffect(() => {
    if (!wanted || !hasWebGL()) { setStart(false); setReady(false); return undefined; }
    // Wait until the page itself has settled before loading three.js.
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setStart(true), { timeout: 1500 });
    return () => cancel(id);
  }, [wanted]);

  const fail = () => { setStart(false); setReady(false); };
  return (
    <div className={className} aria-hidden="true" data-scene={ready ? 'live' : 'still'}>
      <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-0' : 'opacity-100'}`}>{children}</div>
      {start && (
        <Guard onFail={fail}>
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <SceneCanvas variant={variant} colors={theme} onReady={() => setReady(true)} />
          </div>
        </Guard>
      )}
    </div>
  );
}

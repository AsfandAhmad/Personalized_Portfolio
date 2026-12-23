import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const LAYERS = [3, 5, 4, 2];
const smooth = (obj, key, to, dt, speed = 3) => { obj[key] = THREE.MathUtils.damp(obj[key], to, speed, dt); };

/** Slow spin, leaning toward the cursor and turning further as the page scrolls. */
function Rig({ children, spin = 0.16, sway = 0 }) {
  const ref = useRef();
  const pointer = useRef({ x: 0, y: 0 });
  const turn = useRef(0);
  useEffect(() => {
    const move = (e) => { pointer.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 }; };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    turn.current += dt * spin;
    const scroll = window.scrollY / window.innerHeight;
    const base = sway ? Math.sin(state.clock.elapsedTime * 0.4) * sway : turn.current;
    smooth(ref.current.rotation, 'y', base + pointer.current.x * 0.7 + scroll * 1.2, dt);
    smooth(ref.current.rotation, 'x', pointer.current.y * 0.4 + scroll * 0.25, dt);
  });
  return <group ref={ref}>{children}</group>;
}

function Network({ colors }) {
  const { nodes, edges, positions } = useMemo(() => {
    const layers = LAYERS.map((count, l) =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + l * 0.7;
        return new THREE.Vector3((l - 1.5) * 1.65, Math.cos(a) * 1.6, Math.sin(a) * 1.6);
      }));
    const pairs = layers.slice(0, -1).flatMap((layer, l) => layer.flatMap((a) => layers[l + 1].map((b) => [a, b])));
    return { nodes: layers.flat(), edges: pairs, positions: new Float32Array(pairs.flatMap(([a, b]) => [...a.toArray(), ...b.toArray()])) };
  }, []);
  const pulses = useRef([]);
  useFrame(({ clock }) => {
    pulses.current.forEach((mesh, i) => {
      if (!mesh) return;
      const t = clock.elapsedTime * 0.45 + i * 0.37;
      const [a, b] = edges[(i * 5 + Math.floor(t) * 7) % edges.length];
      mesh.position.lerpVectors(a, b, t % 1);
    });
  });
  return (
    <Rig>
      <lineSegments>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
        <lineBasicMaterial color="#fff3e4" transparent opacity={0.55} />
      </lineSegments>
      {nodes.map((p, i) => (
        <group key={i} position={p}>
          <mesh><sphereGeometry args={[0.2, 24, 24]} /><meshStandardMaterial color="#fffaf5" roughness={0.35} /></mesh>
          <mesh><sphereGeometry args={[0.255, 24, 24]} /><meshBasicMaterial color={colors.primary} side={THREE.BackSide} /></mesh>
        </group>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} ref={(m) => { pulses.current[i] = m; }}>
          <sphereGeometry args={[0.07, 12, 12]} /><meshBasicMaterial color={colors.spark} />
        </mesh>
      ))}
    </Rig>
  );
}

function Servers({ colors }) {
  const racks = useRef([]);
  const lights = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    racks.current.forEach((g, i) => { if (g) g.position.y = (i - 1.5) * 1.05 + Math.sin(t * 1.1 + i * 0.8) * 0.09; });
    lights.current.forEach((m, i) => { if (m) m.color.set(Math.sin(t * 3 + i * 1.9) > 0.2 ? colors.primary : colors.spark); });
  });
  return (
    <group rotation={[0.5, 0, 0]}>
      <Rig sway={0.35}>
        <group rotation={[0, Math.PI / 4, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <group key={i} ref={(g) => { racks.current[i] = g; }}>
              <mesh>
                <boxGeometry args={[2.1, 0.5, 2.1]} />
                {['#fffaf5', '#c2410c', '#ffedd5', '#c2410c', '#fffaf5', '#c2410c'].map((c, f) => (
                  <meshStandardMaterial key={f} attach={`material-${f}`} color={c} roughness={0.6} />
                ))}
              </mesh>
              {[0, 1, 2, 3].map((d) => (
                <mesh key={d} position={[-0.7 + d * 0.32, 0, 1.06]}>
                  <sphereGeometry args={[0.07, 12, 12]} />
                  <meshBasicMaterial ref={(m) => { lights.current[i * 4 + d] = m; }} color={colors.primary} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      </Rig>
    </group>
  );
}

const SHAPES = [[-2.6, 1.3, 0, 0.5], [2.5, 1.5, -1, 0.42], [-2.1, -1.5, -0.6, 0.36], [2.8, -1.1, 0.3, 0.55], [0.2, 2, -1.6, 0.3], [0.4, -2.1, -1, 0.34]];

/** Glossy floating solids used behind page headings. */
function Shapes({ colors }) {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.set(t * 0.25 + i, t * 0.32 + i, 0);
      m.position.y = SHAPES[i][1] + Math.sin(t * 0.7 + i * 1.4) * 0.25 + (window.scrollY / window.innerHeight) * (1 + (i % 3) * 0.7);
    });
  });
  const palette = [colors.primary, colors.accent, colors.spark];
  return SHAPES.map(([x, y, z, r], i) => (
    <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={[x, y, z]}>
      {i % 3 === 0 && <icosahedronGeometry args={[r, 0]} />}
      {i % 3 === 1 && <torusGeometry args={[r, r * 0.36, 20, 48]} />}
      {i % 3 === 2 && <octahedronGeometry args={[r, 0]} />}
      <meshStandardMaterial color={palette[i % 3]} roughness={0.25} metalness={0.1} flatShading={i % 3 !== 1} />
    </mesh>
  ));
}

const VARIANTS = { network: [Network, 7.2], servers: [Servers, 8.2], shapes: [Shapes, 6.5] };

export default function SceneCanvas({ variant, colors, onReady }) {
  const box = useRef(null);
  const [visible, setVisible] = useState(true);
  const [Scene, distance] = VARIANTS[variant];
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="absolute inset-0">
      <Canvas flat dpr={[1, 1.75]} frameloop={visible ? 'always' : 'never'} camera={{ position: [0, 0, distance], fov: 45 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }} onCreated={onReady} style={{ pointerEvents: 'none' }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[3, 6, 5]} intensity={2.2} />
        <pointLight position={[-5, -3, 4]} intensity={18} color={colors.spark} />
        <Scene colors={colors} />
      </Canvas>
    </div>
  );
}

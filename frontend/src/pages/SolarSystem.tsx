import { Suspense, useRef, useMemo, useState, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars, Html } from "@react-three/drei";
import * as THREE from "three";
import { AstroTime, Body, HelioVector } from "astronomy-engine";

// ---------------------------------------------------------------------------
// Real heliocentric positions via astronomy-engine
// Returns {x, y, z} in AU, with Y/Z swapped so orbits lie in XZ plane
// ---------------------------------------------------------------------------
type Vec3 = { x: number; y: number; z: number };

// Map our display names to astronomy-engine Body enum values
const PLANET_BODY: Record<string, Body> = {
  Mercury: Body.Mercury,
  Venus:   Body.Venus,
  Earth:   Body.Earth,
  Mars:    Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn:  Body.Saturn,
  Uranus:  Body.Uranus,
  Neptune: Body.Neptune,
};

function getHelioPos(planet: string): Vec3 {
  try {
    const body = PLANET_BODY[planet];
    if (body === undefined) return { x: 0, y: 0, z: 0 };
    const t = new AstroTime(new Date());
    const v = HelioVector(body, t);
    return { x: v.x, y: v.z, z: -v.y };
  } catch {
    return { x: 0, y: 0, z: 0 };
  }
}

// ---------------------------------------------------------------------------
// Planet visual config
// ---------------------------------------------------------------------------
const PLANET_CONFIG: {
  name: string;
  radius: number;
  color: string;
  emissive?: string;
  ringColor?: string;
}[] = [
  { name: "Mercury", radius: 0.08, color: "#a0a0a0" },
  { name: "Venus",   radius: 0.15, color: "#e8c47a" },
  { name: "Earth",   radius: 0.16, color: "#4fa3e0", emissive: "#0a2040" },
  { name: "Mars",    radius: 0.10, color: "#c1440e" },
  { name: "Jupiter", radius: 0.45, color: "#c88b3a" },
  { name: "Saturn",  radius: 0.38, color: "#e4d191", ringColor: "#c8b560" },
  { name: "Uranus",  radius: 0.22, color: "#7de8e8" },
  { name: "Neptune", radius: 0.21, color: "#4b70dd" },
];

// ---------------------------------------------------------------------------
// Orbit ring — uses primitive to avoid JSX intrinsic element conflicts
// ---------------------------------------------------------------------------
function OrbitRing({ radius }: { radius: number }) {
  const line = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = 128;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: "#ffffff", opacity: 0.08, transparent: true });
    return new THREE.Line(geo, mat);
  }, [radius]);

  return <primitive object={line} />;
}

// ---------------------------------------------------------------------------
// Saturn ring
// ---------------------------------------------------------------------------
function SaturnRings({ position }: { position: THREE.Vector3 }) {
  const geo = useMemo(() => new THREE.RingGeometry(0.52, 0.85, 64), []);
  return (
    <mesh geometry={geo} position={position} rotation={[Math.PI / 3, 0, 0]}>
      <meshBasicMaterial color="#c8b560" side={THREE.DoubleSide} transparent opacity={0.55} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Single planet mesh with slow self-rotation
// ---------------------------------------------------------------------------
function Planet({
  config,
  position,
}: {
  config: (typeof PLANET_CONFIG)[number];
  position: THREE.Vector3;
}) {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.3;
  });

  return (
    <group position={position}>
      <mesh ref={ref}>
        <sphereGeometry args={[config.radius, 32, 32]} />
        <meshStandardMaterial
          color={config.color}
          emissive={config.emissive ?? "#000000"}
          emissiveIntensity={0.1}
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>
      <Html distanceFactor={12} center>
        <div className="pointer-events-none select-none text-center">
          <div className="rounded px-1 text-[10px] font-mono text-white/70 bg-black/40">
            {config.name}
          </div>
        </div>
      </Html>
      {config.name === "Saturn" && (
        <SaturnRings position={new THREE.Vector3(0, 0, 0)} />
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Sun at origin
// ---------------------------------------------------------------------------
function Sun() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.1;
  });

  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color="#FDB813" emissive="#FF8C00" emissiveIntensity={1.2} />
      </mesh>
      <pointLight color="#FFF5E0" intensity={4} distance={80} decay={1.5} />
      <Html distanceFactor={14} center>
        <div className="pointer-events-none rounded px-1 text-[10px] font-mono text-yellow-200/80 bg-black/40">
          Sun
        </div>
      </Html>
    </group>
  );
}

// ---------------------------------------------------------------------------
// The full scene — accepts a `refreshKey` to recompute positions on demand
// ---------------------------------------------------------------------------
function SolarSystemScene({ refreshKey }: { refreshKey: number }) {
  const planetPositions = useMemo(() => {
    return PLANET_CONFIG.map((cfg) => {
      const pos = getHelioPos(cfg.name);
      return { config: cfg, pos: new THREE.Vector3(pos.x, pos.y, pos.z) };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const orbitRadii = planetPositions.map(({ pos }) =>
    Math.sqrt(pos.x * pos.x + pos.z * pos.z)
  );

  return (
    <>
      <ambientLight intensity={0.15} />
      <Stars radius={120} depth={60} count={4000} factor={3} fade speed={0.5} />
      <Sun />
      {orbitRadii.map((r, i) => (
        <OrbitRing key={i} radius={r} />
      ))}
      {planetPositions.map(({ config, pos }) => (
        <Planet key={config.name} config={config} position={pos} />
      ))}
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={1}
        maxDistance={60}
        zoomSpeed={0.8}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
export default function SolarSystem() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [computedAt, setComputedAt] = useState<Date>(() => new Date());

  const recalculate = useCallback(() => {
    setRefreshKey((k) => k + 1);
    setComputedAt(new Date());
  }, []);

  const computedAtStr = computedAt.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / SOLAR SYSTEM · BETA</div>
          <h1 className="mt-1 text-2xl font-semibold">3D Solar System</h1>
          <p className="mt-2 text-sm text-white/60">
            Real planet positions. Drag to rotate · Scroll to zoom · Right-click to pan.
            Sizes exaggerated — distances to scale.
          </p>
        </div>
        <button
          onClick={recalculate}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
        >
          Recalculate
        </button>
      </header>

      <div
        className="rounded-2xl border border-white/10 bg-black/40 overflow-hidden"
        style={{ height: "calc(100vh - 240px)", minHeight: 400 }}
      >
        <Canvas
          camera={{ position: [0, 12, 22], fov: 55 }}
          gl={{ antialias: true }}
          dpr={[1, 1.5]}
        >
          <Suspense fallback={null}>
            <SolarSystemScene refreshKey={refreshKey} />
          </Suspense>
        </Canvas>
      </div>

      <div className="flex flex-wrap gap-2">
        {PLANET_CONFIG.map((p) => (
          <div key={p.name} className="flex items-center gap-1.5 text-xs text-white/50">
            <div className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </div>
        ))}
      </div>

      <div className="text-xs font-mono text-white/30">
        astronomy-engine · Positions computed at {computedAtStr}
      </div>
    </div>
  );
}

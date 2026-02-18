import { useEffect, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  color: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const FLAME_COLORS = [
  "#ff4500", "#ff6a00", "#ff8c00", "#ffb300", "#ffdd00", "#fff",
];

const SMOKE_COLORS = [
  "rgba(180,180,180,0.6)",
  "rgba(140,140,140,0.5)",
  "rgba(200,200,200,0.4)",
];

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------
function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function ControlStation() {
  const [phase, setPhase] = useState<"idle" | "countdown" | "launch" | "flying" | "done">("idle");
  const [countdown, setCountdown] = useState(5);
  const [rocketY, setRocketY] = useState(0);        // px from bottom (CSS bottom)
  const [rocketX, setRocketX] = useState(50);       // % from left
  const [particles, setParticles] = useState<Particle[]>([]);
  const [btnShake, setBtnShake] = useState(false);
  const [cameraShake, setCameraShake] = useState(false);

  const rocketRef = useRef({ y: 0, x: 50, vy: 0, frame: 0 });
  const particleIdRef = useRef(0);
  const animRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Launch sequence ──────────────────────────────────────────────────────
  function handleLaunch() {
    if (phase !== "idle") return;
    setBtnShake(true);
    setTimeout(() => setBtnShake(false), 500);
    setPhase("countdown");
    setCountdown(5);
    setRocketY(0);
    setRocketX(50);
    rocketRef.current = { y: 0, x: 50, vy: 0, frame: 0 };
  }

  // Countdown ticker
  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      setPhase("launch");
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, countdown]);

  // Launch ignition → flying
  useEffect(() => {
    if (phase !== "launch") return;
    setCameraShake(true);
    setTimeout(() => {
      setCameraShake(false);
      setPhase("flying");
    }, 800);
  }, [phase]);

  // Animation loop while flying
  useEffect(() => {
    if (phase !== "flying") return;

    const containerH = containerRef.current?.clientHeight ?? 600;

    function tick() {
      const r = rocketRef.current;
      r.frame += 1;

      // Acceleration curve — starts slow, builds up
      const accel = r.frame < 30 ? 0.3 : r.frame < 80 ? 1.2 : 2.8;
      r.vy += accel;
      r.y += r.vy;

      // Slight drift right as it arcs off screen
      if (r.frame > 40) r.x += 0.08;

      setRocketY(r.y);
      setRocketX(r.x);

      // Spawn exhaust particles
      const newParticles: Particle[] = [];
      const count = r.frame < 30 ? 4 : 8;
      for (let i = 0; i < count; i++) {
        const isFlame = Math.random() > 0.35;
        newParticles.push({
          id: particleIdRef.current++,
          x: r.x,
          y: r.y,
          vx: rand(-1.5, 1.5),
          vy: rand(-3, -0.5) * (isFlame ? 1 : 0.5),
          size: isFlame ? rand(6, 18) : rand(12, 30),
          opacity: isFlame ? rand(0.7, 1) : rand(0.3, 0.6),
          color: isFlame
            ? FLAME_COLORS[Math.floor(Math.random() * FLAME_COLORS.length)]
            : SMOKE_COLORS[Math.floor(Math.random() * SMOKE_COLORS.length)],
        });
      }

      // Age existing particles
      setParticles((prev) => {
        const aged = prev
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            vy: p.vy + 0.08,  // gravity pulls smoke down
            opacity: p.opacity - 0.018,
            size: p.size * 1.015,
          }))
          .filter((p) => p.opacity > 0);
        return [...aged, ...newParticles].slice(-200);
      });

      // Done when rocket is off screen
      if (r.y > containerH + 100) {
        setPhase("done");
        setParticles([]);
        return;
      }

      animRef.current = requestAnimationFrame(tick);
    }

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [phase]);

  // Reset after done
  useEffect(() => {
    if (phase !== "done") return;
    const t = setTimeout(() => {
      setPhase("idle");
      setRocketY(0);
      setRocketX(50);
      rocketRef.current = { y: 0, x: 50, vy: 0, frame: 0 };
    }, 2000);
    return () => clearTimeout(t);
  }, [phase]);

  // ── Derived state ────────────────────────────────────────────────────────
  const isFlying = phase === "flying" || phase === "launch";
  const showRocket = phase !== "idle" && phase !== "done";

  // Rocket CSS position: starts at bottom-center, rises up
  const rocketBottom = isFlying ? rocketY : 80; // px from bottom
  const rocketLeft = `${rocketX}%`;

  return (
    <div className="space-y-5">
      <header>
        <div className="text-xs font-mono text-white/60">SKYFORGE / CONTROL STATION</div>
        <h1 className="mt-1 text-2xl font-semibold">Control Station</h1>
        <p className="mt-2 text-sm text-white/60">
          Initiate launch sequence. Stand clear of the blast zone.
        </p>
      </header>

      {/* Launch arena */}
      <div
        ref={containerRef}
        className={[
          "relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#04080f] via-[#060d1a] to-[#0a0a0a]",
          cameraShake ? "animate-[shake_0.08s_linear_6]" : "",
        ].join(" ")}
        style={{
          height: "calc(100vh - 260px)",
          minHeight: 420,
        }}
      >
        {/* Stars background */}
        <StarField />

        {/* Ground */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#0d1f0d] to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#1a3a1a]" />

        {/* Launch pad */}
        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-3 rounded-sm"
          style={{ background: "linear-gradient(90deg, #2a2a2a, #555, #2a2a2a)" }}
        />
        <div
          className="absolute bottom-5 left-1/2 -translate-x-1/2 w-2 h-8"
          style={{ background: "#444" }}
        />

        {/* Particles (flames + smoke) */}
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: `${p.x}%`,
              bottom: p.y,
              width: p.size,
              height: p.size,
              background: p.color,
              opacity: p.opacity,
              transform: "translate(-50%, 50%)",
              filter: p.color.startsWith("rgba") ? "blur(4px)" : "blur(1px)",
            }}
          />
        ))}

        {/* Rocket — shuttle image, shown on pad (idle/countdown) and during flight */}
        {(phase === "idle" || phase === "countdown" || showRocket) && (
          <img
            src="/shuttle.png"
            alt="Space Shuttle"
            className="absolute pointer-events-none select-none"
            style={{
              left: phase === "idle" || phase === "countdown" ? "50%" : rocketLeft,
              bottom: phase === "idle" || phase === "countdown" ? 20 : rocketBottom,
              width: 90,
              height: "auto",
              transform: `translateX(-50%) rotate(${isFlying ? (rocketX - 50) * 0.4 : 0}deg)`,
              filter: isFlying ? "drop-shadow(0 0 14px rgba(255,140,0,0.95))" : "none",
            }}
          />
        )}

        {/* Countdown overlay */}
        {phase === "countdown" && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              key={countdown}
              className="text-[120px] font-black font-mono text-red-400/90 select-none"
              style={{
                textShadow: "0 0 40px rgba(255,50,50,0.8)",
                animation: "countpop 0.9s ease-out forwards",
              }}
            >
              {countdown === 0 ? "GO!" : countdown}
            </div>
          </div>
        )}

        {/* Launch flash */}
        {phase === "launch" && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "radial-gradient(circle at 50% 80%, rgba(255,180,0,0.35) 0%, transparent 60%)",
              animation: "fadeout 0.8s ease-out forwards",
            }}
          />
        )}


        {/* Altitude readout while flying */}
        {isFlying && (
          <div className="absolute top-4 right-4 text-right font-mono text-xs text-green-400/80">
            <div className="text-[10px] text-white/30 tracking-widest">ALTITUDE</div>
            <div className="text-base">{Math.round(rocketY * 1.2).toLocaleString()} m</div>
            <div className="text-[10px] text-white/30 tracking-widest mt-2">VELOCITY</div>
            <div className="text-base">{Math.round(rocketRef.current.vy * 28)} m/s</div>
          </div>
        )}
      </div>

      {/* Big red button */}
      <div className="flex flex-col items-center gap-3 py-4">
        {phase === "idle" && (
          <p className="text-xs font-mono text-white/40 tracking-widest animate-pulse">
            AWAITING LAUNCH AUTHORIZATION
          </p>
        )}
        {phase === "countdown" && (
          <p className="text-xs font-mono text-red-400/80 tracking-widest">
            LAUNCH SEQUENCE INITIATED — STAND CLEAR
          </p>
        )}
        {(phase === "flying" || phase === "launch") && (
          <p className="text-xs font-mono text-green-400/80 tracking-widest">
            LIFTOFF CONFIRMED — ALL SYSTEMS NOMINAL
          </p>
        )}
        {phase === "done" && (
          <p className="text-xs font-mono text-white/40 tracking-widest">
            RESETTING LAUNCH SYSTEMS...
          </p>
        )}

        <button
          onClick={handleLaunch}
          disabled={phase !== "idle"}
          className={[
            "relative rounded-full font-black text-white text-xl tracking-widest transition-all duration-150 select-none",
            "w-40 h-40 border-8",
            phase === "idle"
              ? "border-red-700 bg-red-600 hover:bg-red-500 hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(220,38,38,0.6)]"
              : "border-red-900 bg-red-900/50 opacity-50 cursor-not-allowed",
            btnShake ? "animate-[btnshake_0.1s_linear_4]" : "",
          ].join(" ")}
          style={{
            boxShadow:
              phase === "idle"
                ? "0 0 60px rgba(220,38,38,0.5), 0 0 120px rgba(220,38,38,0.2), inset 0 4px 0 rgba(255,255,255,0.15), inset 0 -4px 0 rgba(0,0,0,0.3)"
                : undefined,
          }}
        >
          {/* Button inner highlight */}
          <div className="absolute inset-2 rounded-full bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
          <span className="relative">LAUNCH</span>
        </button>
      </div>

      {/* Keyframe styles */}
      <style>{`
        @keyframes countpop {
          0%   { transform: scale(1.8); opacity: 0; }
          20%  { transform: scale(1);   opacity: 1; }
          80%  { transform: scale(1);   opacity: 1; }
          100% { transform: scale(0.6); opacity: 0; }
        }
        @keyframes fadeout {
          0%   { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes shake {
          0%, 100% { transform: translate(0, 0); }
          25%       { transform: translate(-4px, 2px); }
          75%       { transform: translate(4px, -2px); }
        }
        @keyframes btnshake {
          0%, 100% { transform: scale(1) rotate(0deg); }
          25%       { transform: scale(1.05) rotate(-2deg); }
          75%       { transform: scale(1.05) rotate(2deg); }
        }
      `}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Star field — static decorative stars
// ---------------------------------------------------------------------------
function StarField() {
  // Generate stable star positions (seeded by index so they don't re-randomize)
  const stars = Array.from({ length: 80 }, (_, i) => ({
    id: i,
    x: ((i * 137.508) % 100),
    y: ((i * 97.3) % 85),
    size: i % 5 === 0 ? 2 : 1,
    opacity: 0.3 + (i % 7) * 0.1,
  }));

  return (
    <>
      {stars.map((s) => (
        <div
          key={s.id}
          className="absolute rounded-full bg-white pointer-events-none"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
          }}
        />
      ))}
    </>
  );
}

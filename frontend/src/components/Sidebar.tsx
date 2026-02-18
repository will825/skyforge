import type { NavKey } from "../App";

export default function Sidebar({
  active,
  onSelect,
}: {
  active: NavKey;
  onSelect: (key: NavKey) => void;
}) {
  const groups: { label: string; items: { key: NavKey; label: string; sub: string }[] }[] = [
    {
      label: "DAILY",
      items: [
        { key: "today", label: "Today", sub: "APOD photo brief" },
        { key: "sky", label: "Sky Above Me", sub: "Planets & constellations" },
        { key: "space-weather", label: "Space Weather", sub: "Kp index & aurora" },
      ],
    },
    {
      label: "TRACKING",
      items: [
        { key: "iss", label: "ISS Live", sub: "Telemetry + orbit track" },
        { key: "iss-passes", label: "ISS Passes", sub: "Flyover predictions" },
        { key: "satellites", label: "Satellites", sub: "Hubble, Tiangong & more" },
      ],
    },
    {
      label: "EVENTS",
      items: [
        { key: "meteors", label: "Meteor Showers", sub: "Annual shower calendar" },
        { key: "moon", label: "Moon", sub: "Phases & calendar" },
        { key: "asteroids", label: "Asteroids", sub: "NEO close approaches" },
      ],
    },
      {
      label: "EXPLORE",
      items: [
        { key: "light-pollution", label: "Light Pollution", sub: "Bortle scale & sky quality" },
        { key: "launches", label: "Launch Tracker", sub: "Upcoming rocket launches" },
        { key: "solar-system", label: "Solar System", sub: "Live 3D map · Beta" },
        { key: "control-station", label: "Control Station", sub: "Initiate launch sequence 🔴" },
      ],
    },
  ];

  return (
    <aside className="flex h-full w-full flex-col gap-4 p-4">
      <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/10 to-white/5 p-4">
        <div className="text-xs font-semibold tracking-[0.2em] text-white/70">SKYFORGE</div>
        <div className="mt-1 text-lg font-semibold">Space Intelligence</div>
      </div>

      <nav className="flex flex-col gap-4 overflow-y-auto">
        {groups.map((g) => (
          <div key={g.label}>
            <div className="mb-1 px-1 text-[10px] font-mono tracking-widest text-white/30">
              {g.label}
            </div>
            <div className="flex flex-col gap-1">
              {g.items.map((it) => {
                const isActive = active === it.key;
                return (
                  <button
                    key={it.key}
                    onClick={() => onSelect(it.key)}
                    className={[
                      "w-full rounded-xl border px-4 py-2.5 text-left transition",
                      isActive
                        ? "border-white/20 bg-white/10"
                        : "border-white/10 bg-white/5 hover:bg-white/10",
                    ].join(" ")}
                  >
                    <div className="text-sm font-semibold">{it.label}</div>
                    <div className="mt-0.5 text-xs text-white/50">{it.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

    </aside>
  );
}

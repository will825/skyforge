import { useState } from "react";
import Sidebar from "./Sidebar";
import type { NavKey } from "../App";

// Quick-access items always visible in the bottom bar
const MOBILE_QUICK: { key: NavKey; label: string; icon: string }[] = [
  { key: "today",        label: "Today",    icon: "🌌" },
  { key: "sky",          label: "Sky",      icon: "🔭" },
  { key: "iss",          label: "ISS",      icon: "🛰" },
  { key: "launches",     label: "Launches", icon: "🚀" },
  { key: "moon",         label: "Moon",     icon: "🌙" },
];

// All pages grouped for the drawer
const MOBILE_ALL_GROUPS: { label: string; items: { key: NavKey; label: string; icon: string }[] }[] = [
  {
    label: "DAILY",
    items: [
      { key: "today",         label: "Today",         icon: "🌌" },
      { key: "sky",           label: "Sky Above Me",  icon: "🔭" },
      { key: "space-weather", label: "Space Weather", icon: "☀️" },
    ],
  },
  {
    label: "TRACKING",
    items: [
      { key: "iss",           label: "ISS Live",     icon: "🛰" },
      { key: "iss-passes",    label: "ISS Passes",   icon: "📡" },
      { key: "satellites",    label: "Satellites",   icon: "🛸" },
    ],
  },
  {
    label: "EVENTS",
    items: [
      { key: "meteors",    label: "Meteor Showers", icon: "☄️" },
      { key: "moon",       label: "Moon",           icon: "🌙" },
      { key: "asteroids",  label: "Asteroids",      icon: "🪨" },
    ],
  },
  {
    label: "EXPLORE",
    items: [
      { key: "light-pollution",  label: "Light Pollution",  icon: "💡" },
      { key: "launches",         label: "Launch Tracker",   icon: "🚀" },
      { key: "solar-system",     label: "Solar System",     icon: "🪐" },
      { key: "control-station",  label: "Control Station",  icon: "🔴" },
    ],
  },
];

export default function Layout({
  active,
  onSelect,
  children,
}: {
  active: NavKey;
  onSelect: (key: NavKey) => void;
  children: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  function handleSelect(key: NavKey) {
    onSelect(key);
    setDrawerOpen(false);
  }

  return (
    <div className="h-full">
      <div className="mx-auto flex h-full max-w-[1400px] gap-4 p-4">
        {/* Desktop sidebar */}
        <div className="hidden w-[280px] shrink-0 md:block">
          <div className="h-full rounded-2xl border border-white/10 bg-white/5">
            <Sidebar active={active} onSelect={onSelect} />
          </div>
        </div>

        {/* Main content — add bottom padding on mobile so nav doesn't overlap */}
        <main className="flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-white/5 p-4 pb-24 md:p-6 md:pb-6">
          {children}
        </main>
      </div>

      {/* ── Mobile bottom nav ─────────────────────────────────── */}
      <div className="md:hidden">
        {/* Drawer backdrop */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* Drawer panel — slides up from bottom */}
        <div
          className={[
            "fixed bottom-[72px] left-3 right-3 z-40 rounded-2xl border border-white/10 bg-[#0b0f1a]/95 backdrop-blur transition-all duration-300",
            drawerOpen ? "translate-y-0 opacity-100" : "translate-y-4 pointer-events-none opacity-0",
          ].join(" ")}
        >
          <div className="p-4">
            <div className="mb-3 text-center text-xs font-mono tracking-widest text-white/40">ALL PAGES</div>
            <div className="space-y-4">
              {MOBILE_ALL_GROUPS.map((group) => (
                <div key={group.label}>
                  <div className="mb-1.5 px-1 text-[10px] font-mono tracking-widest text-white/30">
                    {group.label}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {group.items.map(({ key, label, icon }) => {
                      const isActive = active === key;
                      return (
                        <button
                          key={key}
                          onClick={() => handleSelect(key)}
                          className={[
                            "flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition",
                            isActive
                              ? "border-white/25 bg-white/15 text-white"
                              : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
                          ].join(" ")}
                        >
                          <span className="text-lg leading-none">{icon}</span>
                          <span className="text-[11px] font-semibold leading-tight">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Fixed bottom bar */}
        <div className="fixed bottom-3 left-3 right-3 z-50 rounded-2xl border border-white/10 bg-black/80 p-2 backdrop-blur">
          <div className="grid grid-cols-6 gap-1">
            {MOBILE_QUICK.map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => handleSelect(key)}
                className={[
                  "flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px] font-semibold transition",
                  active === key ? "bg-white/15 text-white" : "bg-white/5 text-white/60",
                ].join(" ")}
              >
                <span className="text-base leading-none">{icon}</span>
                <span>{label}</span>
              </button>
            ))}
            {/* "More" button */}
            <button
              onClick={() => setDrawerOpen((o) => !o)}
              className={[
                "flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px] font-semibold transition",
                drawerOpen ? "bg-white/20 text-white" : "bg-white/5 text-white/60",
              ].join(" ")}
            >
              <span className="text-base leading-none">⋯</span>
              <span>More</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

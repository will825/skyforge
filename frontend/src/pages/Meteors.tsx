import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { MeteorShowersResponse, MeteorShower } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";

const STATUS_STYLES: Record<MeteorShower["status"], string> = {
  active: "bg-green-500/20 text-green-200 border-green-500/30",
  upcoming: "bg-white/10 text-white/70 border-white/10",
  past: "bg-white/5 text-white/30 border-white/5",
};

export default function Meteors() {
  const [data, setData] = useState<MeteorShowersResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      const res = await api.meteorShowers();
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load meteor shower data");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / METEORS</div>
          <h1 className="mt-1 text-2xl font-semibold">Meteor Showers</h1>
          <p className="mt-2 text-sm text-white/60">
            Annual meteor shower calendar with tonight's visibility scores.
          </p>
        </div>
        <button
          onClick={load}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
        >
          Refresh
        </button>
      </header>

      {err ? <ErrorState detail={err} onRetry={load} /> : null}
      {!data && !err ? <Loading label="Loading meteor shower calendar..." /> : null}

      {data ? (
        <div className="space-y-4">
          {/* Moon penalty notice */}
          <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-white/60 font-mono">
            Moon illumination tonight: {data.moon_illumination_pct.toFixed(1)}% ·
            {data.moon_illumination_pct > 60
              ? " Bright moon reduces visibility scores."
              : " Good conditions for dark-sky viewing."}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {data.showers.map((s) => (
              <ShowerCard key={s.name} shower={s} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 70 ? "bg-green-400" : score >= 40 ? "bg-yellow-400" : "bg-white/30";
  return (
    <div className="mt-2 h-1.5 w-full rounded-full bg-white/10">
      <div
        className={["h-full rounded-full transition-all", color].join(" ")}
        style={{ width: `${score}%` }}
      />
    </div>
  );
}

function ShowerCard({ shower }: { shower: MeteorShower }) {
  return (
    <div
      className={[
        "rounded-2xl border bg-black/20 p-4",
        shower.status === "active" ? "border-green-500/30" : "border-white/10",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-base font-semibold">{shower.name}</div>
          <div className="text-xs text-white/50 mt-0.5">{shower.parent}</div>
        </div>
        <span
          className={[
            "rounded-full border px-2 py-0.5 text-[10px] font-mono uppercase",
            STATUS_STYLES[shower.status],
          ].join(" ")}
        >
          {shower.status === "active"
            ? "ACTIVE NOW"
            : shower.days_to_peak === 0
            ? "PEAKS TODAY"
            : `in ${shower.days_to_peak}d`}
        </span>
      </div>

      <p className="mt-2 text-xs text-white/60 leading-relaxed">{shower.description}</p>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-xs text-white/50">Peak: <span className="text-white/80 font-mono">{shower.peak_date}</span></div>
          <div className="text-xs text-white/50">Max ZHR: <span className="text-white/80 font-mono">{shower.zhr}/hr</span></div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold font-mono">{shower.visibility_score}</div>
          <div className="text-[10px] text-white/40">TONIGHT SCORE</div>
        </div>
      </div>
      <ScoreBar score={shower.visibility_score} />
    </div>
  );
}

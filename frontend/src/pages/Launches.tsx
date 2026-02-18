import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { LaunchesResponse, Launch } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";

function useCountdown(netStr: string) {
  const [diff, setDiff] = useState(0);

  useEffect(() => {
    const target = new Date(netStr).getTime();
    if (isNaN(target)) return;

    function tick() {
      setDiff(Math.max(0, target - Date.now()));
    }

    // Pause the interval when the tab is hidden to save battery/CPU.
    // Resume immediately on visibility restore so the time is current.
    let id: ReturnType<typeof setInterval> | null = null;

    function start() {
      tick();
      id = setInterval(tick, 1000);
    }

    function stop() {
      if (id !== null) {
        clearInterval(id);
        id = null;
      }
    }

    function handleVisibility() {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    start();

    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [netStr]);

  if (diff <= 0) return "Launching now / past";

  const totalSecs = Math.floor(diff / 1000);
  const d = Math.floor(totalSecs / 86400);
  const h = Math.floor((totalSecs % 86400) / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;

  if (d > 0) return `T-${d}d ${h}h ${m}m`;
  if (h > 0) return `T-${h}h ${m}m ${s}s`;
  return `T-${m}m ${s}s`;
}

function CountdownBadge({ net }: { net: string }) {
  const label = useCountdown(net);
  const isImminent = label.startsWith("T-") && !label.includes("d") && !label.includes("h");
  return (
    <span
      className={[
        "rounded-full px-3 py-1 text-xs font-mono font-semibold border",
        isImminent
          ? "border-green-500/40 bg-green-500/15 text-green-300"
          : "border-white/10 bg-white/5 text-white/70",
      ].join(" ")}
    >
      {label}
    </span>
  );
}

export default function Launches() {
  const [data, setData] = useState<LaunchesResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      const res = await api.launches();
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Launch data unavailable");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / LAUNCHES</div>
          <h1 className="mt-1 text-2xl font-semibold">Launch Tracker</h1>
          <p className="mt-2 text-sm text-white/60">
            Next 5 upcoming rocket launches with live countdown timers.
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
      {!data && !err ? <Loading label="Fetching upcoming launches..." /> : null}

      {data ? (
        <div className="space-y-3">
          {data.launches.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5 text-sm text-white/60">
              No upcoming launch data available right now. Try again later.
            </div>
          ) : (
            data.launches.map((launch, i) => (
              <LaunchCard key={launch.id || i} launch={launch} index={i} />
            ))
          )}

          <div className="text-xs font-mono text-white/30">
            Source: {data.source} · Cached 1h · {data.fetched_at}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Format a Date in the user's local timezone, e.g. "Feb 20, 2026, 14:30 EST"
function formatLocal(d: Date): string {
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function LaunchCard({ launch, index }: { launch: Launch; index: number }) {
  const netDate = new Date(launch.net);
  const isValidDate = !isNaN(netDate.getTime());

  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className="text-xs font-mono text-white/40">#{index + 1}</div>
          <div className="mt-1 text-base font-semibold leading-tight">{launch.name}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/60">
            <span className="font-semibold text-white/80">{launch.provider}</span>
            {launch.vehicle ? (
              <>
                <span className="text-white/30">·</span>
                <span className="font-mono">{launch.vehicle}</span>
              </>
            ) : null}
          </div>
        </div>

        {isValidDate ? (
          <CountdownBadge net={launch.net} />
        ) : (
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-mono font-semibold text-white/40">
            Date TBD
          </span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {isValidDate ? (
          <div className="rounded-xl border border-white/10 bg-black/30 p-2 col-span-2 sm:col-span-1">
            <div className="text-white/40">Launch Window</div>
            <div className="mt-0.5 font-mono text-white/80">
              {formatLocal(netDate)}
            </div>
            <div className="mt-0.5 font-mono text-white/40 text-[10px]">
              {netDate.toUTCString().replace(" GMT", " UTC")}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-black/30 p-2">
            <div className="text-white/40">Launch Window</div>
            <div className="mt-0.5 text-white/40 italic">Date to be announced</div>
          </div>
        )}
        {launch.pad && (
          <div className="rounded-xl border border-white/10 bg-black/30 p-2">
            <div className="text-white/40">Pad</div>
            <div className="mt-0.5 text-white/80">{launch.pad}</div>
          </div>
        )}
        {launch.location && (
          <div className="rounded-xl border border-white/10 bg-black/30 p-2">
            <div className="text-white/40">Location</div>
            <div className="mt-0.5 text-white/80">{launch.location}</div>
          </div>
        )}
      </div>

      {launch.status && launch.status !== "Scheduled" && (
        <div className="mt-2 text-xs text-white/40 font-mono">{launch.status}</div>
      )}
    </div>
  );
}

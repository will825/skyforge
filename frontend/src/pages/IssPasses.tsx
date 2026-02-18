import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { PassesResponse, SatellitePass } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import { useGeolocation } from "../hooks/useGeolocation";

export default function IssPasses() {
  const geo = useGeolocation();
  const [data, setData] = useState<PassesResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load(lat: number, lon: number) {
    setErr(null);
    try {
      const res = await api.issPasses(lat, lon);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load ISS pass predictions");
    }
  }

  useEffect(() => {
    if (geo.status === "ready") {
      load(geo.location.lat, geo.location.lon);
    }
  }, [geo.status]);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / ISS PASSES</div>
          <h1 className="mt-1 text-2xl font-semibold">ISS Pass Predictions</h1>
          <p className="mt-2 text-sm text-white/60">
            Next 5 times the ISS will fly over your location.
          </p>
        </div>
        {geo.status === "ready" && (
          <button
            onClick={() => load(geo.location.lat, geo.location.lon)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
          >
            Refresh
          </button>
        )}
      </header>

      {geo.status === "loading" && <Loading label="Acquiring location..." />}
      {geo.status === "error" && (
        <ErrorState detail={geo.message} onRetry={() => window.location.reload()} />
      )}

      {geo.status === "ready" && (
        <div className="text-xs font-mono text-white/50">
          {geo.location.source === "browser" ? "GPS" : "IP"} location:{" "}
          {geo.location.lat.toFixed(3)}, {geo.location.lon.toFixed(3)}
        </div>
      )}

      {err ? (
        <ErrorState
          detail={err}
          onRetry={() => geo.status === "ready" && load(geo.location.lat, geo.location.lon)}
        />
      ) : null}
      {!data && !err && geo.status === "ready" ? (
        <Loading label="Computing ISS passes (this may take a moment)..." />
      ) : null}

      {data ? (
        <div className="space-y-3">
          {data.passes.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5 text-sm text-white/60">
              No passes found in the next 48 hours for your location.
            </div>
          ) : (
            data.passes.map((p, i) => <PassCard key={i} pass={p} index={i} />)
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Format as local time with abbreviated tz name, e.g. "9:42 PM EST" */
function fmtLocal(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });
  } catch {
    return iso;
  }
}

/** Format as UTC, e.g. "21:42 UTC" */
function fmtUtc(iso: string): string {
  try {
    return (
      new Date(iso).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }) + " UTC"
    );
  } catch {
    return iso;
  }
}

function PassCard({ pass, index }: { pass: SatellitePass; index: number }) {
  const riseDate = new Date(pass.rise_time);
  const mins = Math.floor(pass.duration_seconds / 60);
  const secs = pass.duration_seconds % 60;

  const elevColor =
    pass.max_elevation >= 60
      ? "text-green-300"
      : pass.max_elevation >= 30
      ? "text-yellow-300"
      : "text-white/60";

  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-white/50">PASS #{index + 1}</div>
          <div className="mt-1 text-base font-semibold">
            {riseDate.toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </div>
          {/* Local time prominently, UTC in smaller text */}
          <div className="text-sm font-semibold">{fmtLocal(pass.rise_time)}</div>
          <div className="text-xs font-mono text-white/40">{fmtUtc(pass.rise_time)}</div>
        </div>
        <div className="text-right">
          <div className={["text-2xl font-semibold font-mono", elevColor].join(" ")}>
            {pass.max_elevation.toFixed(1)}°
          </div>
          <div className="text-xs text-white/50">max elevation</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-white/10 bg-black/30 p-2">
          <div className="text-white/50">Rise</div>
          <div className="mt-0.5 font-semibold">{pass.rise_direction}</div>
          <div className="font-mono text-white/60">{fmtLocal(pass.rise_time)}</div>
          <div className="font-mono text-white/35 text-[10px]">{fmtUtc(pass.rise_time)}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/30 p-2">
          <div className="text-white/50">Peak</div>
          <div className="mt-0.5 font-mono text-white/80">{fmtLocal(pass.peak_time)}</div>
          <div className="font-mono text-white/35 text-[10px]">{fmtUtc(pass.peak_time)}</div>
          <div className="font-mono text-white/60">{pass.max_elevation.toFixed(1)}° alt</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/30 p-2">
          <div className="text-white/50">Set</div>
          <div className="mt-0.5 font-semibold">{pass.set_direction}</div>
          <div className="font-mono text-white/60">{fmtLocal(pass.set_time)}</div>
          <div className="font-mono text-white/35 text-[10px]">{fmtUtc(pass.set_time)}</div>
        </div>
      </div>

      <div className="mt-2 text-xs text-white/40 font-mono">
        Duration: {mins}m {secs}s
      </div>
    </div>
  );
}

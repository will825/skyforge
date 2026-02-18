import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { SkyAboveResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import { useGeolocation } from "../hooks/useGeolocation";

export default function SkyAbove() {
  const geo = useGeolocation();
  const [data, setData] = useState<SkyAboveResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load(lat: number, lon: number) {
    setErr(null);
    try {
      const res = await api.skyAbove(lat, lon);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load sky data");
    }
  }

  useEffect(() => {
    if (geo.status === "ready") {
      load(geo.location.lat, geo.location.lon);
    }
  }, [geo.status]);

  const above = data?.planets.filter((p) => p.above_horizon) ?? [];
  const below = data?.planets.filter((p) => !p.above_horizon) ?? [];

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / SKY ABOVE ME</div>
          <h1 className="mt-1 text-2xl font-semibold">Sky Above Me</h1>
          <p className="mt-2 text-sm text-white/60">
            Planets and constellations visible from your location right now.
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

      {err ? <ErrorState detail={err} onRetry={() => geo.status === "ready" && load(geo.location.lat, geo.location.lon)} /> : null}
      {!data && !err && geo.status === "ready" ? <Loading label="Computing sky positions..." /> : null}

      {data ? (
        <div className="space-y-4">
          {/* Highlights */}
          {data.highlights.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-sm font-semibold mb-2">Tonight's Highlights</div>
              <ul className="space-y-1">
                {data.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-white/80">
                    <span className="mt-0.5 text-white/40">—</span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Visible planets */}
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="text-sm font-semibold mb-3">
              Planets Above Horizon
              <span className="ml-2 text-xs font-mono text-white/50">({above.length})</span>
            </div>
            {above.length === 0 ? (
              <div className="text-sm text-white/50">No planets currently above the horizon.</div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {above.map((p) => (
                  <PlanetCard key={p.name} planet={p} />
                ))}
              </div>
            )}
          </div>

          {/* Rising/setting soon */}
          {below.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-sm font-semibold mb-3">Rising Later Tonight</div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {below.map((p) => (
                  <PlanetCard key={p.name} planet={p} dim />
                ))}
              </div>
            </div>
          )}

          {/* Constellations */}
          {data.constellations.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-sm font-semibold mb-3">Visible Constellations</div>
              <div className="flex flex-wrap gap-2">
                {data.constellations.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs font-mono text-white/80"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs font-mono text-white/30">
            Computed at {data.computed_at} · Results cached 10 min
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PlanetCard({
  planet,
  dim = false,
}: {
  planet: import("../api/types").PlanetInfo;
  dim?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-xl border p-3",
        dim ? "border-white/5 bg-black/10 opacity-60" : "border-white/10 bg-black/30",
      ].join(" ")}
    >
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">{planet.name}</div>
        <div className="text-xs font-mono text-white/50">{planet.direction}</div>
      </div>
      <div className="mt-1 text-xs text-white/60">
        Alt {planet.altitude > 0 ? "+" : ""}{planet.altitude.toFixed(1)}° · Az {planet.azimuth.toFixed(1)}°
      </div>
      {(planet.rise || planet.set) && (
        <div className="mt-1 text-xs text-white/40 font-mono">
          {planet.rise ? `↑ ${planet.rise}` : ""}
          {planet.rise && planet.set ? " · " : ""}
          {planet.set ? `↓ ${planet.set}` : ""}
          {" "}UTC
        </div>
      )}
    </div>
  );
}

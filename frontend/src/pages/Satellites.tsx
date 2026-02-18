import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { PassesResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import { useGeolocation } from "../hooks/useGeolocation";

const SATELLITE_DESCRIPTIONS: Record<string, string> = {
  ISS: "International Space Station — human outpost in orbit since 2000.",
  Hubble: "Hubble Space Telescope — iconic eye on the universe since 1990.",
  Tiangong: "China's Tiangong Space Station — operational since 2021.",
  "NOAA-19": "NOAA-19 weather satellite — polar orbiting environmental monitor.",
  Terra: "NASA Terra — Earth-observing satellite for climate research.",
  Aqua: "NASA Aqua — studies Earth's water cycle from orbit.",
};

export default function Satellites() {
  const geo = useGeolocation();
  const [catalog, setCatalog] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<string>("ISS");
  const [data, setData] = useState<PassesResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.satelliteCatalog().then(setCatalog).catch(() => {});
  }, []);

  async function load(sat: string, lat: number, lon: number) {
    setLoading(true);
    setErr(null);
    setData(null);
    try {
      const res = await api.satellitePasses(sat, lat, lon);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load satellite passes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (geo.status === "ready") {
      load(selected, geo.location.lat, geo.location.lon);
    }
  }, [geo.status]);

  function handleSelect(sat: string) {
    setSelected(sat);
    if (geo.status === "ready") {
      load(sat, geo.location.lat, geo.location.lon);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / SATELLITES</div>
          <h1 className="mt-1 text-2xl font-semibold">Satellite Tracker</h1>
          <p className="mt-2 text-sm text-white/60">
            Upcoming passes for notable satellites over your location.
          </p>
        </div>
        {geo.status === "ready" && (
          <button
            onClick={() => load(selected, geo.location.lat, geo.location.lon)}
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
          {geo.location.source === "browser" ? "GPS" : "IP"} ·{" "}
          {geo.location.lat.toFixed(3)}, {geo.location.lon.toFixed(3)}
        </div>
      )}

      {/* Satellite selector */}
      <div className="flex flex-wrap gap-2">
        {Object.keys(catalog).map((sat) => (
          <button
            key={sat}
            onClick={() => handleSelect(sat)}
            className={[
              "rounded-xl border px-4 py-2 text-sm font-medium transition",
              selected === sat
                ? "border-white/30 bg-white/15 text-white"
                : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
            ].join(" ")}
          >
            {sat}
          </button>
        ))}
      </div>

      {/* Selected satellite info */}
      {SATELLITE_DESCRIPTIONS[selected] && (
        <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white/60">
          {SATELLITE_DESCRIPTIONS[selected]}
        </div>
      )}

      {err ? (
        <ErrorState
          detail={err}
          onRetry={() => geo.status === "ready" && load(selected, geo.location.lat, geo.location.lon)}
        />
      ) : null}
      {loading ? <Loading label={`Computing ${selected} passes...`} /> : null}

      {data && !loading ? (
        <div className="space-y-3">
          {data.passes.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5 text-sm text-white/60">
              No passes found in the next 48 hours for this location.
            </div>
          ) : (
            data.passes.map((p, i) => {
              const riseDate = new Date(p.rise_time);
              const mins = Math.floor(p.duration_seconds / 60);
              const secs = p.duration_seconds % 60;
              const elevColor =
                p.max_elevation >= 60
                  ? "text-green-300"
                  : p.max_elevation >= 30
                  ? "text-yellow-300"
                  : "text-white/60";

              const localTime = new Date(p.rise_time).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
                timeZoneName: "short",
              });
              const utcTime =
                new Date(p.rise_time).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "UTC",
                }) + " UTC";

              return (
                <div key={i} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono text-white/50">PASS #{i + 1}</div>
                      <div className="mt-1 text-base font-semibold">
                        {riseDate.toLocaleDateString(undefined, {
                          weekday: "long",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                      <div className="text-sm font-semibold">{localTime}</div>
                      <div className="text-xs font-mono text-white/40">{utcTime}</div>
                    </div>
                    <div className="text-right">
                      <div className={["text-2xl font-semibold font-mono", elevColor].join(" ")}>
                        {p.max_elevation.toFixed(1)}°
                      </div>
                      <div className="text-xs text-white/50">max elevation</div>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-4 text-xs text-white/50 font-mono">
                    <span>{p.rise_direction} → {p.set_direction}</span>
                    <span>{mins}m {secs}s</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}

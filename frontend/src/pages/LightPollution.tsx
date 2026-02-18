import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { BortleResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import { useGeolocation } from "../hooks/useGeolocation";

// What each Bortle class means for the naked-eye observer
const BORTLE_TIPS: Record<number, string> = {
  1: "Go outside — you can see everything tonight.",
  2: "Excellent site. Milky Way structure visible to the naked eye.",
  3: "Good rural sky. Great for wide-field astrophotography.",
  4: "Light pollution noticeable but manageable. Drive 30 min out of town.",
  5: "Typical suburban sky. Milky Way faint near zenith only.",
  6: "Bright suburban. Milky Way mostly washed out. Use a telescope.",
  7: "Urban fringe. Only bright clusters and doubles worth attempting.",
  8: "City sky. Stick to the Moon, planets, and bright doubles.",
  9: "Heavy light pollution. Moon and planets only.",
};

const BORTLE_STARS: Record<number, number> = {
  1: 5, 2: 5, 3: 4, 4: 4, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1,
};

export default function LightPollution() {
  const geo = useGeolocation();
  const [data, setData] = useState<BortleResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load(lat: number, lon: number) {
    setErr(null);
    try {
      const res = await api.bortle(lat, lon);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load light pollution data");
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
          <div className="text-xs font-mono text-white/60">SKYFORGE / LIGHT POLLUTION</div>
          <h1 className="mt-1 text-2xl font-semibold">Light Pollution</h1>
          <p className="mt-2 text-sm text-white/60">
            Your sky darkness rating on the Bortle scale (1 = pristine, 9 = inner city).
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
          {geo.location.source === "browser" ? "GPS" : "IP"} ·{" "}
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
        <Loading label="Querying light pollution map..." />
      ) : null}

      {data ? (
        <div className="space-y-4">
          {/* Hero Bortle card */}
          <div
            className="rounded-2xl border p-6"
            style={{
              borderColor: data.color + "55",
              background: `linear-gradient(135deg, ${data.color}22 0%, transparent 60%)`,
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-white/50">BORTLE CLASS</div>
                <div
                  className="mt-1 text-6xl font-semibold font-mono"
                  style={{ color: data.color }}
                >
                  {data.bortle_class}
                </div>
                <div className="mt-2 text-lg font-semibold">{data.label}</div>
              </div>

              {/* Star rating */}
              <div className="text-right">
                <div className="text-xs text-white/50 mb-1">SKY QUALITY</div>
                <div className="flex gap-1 justify-end">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-3 w-3 rounded-full"
                      style={{
                        background:
                          i < (BORTLE_STARS[data.bortle_class] ?? 1)
                            ? data.color
                            : "rgba(255,255,255,0.1)",
                      }}
                    />
                  ))}
                </div>
                <div className="mt-1 text-xs font-mono text-white/40">
                  {data.mpsas.toFixed(2)} mpsas
                </div>
              </div>
            </div>

            <p className="mt-3 text-sm text-white/70 leading-relaxed">{data.description}</p>

            {/* Tip */}
            <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white/60">
              {BORTLE_TIPS[data.bortle_class]}
            </div>
          </div>

          {/* Bortle scale reference */}
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="text-sm font-semibold mb-3">Bortle Scale Reference</div>
            <div className="space-y-1.5">
              {[
                { cls: 1, color: "#000033", label: "Exceptional dark sky" },
                { cls: 2, color: "#000055", label: "Truly dark sky" },
                { cls: 3, color: "#001a33", label: "Rural sky" },
                { cls: 4, color: "#003300", label: "Rural / suburban transition" },
                { cls: 5, color: "#336600", label: "Suburban sky" },
                { cls: 6, color: "#996600", label: "Bright suburban sky" },
                { cls: 7, color: "#cc3300", label: "Suburban / urban transition" },
                { cls: 8, color: "#cc0000", label: "City sky" },
                { cls: 9, color: "#ff0000", label: "Inner city sky" },
              ].map(({ cls, color, label }) => (
                <div
                  key={cls}
                  className={[
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-xs",
                    data.bortle_class === cls ? "ring-1 ring-white/30 bg-white/5" : "",
                  ].join(" ")}
                >
                  <div className="h-3 w-3 shrink-0 rounded-full" style={{ background: color }} />
                  <span className="font-mono text-white/60 w-4">{cls}</span>
                  <span className={data.bortle_class === cls ? "text-white font-semibold" : "text-white/50"}>
                    {label}
                  </span>
                  {data.bortle_class === cls && (
                    <span className="ml-auto text-white/40 font-mono">← you</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs font-mono text-white/30">
            Source: VIIRS/DMSP composite via lightpollutionmap.info · Cached 6h
          </div>
        </div>
      ) : null}
    </div>
  );
}

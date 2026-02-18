import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import type { SpaceWeatherResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import { useGeolocation } from "../hooks/useGeolocation";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  type ChartOptions,
  type ChartData,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

// ---------------------------------------------------------------------------
// Colour maps
// ---------------------------------------------------------------------------
const AURORA_COLOR: Record<string, string> = {
  High: "text-green-300",
  Moderate: "text-yellow-300",
  Low: "text-blue-300",
  Unlikely: "text-white/50",
};

const FLARE_COLOR: Record<string, string> = {
  X: "text-red-300",
  M: "text-orange-300",
  C: "text-yellow-300",
  B: "text-white/70",
  A: "text-white/50",
  None: "text-white/30",
};

const FLARE_DESC: Record<string, string> = {
  X: "Extreme — can cause radio blackouts",
  M: "Major — minor radio interference",
  C: "Common — little effect on Earth",
  B: "Below average — no significant effect",
  A: "Minimal — background level",
  None: "No significant activity",
};

// ---------------------------------------------------------------------------
// Shared chart options — amber gridline at Kp=5 is the storm threshold
// ---------------------------------------------------------------------------
function makeChartOptions(): ChartOptions<"line"> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (ctx) => ((ctx.parsed.y ?? 0) >= 5 ? "⚡ Storm threshold reached!" : ""),
        },
      },
    },
    scales: {
      x: {
        ticks: { color: "rgba(255,255,255,0.5)", maxTicksLimit: 8 },
        grid: { color: "rgba(255,255,255,0.08)" },
      },
      y: {
        min: 0,
        max: 9,
        ticks: {
          color: "rgba(255,255,255,0.5)",
          stepSize: 1,
          callback: (v) => (v === 5 ? "5⚡" : String(v)),
        },
        grid: {
          color: (ctx) =>
            ctx.tick.value === 5
              ? "rgba(255,180,0,0.50)"   // amber storm line
              : "rgba(255,255,255,0.08)",
          lineWidth: (ctx) => (ctx.tick.value === 5 ? 2 : 1),
        },
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Time label helper
// ---------------------------------------------------------------------------
function timeLabel(timeStr: string): string {
  try {
    return new Date(timeStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  } catch {
    return timeStr.slice(11, 16);
  }
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
export default function SpaceWeather() {
  const geo = useGeolocation();
  const [data, setData] = useState<SpaceWeatherResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load(lat: number) {
    setErr(null);
    try {
      const res = await api.spaceWeather(lat);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Space weather data unavailable");
    }
  }

  useEffect(() => {
    if (geo.status === "ready") {
      load(geo.location.lat);
    } else if (geo.status === "error") {
      load(45.0);
    }
  }, [geo.status]);

  // ── 24-hour history chart data ───────────────────────────────────────────
  const historyChartData = useMemo((): ChartData<"line"> | null => {
    if (!data) return null;
    return {
      labels: data.kp_24h.map((p) => timeLabel(p.time)),
      datasets: [
        {
          label: "Kp (past 24h)",
          data: data.kp_24h.map((p) => p.kp),
          borderColor: "rgba(100,180,255,0.9)",
          backgroundColor: "rgba(100,180,255,0.08)",
          borderWidth: 2,
          tension: 0.3,
          pointRadius: 2,
          fill: true,
          pointBackgroundColor: "rgba(100,180,255,0.9)",
        },
      ],
    };
  }, [data]);

  // ── 3-hour forecast chart data ───────────────────────────────────────────
  const forecastChartData = useMemo((): ChartData<"line"> | null => {
    if (!data || !data.kp_forecast?.length) return null;
    return {
      labels: data.kp_forecast.map((p) => timeLabel(p.time)),
      datasets: [
        {
          label: "Kp forecast",
          data: data.kp_forecast.map((p) => p.kp),
          borderColor: "rgba(160,120,255,0.9)",
          backgroundColor: "rgba(160,120,255,0.08)",
          borderWidth: 2,
          tension: 0.3,
          pointRadius: 3,
          fill: true,
          borderDash: [6, 3],
          pointBackgroundColor: "rgba(160,120,255,0.9)",
        },
      ],
    };
  }, [data]);

  // Options are stable — no deps that change
  const histOptions = useMemo(() => makeChartOptions(), []);
  const fcastOptions = useMemo(() => makeChartOptions(), []);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / SPACE WEATHER</div>
          <h1 className="mt-1 text-2xl font-semibold">Space Weather</h1>
          <p className="mt-2 text-sm text-white/60">
            Geomagnetic activity, aurora forecast, and solar flare status.
          </p>
        </div>
        {geo.status === "ready" && (
          <button
            onClick={() => load(geo.location.lat)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
          >
            Refresh
          </button>
        )}
      </header>

      {err ? (
        <ErrorState
          detail={err}
          onRetry={() => load(geo.status === "ready" ? geo.location.lat : 45)}
        />
      ) : null}
      {!data && !err ? <Loading label="Fetching space weather data..." /> : null}

      {/* Aurora alert banner */}
      {data?.aurora_alert && (
        <div className="rounded-2xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-200">
          🌌 Aurora Alert — Enhanced aurora activity detected. Check the sky tonight!
          <span className="ml-2 font-mono text-xs">Kp {data.kp_current}</span>
        </div>
      )}

      {data ? (
        <div className="space-y-4">
          {/* Key metrics */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-white/50">Kp Index (now)</div>
              <div
                className={[
                  "mt-2 text-4xl font-semibold font-mono",
                  data.kp_current >= 5 ? "text-amber-300" : "text-white",
                ].join(" ")}
              >
                {data.kp_current.toFixed(1)}
              </div>
              <div className="mt-1 text-xs text-white/40">
                {data.kp_current >= 5
                  ? "⚡ Geomagnetic storm"
                  : data.kp_current >= 3
                  ? "Unsettled"
                  : "Quiet"}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-white/50">Aurora Chance</div>
              <div
                className={[
                  "mt-2 text-2xl font-semibold",
                  AURORA_COLOR[data.aurora_chance] ?? "text-white/60",
                ].join(" ")}
              >
                {data.aurora_chance}
              </div>
              <div className="mt-1 text-xs text-white/40">
                {geo.status === "ready"
                  ? `at ${Math.abs(geo.location.lat).toFixed(1)}°${
                      geo.location.lat >= 0 ? "N" : "S"
                    }`
                  : "at your latitude"}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-white/50">Solar Flare Class</div>
              <div
                className={[
                  "mt-2 text-2xl font-semibold font-mono",
                  FLARE_COLOR[data.flare_class] ?? "text-white/60",
                ].join(" ")}
              >
                {data.flare_class}-class
              </div>
              <div className="mt-1 text-xs text-white/40 leading-relaxed">
                {FLARE_DESC[data.flare_class] ?? ""}
              </div>
            </div>
          </div>

          {/* Kp 24-hour history chart */}
          {historyChartData && (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-center justify-between mb-1">
                <div className="text-sm font-semibold">Kp Index — Last 24 Hours</div>
                <div className="text-xs font-mono text-amber-400/70">⚡ = Kp 5 storm line</div>
              </div>
              <div className="h-[180px]">
                <Line data={historyChartData} options={histOptions} />
              </div>
            </div>
          )}

          {/* Kp 3-hour forecast chart */}
          {forecastChartData ? (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-center justify-between mb-1">
                <div className="text-sm font-semibold">Kp Forecast — Next 24 Hours</div>
                <div className="flex items-center gap-1.5 text-xs text-white/40">
                  <span
                    className="inline-block h-px w-5"
                    style={{ borderTop: "2px dashed rgba(160,120,255,0.7)" }}
                  />
                  NOAA 3h blocks
                </div>
              </div>
              <div className="h-[180px]">
                <Line data={forecastChartData} options={fcastOptions} />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-3 text-xs text-white/40 font-mono text-center">
              Kp forecast unavailable from NOAA
            </div>
          )}

          <div className="text-xs font-mono text-white/30">
            Source: NOAA SWPC · Updated {data.fetched_at} · Cached 15 min
          </div>
        </div>
      ) : null}
    </div>
  );
}

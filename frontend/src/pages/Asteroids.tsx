import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import type { NEOTodayResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import { toRadarPoints } from "./neoRadar";

import {
  Chart as ChartJS,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Scatter } from "react-chartjs-2";

ChartJS.register(LinearScale, PointElement, Tooltip, Legend);

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------
function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function offsetDate(base: string, days: number): string {
  const d = new Date(base + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

function formatDisplayDate(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function Asteroids() {
  const today = toISODate(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [data, setData] = useState<NEOTodayResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  async function load(date: string) {
    setErr(null);
    setData(null);
    setSelected(null);
    try {
      const res = await api.neoToday(date);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load NEO feed");
    }
  }

  useEffect(() => {
    load(selectedDate);
  }, [selectedDate]);

  function changeDate(delta: number) {
    const next = offsetDate(selectedDate, delta);
    const min = offsetDate(today, -7);
    const max = offsetDate(today, 7);
    if (next >= min && next <= max) setSelectedDate(next);
  }

  const points = useMemo(() => {
    if (!data) return [];
    return toRadarPoints(data.top_objects);
  }, [data]);

  const selectedPoint = useMemo(() => {
    if (!selected) return null;
    return points.find((p) => p.label === selected) ?? null;
  }, [selected, points]);

  const chartData = useMemo(() => {
    const haz = points.filter((p) => p.hazardous);
    const normal = points.filter((p) => !p.hazardous);

    return {
      datasets: [
        {
          label: "Hazardous",
          data: haz.map((p) => ({ x: p.x, y: p.y, label: p.label })),
          backgroundColor: "rgba(255,80,80,0.95)",
          borderColor: "rgba(255,80,80,1)",
          pointRadius: 7,
          pointHoverRadius: 9,
        },
        {
          label: "Normal",
          data: normal.map((p) => ({ x: p.x, y: p.y, label: p.label })),
          backgroundColor: "rgba(255,255,255,0.95)",
          borderColor: "rgba(255,255,255,1)",
          pointRadius: 6,
          pointHoverRadius: 8,
        },
      ],
    };
  }, [points]);

  const chartOptions = useMemo(() => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: "rgba(255,255,255,0.85)" },
        },
        tooltip: {
          callbacks: {
            label: (ctx: any) => {
              const lbl = ctx?.raw?.label ?? "NEO";
              const x = ctx.parsed.x?.toFixed?.(2);
              const y = ctx.parsed.y?.toFixed?.(1);
              return `${lbl} — ${x}M km, ~${y}m`;
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Miss distance (million km)",
            color: "rgba(255,255,255,0.75)",
          },
          ticks: { color: "rgba(255,255,255,0.75)" },
          grid: { color: "rgba(255,255,255,0.10)" },
        },
        y: {
          title: {
            display: true,
            text: "Estimated diameter (m)",
            color: "rgba(255,255,255,0.75)",
          },
          ticks: { color: "rgba(255,255,255,0.75)" },
          grid: { color: "rgba(255,255,255,0.10)" },
        },
      },
      onClick: (_event: any, elements: any[]) => {
        if (!elements?.length) return;
        const el = elements[0];
        const raw = chartData.datasets[el.datasetIndex]?.data[el.index] as { label: string } | undefined;
        if (raw) setSelected(raw.label);
      },
    } as const;
  }, [chartData]);

  const minDate = offsetDate(today, -7);
  const maxDate = offsetDate(today, 7);
  const canGoBack  = selectedDate > minDate;
  const canGoForward = selectedDate < maxDate;
  const isToday = selectedDate === today;

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / ASTEROIDS</div>
          <h1 className="mt-1 text-2xl font-semibold">Near Earth Objects</h1>
          <p className="mt-2 text-sm text-white/60">
            Radar view: distance vs size. Hazardous highlighted. Click a dot for details.
          </p>
        </div>
        <button
          onClick={() => load(selectedDate)}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
        >
          Refresh
        </button>
      </header>

      {/* Date picker */}
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
        <button
          onClick={() => changeDate(-1)}
          disabled={!canGoBack}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-mono hover:bg-white/10 disabled:opacity-30"
        >
          ‹ Prev
        </button>

        <div className="flex-1 text-center">
          <div className="text-sm font-semibold">{formatDisplayDate(selectedDate)}</div>
          {isToday && (
            <div className="mt-0.5 text-[10px] font-mono text-white/40">TODAY</div>
          )}
        </div>

        {!isToday && (
          <button
            onClick={() => setSelectedDate(today)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-mono hover:bg-white/10"
          >
            Today
          </button>
        )}

        <button
          onClick={() => changeDate(1)}
          disabled={!canGoForward}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-mono hover:bg-white/10 disabled:opacity-30"
        >
          Next ›
        </button>
      </div>

      {err ? <ErrorState detail={err} onRetry={() => load(selectedDate)} /> : null}
      {!data && !err ? <Loading label="Scanning NEO feed..." /> : null}

      {data ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Radar chart */}
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-semibold">NEO Radar</div>
              <div className="text-xs font-mono text-white/60">
                hazardous: {data.hazardous_count} / {data.count}
              </div>
            </div>

            <div className="h-[420px] rounded-xl border border-white/10 bg-black/30 p-3">
              <Scatter data={chartData as any} options={chartOptions as any} />
            </div>

            <div className="mt-3 text-xs text-white/60">
              X = miss distance, Y = estimated size. (Briefing view, not orbital simulation.)
            </div>
          </div>

          {/* Details + table */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="text-sm font-semibold">Selected Object</div>
              {selectedPoint ? (
                <div className="mt-3 space-y-1 text-sm text-white/70">
                  <div className="text-base font-semibold text-white">{selectedPoint.label}</div>
                  <div>
                    Hazard:{" "}
                    {selectedPoint.hazardous ? (
                      <span className="text-red-200">HAZARDOUS</span>
                    ) : (
                      <span className="text-white/70">normal</span>
                    )}
                  </div>
                  <div>
                    Miss distance:{" "}
                    {selectedPoint.missKm ? `${selectedPoint.missKm.toFixed(0)} km` : "—"}
                  </div>
                  <div>
                    Speed:{" "}
                    {selectedPoint.speed ? `${selectedPoint.speed.toFixed(2)} km/s` : "—"}
                  </div>
                  {selectedPoint.url ? (
                    <a
                      className="mt-2 inline-block rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
                      href={selectedPoint.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open NASA JPL
                    </a>
                  ) : null}
                </div>
              ) : (
                <div className="mt-2 text-sm text-white/60">Click a dot on the radar to inspect it.</div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs text-white/60">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Hazard</th>
                    <th className="px-4 py-3">Miss (km)</th>
                    <th className="px-4 py-3">Speed (km/s)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.top_objects.map((o) => {
                    const hazard = o.is_potentially_hazardous_asteroid;
                    const isSelected = selected === o.name;
                    return (
                      <tr
                        key={o.name}
                        onClick={() => setSelected(o.name)}
                        className={[
                          "cursor-pointer border-t border-white/10",
                          hazard ? "bg-red-500/10" : "bg-black/10",
                          isSelected ? "outline outline-1 outline-white/20" : "",
                        ].join(" ")}
                      >
                        <td className="px-4 py-3 font-medium">{o.name}</td>
                        <td className="px-4 py-3">
                          {hazard ? (
                            <span className="rounded-full bg-red-500/20 px-2 py-1 text-xs text-red-100">
                              HAZARDOUS
                            </span>
                          ) : (
                            <span className="rounded-full bg-white/10 px-2 py-1 text-xs text-white/70">
                              normal
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {o.miss_distance_km ? o.miss_distance_km.toFixed(0) : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {o.relative_velocity_kps ? o.relative_velocity_kps.toFixed(2) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

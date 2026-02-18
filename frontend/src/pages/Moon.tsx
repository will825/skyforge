import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import type { MoonPhasesResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import MoonDisk from "../components/MoonDisk";
import { computeMoonTonight } from "./moonTonight";

export default function Moon() {
  const year = new Date().getFullYear();
  const [data, setData] = useState<MoonPhasesResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const tonight = useMemo(() => computeMoonTonight(new Date()), []);

  async function load() {
    setErr(null);
    try {
      const res = await api.moonPhases(year);
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load moon phases");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / MOON</div>
          <h1 className="mt-1 text-2xl font-semibold">Moon</h1>
          <p className="mt-2 text-sm text-white/60">
            Tonight’s appearance + next lunar phase events.
          </p>
        </div>
        <button
          onClick={load}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
        >
          Refresh
        </button>
      </header>

      {/* Tonight panel */}
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="text-sm font-semibold">Moon Tonight</div>

          <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:items-start">
            <MoonDisk illuminationPct={tonight.illuminationPct} waxing={tonight.waxing} size={220} />

            <div className="w-full space-y-2">
              <div className="text-xs font-mono text-white/60">LIVE ESTIMATE</div>
              <div className="text-xl font-semibold">{tonight.phaseName}</div>

              <div className="mt-2 grid grid-cols-2 gap-3">
                <Info label="Illumination" value={`${tonight.illuminationPct.toFixed(1)}%`} />
                <Info label="Phase" value={tonight.waxing ? "Waxing" : "Waning"} />
              </div>

            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="text-sm font-semibold">Next Big Phases</div>
          {data ? (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <PhaseCard
                title="Next New Moon"
                phase={data.next_new_moon?.phase}
                date={data.next_new_moon?.date}
                time={data.next_new_moon?.time_utc}
              />
              <PhaseCard
                title="Next Full Moon"
                phase={data.next_full_moon?.phase}
                date={data.next_full_moon?.date}
                time={data.next_full_moon?.time_utc}
              />
            </div>
          ) : null}
        </div>
      </div>

      {err ? <ErrorState detail={err} onRetry={load} /> : null}
      {!data && !err ? <Loading label="Loading moon phases..." /> : null}

      {/* Events list */}
      {data ? (
        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="text-sm font-semibold">Phase Events ({data.year})</div>
          <div className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-white/10">
            <ul className="divide-y divide-white/10">
              {data.events.map((e, idx) => (
                <li key={`${e.date}-${idx}`} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <div className="text-sm font-medium">{e.phase}</div>
                    <div className="text-xs text-white/60">{e.date}</div>
                  </div>
                  <div className="text-xs font-mono text-white/70">{e.time_utc ?? "—"} UTC</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3">
      <div className="text-xs text-white/60">{label}</div>
      <div className="mt-1 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function PhaseCard({
  title,
  phase,
  date,
  time,
}: {
  title: string;
  phase?: string;
  date?: string;
  time?: string | null;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
      <div className="text-xs text-white/60">{title}</div>
      <div className="mt-2 text-base font-semibold">{phase ?? "—"}</div>
      <div className="mt-1 text-sm text-white/70">
        {date ? (
          <>
            <span className="font-mono">{date}</span>
            {time ? <span className="ml-2 font-mono text-white/60">{time} UTC</span> : null}
          </>
        ) : (
          "No event found"
        )}
      </div>
    </div>
  );
}


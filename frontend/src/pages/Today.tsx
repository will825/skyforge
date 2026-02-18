import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { APODResponse } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";

export default function Today() {
  const [data, setData] = useState<APODResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const res = await api.apod();
      setData(res);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load APOD");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / TODAY</div>
          <h1 className="mt-1 text-2xl font-semibold">Astronomy Picture of the Day</h1>
          <p className="mt-2 text-sm text-white/60">
            A daily briefing from NASA — image + context, mission-control style.
          </p>
        </div>
        <button
          onClick={load}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
        >
          Refresh
        </button>
      </header>

      {loading ? <Loading label="Fetching APOD..." /> : null}
      {err ? <ErrorState detail={err} onRetry={load} /> : null}

      {!loading && !err && data ? (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
            {data.media_type === "image" && data.url ? (
              <img
                src={data.url}
                alt={data.title ?? "APOD"}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-[360px] items-center justify-center text-sm text-white/60">
                APOD is not an image today.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
            <div className="text-xs font-mono text-white/60">{data.date}</div>
            <div className="mt-2 text-lg font-semibold">{data.title ?? "Untitled"}</div>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              {data.explanation ?? "No description available."}
            </p>
            {data.hdurl ? (
              <a
                href={data.hdurl}
                target="_blank"
                className="mt-4 inline-block rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
                rel="noreferrer"
              >
                Open HD
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

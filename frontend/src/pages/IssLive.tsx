import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import type { ISSNowResponse, ISSTrackPoint } from "../api/types";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";

import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import L from "leaflet";
import { defaultMarkerIcon } from "../components/leafletIcon";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

// Ensure Leaflet uses our marker icon
L.Marker.prototype.options.icon = defaultMarkerIcon;

export default function IssLive() {
  const [now, setNow] = useState<ISSNowResponse | null>(null);
  const [track, setTrack] = useState<ISSTrackPoint[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loadingTrack, setLoadingTrack] = useState(true);

  const minutes = 90;

  async function loadNow() {
    try {
      const res = await api.issNow();
      setNow(res);
      setErr(null);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load ISS telemetry");
    }
  }

  async function loadTrack() {
    setLoadingTrack(true);
    try {
      const res = await api.issTrack(minutes);
      setTrack(res);
      setErr(null);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load ISS track");
    } finally {
      setLoadingTrack(false);
    }
  }

  useEffect(() => {
    loadNow();
    loadTrack();

    // Update "now" frequently, track less frequently
    const nowId = setInterval(loadNow, 2500);
    const trackId = setInterval(loadTrack, 15000);

    return () => {
      clearInterval(nowId);
      clearInterval(trackId);
    };
  }, []);

  const mapCenter = useMemo<[number, number]>(() => {
    if (now) return [now.latitude, now.longitude];
    if (track.length) return [track[track.length - 1].latitude, track[track.length - 1].longitude];
    return [0, 0];
  }, [now, track]);

  const polyline = useMemo(() => {
    return track.map((p) => [p.latitude, p.longitude] as [number, number]);
  }, [track]);

  const chartData = useMemo(() => {
    const labels = track.map((p) => {
      const d = new Date(p.timestamp * 1000);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    });

    const altitudeData = track.map((p) => p.altitude ?? null);
    const velocityData = track.map((p) => p.velocity ?? null);

    return {
      labels,
      datasets: [
        {
          label: "Altitude (km)",
          data: altitudeData,
          borderColor: "rgba(255,255,255,0.95)",
          backgroundColor: "rgba(255,255,255,0.12)",
          borderWidth: 2,
          tension: 0.25,
          pointRadius: 2,
          pointBackgroundColor: "rgba(255,255,255,0.95)",
        },
        {
          label: "Velocity (km/h)",
          data: velocityData,
          borderColor: "rgba(180,200,255,0.95)",
          backgroundColor: "rgba(180,200,255,0.14)",
          borderWidth: 2,
          tension: 0.25,
          pointRadius: 2,
          pointBackgroundColor: "rgba(180,200,255,0.95)",
        },
      ],
    };
  }, [track]);

  const chartOptions = useMemo(() => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "rgba(255,255,255,0.85)",
          },
        },
        tooltip: {
          enabled: true,
        },
      },
      scales: {
        x: {
          ticks: { color: "rgba(255,255,255,0.75)" },
          grid: { color: "rgba(255,255,255,0.10)" },
        },
        y: {
          ticks: { color: "rgba(255,255,255,0.75)" },
          grid: { color: "rgba(255,255,255,0.10)" },
        },
      },
    } as const;
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-white/60">SKYFORGE / ISS LIVE</div>
          <h1 className="mt-1 text-2xl font-semibold">International Space Station</h1>
          <p className="mt-2 text-sm text-white/60">
            Live telemetry + last {minutes} minutes of track.
          </p>
        </div>

        <button
          onClick={() => {
            loadNow();
            loadTrack();
          }}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
        >
          Refresh
        </button>
      </header>

      {err ? <ErrorState detail={err} onRetry={() => { loadNow(); loadTrack(); }} /> : null}

      {!now && !err ? <Loading label="Locking onto ISS signal..." /> : null}

      {now ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Latitude" value={now.latitude.toFixed(4)} />
          <Stat label="Longitude" value={now.longitude.toFixed(4)} />
          <Stat label="Visibility" value={now.visibility ?? "unknown"} />
          <Stat label="Altitude (km)" value={(now.altitude ?? 0).toFixed(2)} />
          <Stat label="Velocity (km/h)" value={(now.velocity ?? 0).toFixed(2)} />
          <Stat label="Timestamp" value={String(now.timestamp)} mono />
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold">Orbit Map</div>
            <div className="text-xs font-mono text-white/60">points: {track.length}</div>
          </div>

          {loadingTrack ? <Loading label="Loading track from DB..." /> : null}

          <div className="h-[420px] overflow-hidden rounded-xl border border-white/10">
            <MapContainer center={mapCenter} zoom={3} style={{ height: "100%", width: "100%" }}>
              <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {polyline.length >= 2 ? <Polyline positions={polyline} pathOptions={{ color: "white", weight: 3, opacity: 0.85 }} /> : null}
              {now ? <Marker position={[now.latitude, now.longitude]} /> : null}
            </MapContainer>
          </div>

          <div className="mt-3 text-xs text-white/60">
            Tip: leave this page open for a few minutes so the DB collects more track points.
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold">Altitude + Velocity</div>
            <div className="text-xs font-mono text-white/60">window: {minutes}m</div>
          </div>

          {track.length < 2 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/70">
              Not enough track points yet. Keep the ISS Live page open for ~30–60 seconds.
            </div>
          ) : (
            <div className="h-[420px] rounded-xl border border-white/10 bg-black/30 p-3">
              <Line data={chartData} options={chartOptions} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
      <div className="text-xs text-white/60">{label}</div>
      <div className={["mt-2 text-xl font-semibold", mono ? "font-mono" : ""].join(" ")}>
        {value}
      </div>
    </div>
  );
}


import type { NEOItem } from "../api/types";

export type RadarPoint = {
  x: number; // distance (million km)
  y: number; // diameter (meters)
  label: string;
  hazardous: boolean;
  speed?: number | null;
  missKm?: number | null;
  url?: string | null;
};

export function toRadarPoints(items: NEOItem[]): RadarPoint[] {
  return items.map((o) => {
    const missKm = o.miss_distance_km ?? null;
    const distMillionKm = missKm ? missKm / 1_000_000 : 0;

    const dMin = o.estimated_diameter_m_min ?? 0;
    const dMax = o.estimated_diameter_m_max ?? 0;
    const diameter = dMax ? (dMin + dMax) / 2 : dMin;

    return {
      x: distMillionKm,
      y: diameter,
      label: o.name,
      hazardous: o.is_potentially_hazardous_asteroid,
      speed: o.relative_velocity_kps ?? null,
      missKm,
      url: o.nasa_jpl_url ?? null,
    };
  });
}

const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) detail = data.detail;
    } catch {
      // ignore
    }
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  apod: (date?: string) =>
    request<import("./types").APODResponse>(
      `/api/apod${date ? `?date=${encodeURIComponent(date)}` : ""}`
    ),

  neoToday: (date?: string) =>
    request<import("./types").NEOTodayResponse>(
      `/api/neo/today${date ? `?date=${encodeURIComponent(date)}` : ""}`
    ),

  issNow: () => request<import("./types").ISSNowResponse>(`/api/iss/now`),

  issTrack: (minutes: number) =>
    request<import("./types").ISSTrackPoint[]>(`/api/iss/track?minutes=${minutes}`),

  moonPhases: (year: number) =>
    request<import("./types").MoonPhasesResponse>(`/api/moon/phases?year=${encodeURIComponent(year)}`),

  skyAbove: (lat: number, lon: number) =>
    request<import("./types").SkyAboveResponse>(
      `/api/sky/above?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
    ),

  issPasses: (lat: number, lon: number) =>
    request<import("./types").PassesResponse>(
      `/api/iss/passes?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
    ),

  satellitePasses: (satellite: string, lat: number, lon: number) =>
    request<import("./types").PassesResponse>(
      `/api/satellites/passes?satellite=${encodeURIComponent(satellite)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
    ),

  satelliteCatalog: () =>
    request<Record<string, number>>(`/api/satellites/catalog`),

  meteorShowers: () =>
    request<import("./types").MeteorShowersResponse>(`/api/meteors/showers`),

  spaceWeather: (lat: number) =>
    request<import("./types").SpaceWeatherResponse>(
      `/api/space-weather?lat=${encodeURIComponent(lat)}`
    ),
  bortle: (lat: number, lon: number) =>
    request<import("./types").BortleResponse>(
      `/api/sky/bortle?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
    ),

  launches: () =>
    request<import("./types").LaunchesResponse>(`/api/launches/upcoming`),
};

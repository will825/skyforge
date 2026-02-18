export type APODResponse = {
  date: string;
  title?: string | null;
  explanation?: string | null;
  url?: string | null;
  hdurl?: string | null;
  media_type?: string | null;
  service_version?: string | null;
};

export type NEOItem = {
  name: string;
  nasa_jpl_url?: string | null;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter_m_min?: number | null;
  estimated_diameter_m_max?: number | null;
  close_approach_date?: string | null;
  miss_distance_km?: number | null;
  relative_velocity_kps?: number | null;
};

export type NEOTodayResponse = {
  count: number;
  hazardous_count: number;
  top_objects: NEOItem[];
};

export type ISSNowResponse = {
  timestamp: number;
  latitude: number;
  longitude: number;
  altitude?: number | null;
  velocity?: number | null;
  visibility?: string | null;
};

export type ISSTrackPoint = {
  timestamp: number;
  latitude: number;
  longitude: number;
  altitude?: number | null;
  velocity?: number | null;
  visibility?: string | null;
};

export type MoonPhaseEvent = {
  phase: string;
  date: string;
  time_utc?: string | null;
};

export type MoonPhasesResponse = {
  year: number;
  next_new_moon?: MoonPhaseEvent | null;
  next_full_moon?: MoonPhaseEvent | null;
  events: MoonPhaseEvent[];
};

// Sky Above Me
export type PlanetInfo = {
  name: string;
  altitude: number;
  azimuth: number;
  direction: string;
  above_horizon: boolean;
  rise?: string | null;
  set?: string | null;
};

export type SkyAboveResponse = {
  planets: PlanetInfo[];
  constellations: string[];
  highlights: string[];
  computed_at: string;
};

// ISS & Satellite Passes
export type SatellitePass = {
  rise_time: string;
  peak_time: string;
  set_time: string;
  max_elevation: number;
  rise_direction: string;
  set_direction: string;
  duration_seconds: number;
  visible: boolean;
};

export type PassesResponse = {
  satellite: string;
  norad_id: number;
  passes: SatellitePass[];
};

// Meteor Showers
export type MeteorShower = {
  name: string;
  peak_date: string;
  days_to_peak: number;
  zhr: number;
  parent: string;
  description: string;
  status: "active" | "upcoming" | "past";
  visibility_score: number;
};

export type MeteorShowersResponse = {
  showers: MeteorShower[];
  moon_illumination_pct: number;
};

// Space Weather
export type KpPoint = {
  time: string;
  kp: number;
};

export type SpaceWeatherResponse = {
  kp_current: number;
  kp_24h: KpPoint[];
  kp_forecast: KpPoint[];
  flare_class: string;
  aurora_chance: string;
  aurora_alert: boolean;
  fetched_at: string;
};

// Light Pollution / Bortle
export type BortleResponse = {
  bortle_class: number;
  label: string;
  description: string;
  mpsas: number;
  color: string;
  lat: number;
  lon: number;
  fetched_at: string;
};

// Launch Tracker
export type Launch = {
  id: string;
  name: string;
  provider: string;
  vehicle: string;
  pad: string;
  location: string;
  net: string;
  status: string;
  url?: string | null;
};

export type LaunchesResponse = {
  launches: Launch[];
  source: string;
  fetched_at: string;
};

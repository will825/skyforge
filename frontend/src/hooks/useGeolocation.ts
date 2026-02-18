import { useEffect, useState } from "react";

export type GeoLocation = {
  lat: number;
  lon: number;
  source: "browser" | "ip";
};

export type GeoState =
  | { status: "loading" }
  | { status: "ready"; location: GeoLocation }
  | { status: "error"; message: string };

async function fetchIpLocation(): Promise<GeoLocation> {
  const res = await fetch("http://ip-api.com/json/?fields=lat,lon,status,message");
  if (!res.ok) throw new Error("IP geolocation failed");
  const data = await res.json();
  if (data.status !== "success") throw new Error(data.message || "IP lookup failed");
  return { lat: data.lat, lon: data.lon, source: "ip" };
}

export function useGeolocation(): GeoState {
  const [state, setState] = useState<GeoState>({ status: "loading" });

  useEffect(() => {
    if (!navigator.geolocation) {
      // Fall back to IP geolocation
      fetchIpLocation()
        .then((loc) => setState({ status: "ready", location: loc }))
        .catch((e) => setState({ status: "error", message: e.message }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          status: "ready",
          location: {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            source: "browser",
          },
        });
      },
      () => {
        // Denied — try IP fallback
        fetchIpLocation()
          .then((loc) => setState({ status: "ready", location: loc }))
          .catch((e) => setState({ status: "error", message: e.message }));
      },
      { timeout: 6000 }
    );
  }, []);

  return state;
}

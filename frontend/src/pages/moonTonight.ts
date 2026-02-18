import { AstroTime, MoonPhase } from "astronomy-engine";

export type MoonTonight = {
  phaseName: string;
  illuminationPct: number; // 0..100
  waxing: boolean;
  phaseFraction: number; // 0..1 (0=new, 0.5=full)
};

function phaseNameFromFraction(f: number): string {
  // f in [0..1), where 0=new, 0.25=first quarter, 0.5=full, 0.75=last quarter
  if (f < 0.03 || f > 0.97) return "New Moon";
  if (f < 0.22) return "Waxing Crescent";
  if (f < 0.28) return "First Quarter";
  if (f < 0.47) return "Waxing Gibbous";
  if (f < 0.53) return "Full Moon";
  if (f < 0.72) return "Waning Gibbous";
  if (f < 0.78) return "Last Quarter";
  return "Waning Crescent";
}

export function computeMoonTonight(date = new Date()): MoonTonight {
  // Astronomy-engine expects an AstroTime
  const t = new AstroTime(date);

  // MoonPhase returns "phase fraction" in degrees? Actually MoonPhase returns
  // the ecliptic longitude difference (Sun - Moon) in degrees.
  // We'll convert that to a 0..1 phase fraction:
  const phaseAngleDeg = MoonPhase(t); // 0..360 (0 = new, 180 = full)
  const phaseFraction = ((phaseAngleDeg % 360) + 360) % 360 / 360;

  // illumination fraction: 0..1, using simple cosine relationship:
  // illum = (1 - cos(phaseAngleRad))/2
  const phaseRad = (phaseAngleDeg * Math.PI) / 180;
  const illum = (1 - Math.cos(phaseRad)) / 2;

  // waxing if 0..180 deg (new -> full), waning if 180..360 (full -> new)
  const waxing = phaseAngleDeg < 180;

  const phaseName = phaseNameFromFraction(phaseFraction);
  const illuminationPct = Math.round(illum * 1000) / 10; // one decimal

  return { phaseName, illuminationPct, waxing, phaseFraction };
}

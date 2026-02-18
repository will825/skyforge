import { useState } from "react";
import Layout from "./components/Layout";
import Today from "./pages/Today";
import IssLive from "./pages/IssLive";
import Asteroids from "./pages/Asteroids";
import Moon from "./pages/Moon";
import SkyAbove from "./pages/SkyAbove";
import IssPasses from "./pages/IssPasses";
import Satellites from "./pages/Satellites";
import Meteors from "./pages/Meteors";
import SpaceWeather from "./pages/SpaceWeather";
import LightPollution from "./pages/LightPollution";
import Launches from "./pages/Launches";
import SolarSystem from "./pages/SolarSystem";
import ControlStation from "./pages/ControlStation";

export type NavKey =
  | "today"
  | "sky"
  | "iss"
  | "iss-passes"
  | "satellites"
  | "asteroids"
  | "moon"
  | "meteors"
  | "space-weather"
  | "light-pollution"
  | "launches"
  | "solar-system"
  | "control-station";

export default function App() {
  const [active, setActive] = useState<NavKey>("today");

  return (
    <Layout active={active} onSelect={setActive}>
      {active === "today" ? <Today /> : null}
      {active === "sky" ? <SkyAbove /> : null}
      {active === "iss" ? <IssLive /> : null}
      {active === "iss-passes" ? <IssPasses /> : null}
      {active === "satellites" ? <Satellites /> : null}
      {active === "asteroids" ? <Asteroids /> : null}
      {active === "moon" ? <Moon /> : null}
      {active === "meteors" ? <Meteors /> : null}
      {active === "space-weather" ? <SpaceWeather /> : null}
      {active === "light-pollution" ? <LightPollution /> : null}
      {active === "launches" ? <Launches /> : null}
      {active === "solar-system" ? <SolarSystem /> : null}
      {active === "control-station" ? <ControlStation /> : null}
    </Layout>
  );
}

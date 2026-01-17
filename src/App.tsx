import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import ScrollToTop from "./components/ScrollToTop";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ThankYou from "./pages/ThankYou";
import VerifyCertificate from "./pages/VerifyCertificate";
import CircuitQuest from "./components/games/CircuitQuest";
import BridgeBuilder from "./components/games/BridgeBuilder";
import EnergyRace from "./components/games/EnergyRace";
import FactoryAssembly from "./components/games/FactoryAssembly";
import RobotMaze from "./components/games/RobotMaze";
import RocketLaunch from "./components/games/RocketLaunch";
import StructureStack from "./components/games/StructureStack";
import WireConnect from "./components/games/WireConnect";
import SolarCollector from "./components/games/SolarCollector";
import PipelinePuzzle from "./components/games/PipelinePuzzle";
import LoadBalancer from "./components/games/LoadBalancer";
import PowerGrid from "./components/games/PowerGrid";

const queryClient = new QueryClient();

// One-time progress reset - remove after deployment
const RESET_VERSION = "v2";
const resetKey = "stemsphere_progress_reset";
if (localStorage.getItem(resetKey) !== RESET_VERSION) {
  localStorage.removeItem("stemsphere_game_progress");
  localStorage.setItem(resetKey, RESET_VERSION);
  console.log("Game progress has been reset");
}

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/verify-certificate" element={<VerifyCertificate />} />
            <Route path="/games/circuit-quest" element={<CircuitQuest />} />
            <Route path="/games/bridge-builder" element={<BridgeBuilder />} />
            <Route path="/games/energy-race" element={<EnergyRace />} />
            <Route path="/games/factory-assembly" element={<FactoryAssembly />} />
            <Route path="/games/robot-maze" element={<RobotMaze />} />
            <Route path="/games/rocket-launch" element={<RocketLaunch />} />
            <Route path="/games/structure-stack" element={<StructureStack />} />
            <Route path="/games/wire-connect" element={<WireConnect />} />
            <Route path="/games/solar-collector" element={<SolarCollector />} />
            <Route path="/games/pipeline-puzzle" element={<PipelinePuzzle />} />
            <Route path="/games/load-balancer" element={<LoadBalancer />} />
            <Route path="/games/power-grid" element={<PowerGrid />} />
            <Route path="/contact/thank-you" element={<ThankYou />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;

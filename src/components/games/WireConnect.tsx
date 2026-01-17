import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, RotateCcw, Trophy, Zap, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface Wire {
  id: number;
  color: string;
  label: string;
  startY: number;
  endY: number;
  connected: boolean;
}

interface Level {
  id: number;
  name: string;
  description: string;
  wireCount: number;
  scrambleAmount: number;
  hasDecoys: boolean;
  starThresholds: [number, number, number];
}

const GAME_ID = "wire-connect";

const WIRE_CONFIGS = [
  { color: "#ef4444", label: "R" },  // Red
  { color: "#22c55e", label: "G" },  // Green
  { color: "#3b82f6", label: "B" },  // Blue
  { color: "#eab308", label: "Y" },  // Yellow
  { color: "#a855f7", label: "P" },  // Purple
  { color: "#06b6d4", label: "C" },  // Cyan
  { color: "#f97316", label: "O" },  // Orange
  { color: "#ec4899", label: "M" },  // Magenta
  { color: "#84cc16", label: "L" },  // Lime
  { color: "#14b8a6", label: "T" },  // Teal
  { color: "#f43f5e", label: "S" },  // Rose
  { color: "#8b5cf6", label: "V" },  // Violet
  { color: "#0ea5e9", label: "K" },  // Sky
  { color: "#d946ef", label: "F" },  // Fuchsia
  { color: "#facc15", label: "A" },  // Amber
  { color: "#fb923c", label: "N" },  // Tangerine
  { color: "#4ade80", label: "E" },  // Emerald
];

const LEVEL_NAMES = [
  "First Wire",
  "Basic Circuit",
  "Power Lines",
  "Junction Box",
  "Cable Run",
  "Wire Maze",
  "Complex Grid",
  "Power Station",
  "Control Panel",
  "Switchboard",
  "Data Center",
  "Network Hub",
  "Power Core",
  "Master Grid",
  "Master Electrician",
];

const createLevels = (): Level[] => {
  return Array.from({ length: 15 }, (_, i) => {
    const wireCount = 3 + i; // 3 to 17 colors
    const scrambleAmount = 2 + i * 2; // Gradual increase
    return {
      id: i + 1,
      name: LEVEL_NAMES[i],
      description: `Connect ${wireCount} wires`,
      wireCount,
      scrambleAmount,
      hasDecoys: false,
      // More generous thresholds: 3 stars = perfect + 2 extra moves, 2 stars = +50% moves, 1 star = +100% moves
      starThresholds: [wireCount + 2, Math.ceil(wireCount * 1.5), wireCount * 2] as [number, number, number],
    };
  });
};

const levels = createLevels();

const WireConnect = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [wires, setWires] = useState<Wire[]>([]);
  const [selectedStart, setSelectedStart] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [stars, setStars] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const level = levels[currentLevel];

  const generateLevel = useCallback(() => {
    const wireConfigs = WIRE_CONFIGS.slice(0, level.wireCount);
    const shuffledEnds = [...Array(level.wireCount).keys()];
    
    // Shuffle the end positions
    for (let i = 0; i < level.scrambleAmount; i++) {
      const idx1 = Math.floor(Math.random() * shuffledEnds.length);
      const idx2 = Math.floor(Math.random() * shuffledEnds.length);
      [shuffledEnds[idx1], shuffledEnds[idx2]] = [shuffledEnds[idx2], shuffledEnds[idx1]];
    }
    
    const newWires: Wire[] = wireConfigs.map((config, i) => ({
      id: i,
      color: config.color,
      label: config.label,
      startY: i,
      endY: shuffledEnds[i],
      connected: false,
    }));
    
    setWires(newWires);
    setSelectedStart(null);
    setMoves(0);
    setMistakes(0);
    setStars(0);
    setIsComplete(false);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      generateLevel();
    }
  }, [showLevelSelect, currentLevel, generateLevel]);

  const handleStartClick = (wireId: number) => {
    if (isComplete) return;
    const wire = wires.find(w => w.id === wireId);
    if (wire?.connected) return;
    playSound('click');
    setSelectedStart(wireId);
  };

  const handleEndClick = (endY: number) => {
    if (selectedStart === null || isComplete) return;
    
    const wire = wires.find(w => w.id === selectedStart);
    if (!wire) return;

    setMoves(m => m + 1);

    if (wire.endY === endY) {
      // Correct connection
      playSound('connect');
      setWires(prev => prev.map(w => 
        w.id === selectedStart ? { ...w, connected: true } : w
      ));
      
      // Check if all connected
      const allConnected = wires.filter(w => w.id !== selectedStart).every(w => w.connected);
      if (allConnected) {
        const totalMoves = moves + 1;
        let earnedStars = 1;
        if (totalMoves <= level.starThresholds[0]) earnedStars = 3;
        else if (totalMoves <= level.starThresholds[1]) earnedStars = 2;
        
        setStars(earnedStars);
        setIsComplete(true);
        playSound('levelComplete');
        if (earnedStars >= 2) playSound('star');
        completeLevel(currentLevel, earnedStars);
      }
    } else {
      // Wrong connection
      playSound('error');
      setMistakes(m => m + 1);
    }
    
    setSelectedStart(null);
  };

  const handleNextLevel = () => {
    playSound('click');
    if (currentLevel < levels.length - 1) {
      setCurrentLevel(prev => prev + 1);
    } else {
      setShowCertificate(true);
    }
  };

  const handleReplay = () => {
    playSound('click');
    generateLevel();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Wire Connect"
          gameIcon={<Zap className="w-10 h-10" />}
          levels={levels}
          progress={progress}
          colorClass="electrical"
          onSelectLevel={handleSelectLevel}
          onShowCertificate={() => setShowCertificate(true)}
          isGameCompleted={isGameCompleted}
        />
        <GameCertificate
          isOpen={showCertificate}
          onClose={() => setShowCertificate(false)}
          gameId={GAME_ID}
          totalStars={progress.totalStars}
          maxStars={maxStars}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-muted to-background p-4">
      <div className="container mx-auto max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <Button 
            onClick={() => setShowLevelSelect(true)} 
            className="gap-1 sm:gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="text-center flex-1 mx-2">
            <h1 className="text-sm sm:text-xl font-bold text-electrical">Level {level.id}: {level.name}</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">{level.description}</p>
          </div>
          <Button 
            variant="outline" 
            onClick={generateLevel} 
            className="gap-1 sm:gap-2 border-electrical text-electrical hover:bg-electrical hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        <div className="bg-card rounded-xl p-6 border border-electrical/20">
          <div className="flex justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-electrical" />
                <span className="font-bold">Wires: {wires.filter(w => w.connected).length}/{wires.length}</span>
              </div>
              <span className="text-muted-foreground">Moves: {moves}</span>
            </div>
            <span className="text-destructive font-medium">Mistakes: {mistakes}</span>
          </div>

          <div className="flex justify-between items-center gap-8 py-8">
            {/* Left side - Wire starts */}
            <div className="flex flex-col gap-3">
              {wires.map(wire => (
                <button
                  key={`start-${wire.id}`}
                  onClick={() => handleStartClick(wire.id)}
                  disabled={wire.connected || isComplete}
                  className={`w-14 h-10 rounded-lg flex items-center justify-center transition-all font-bold text-white ${
                    selectedStart === wire.id ? "ring-2 ring-electrical ring-offset-2 scale-110" : ""
                  } ${wire.connected ? "opacity-40" : "hover:scale-105"}`}
                  style={{ backgroundColor: wire.color }}
                >
                  {wire.label}
                </button>
              ))}
            </div>

            {/* Connection lines visual */}
            <div className="flex-1 relative" style={{ height: wires.length * 52 }}>
              {wires.filter(w => w.connected).map(wire => (
                <svg key={`line-${wire.id}`} className="absolute inset-0 w-full h-full">
                  <line
                    x1="0"
                    y1={wire.startY * 52 + 20}
                    x2="100%"
                    y2={wire.endY * 52 + 20}
                    stroke={wire.color}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              ))}
              {selectedStart !== null && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-sm text-electrical font-medium bg-electrical/10 px-3 py-1 rounded-full">
                    Click matching color on right
                  </p>
                </div>
              )}
            </div>

            {/* Right side - Wire ends (shuffled) */}
            <div className="flex flex-col gap-3">
              {wires
                .slice()
                .sort((a, b) => a.endY - b.endY)
                .map(wire => (
                  <button
                    key={`end-${wire.id}`}
                    onClick={() => handleEndClick(wire.endY)}
                    disabled={wire.connected || isComplete}
                    className={`w-14 h-10 rounded-lg flex items-center justify-center transition-all font-bold text-white ${
                      wire.connected ? "opacity-40" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: wire.color }}
                  >
                    {wire.label}
                  </button>
                ))}
            </div>
          </div>

          {/* Win state */}
          {isComplete && (
            <div className="p-4 bg-energy/20 rounded-lg text-center">
              <p className="text-xl font-bold text-energy mb-2">All Connected!</p>
              <div className="flex justify-center gap-1 mb-3">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                  />
                ))}
              </div>
              <p className="text-muted-foreground mb-3">Completed in {moves} moves with {mistakes} mistakes</p>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={handleReplay} className="border-electrical text-electrical hover:bg-electrical hover:text-white">
                  Replay
                </Button>
                <Button 
                  onClick={handleNextLevel} 
                  className="bg-electrical hover:bg-electrical/90 gap-2"
                >
                  {currentLevel < levels.length - 1 ? (
                    <>Next Level <ChevronRight className="w-4 h-4" /></>
                  ) : (
                    "Get Certificate"
                  )}
                </Button>
              </div>
            </div>
          )}

          {!isComplete && (
            <p className="text-center text-muted-foreground">
              Connect matching colored wires from left to right!
            </p>
          )}
        </div>
      </div>

      <GameCertificate
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
        gameId={GAME_ID}
        totalStars={progress.totalStars}
        maxStars={maxStars}
      />
    </div>
  );
};

export default WireConnect;

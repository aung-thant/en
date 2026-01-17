import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, Play, Trophy, Target, Zap, Sun, Wind, Droplets, Flame, Waves, Cloud, Star, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface EnergySource {
  id: string;
  type: EnergyType;
  x: number;
  y: number;
  power: number;
  cost: number;
  efficiency: number;
}

type EnergyType = "solar" | "wind" | "hydro" | "geothermal" | "biomass" | "tidal";
type Weather = "sunny" | "cloudy" | "windy" | "stormy" | "rainy";

interface EnergyTypeInfo {
  icon: typeof Sun;
  basePower: number;
  cost: number;
  color: string;
  name: string;
  weatherBonus: Partial<Record<Weather, number>>;
}

const ENERGY_TYPES: Record<EnergyType, EnergyTypeInfo> = {
  solar: { 
    icon: Sun, 
    basePower: 15, 
    cost: 100, 
    color: "#f59e0b", 
    name: "Solar Panel",
    weatherBonus: { sunny: 1.5, cloudy: 0.5, rainy: 0.3 }
  },
  wind: { 
    icon: Wind, 
    basePower: 25, 
    cost: 150, 
    color: "#0ea5e9", 
    name: "Wind Turbine",
    weatherBonus: { windy: 1.8, stormy: 2.0, sunny: 0.7 }
  },
  hydro: { 
    icon: Droplets, 
    basePower: 40, 
    cost: 250, 
    color: "#06b6d4", 
    name: "Hydro Plant",
    weatherBonus: { rainy: 1.4, stormy: 1.2 }
  },
  geothermal: { 
    icon: Flame, 
    basePower: 50, 
    cost: 350, 
    color: "#ef4444", 
    name: "Geothermal",
    weatherBonus: {} // Stable in all weather
  },
  biomass: { 
    icon: Target, 
    basePower: 35, 
    cost: 200, 
    color: "#22c55e", 
    name: "Biomass",
    weatherBonus: { sunny: 1.2 }
  },
  tidal: { 
    icon: Waves, 
    basePower: 45, 
    cost: 300, 
    color: "#3b82f6", 
    name: "Tidal Energy",
    weatherBonus: { stormy: 1.3, rainy: 1.1 }
  },
};

interface Level {
  id: number;
  name: string;
  description: string;
  target: number;
  budget: number;
  time: number;
  availableTypes: EnergyType[];
  weather: Weather;
  gridSize: { cols: number; rows: number };
  bonusObjective?: { type: "efficiency" | "single_type" | "budget_save"; value: number };
}

const LEVELS: Level[] = [
  { id: 1, name: "Solar Start", description: "Learn the basics with solar power", target: 30, budget: 400, time: 50, availableTypes: ["solar"], weather: "sunny", gridSize: { cols: 4, rows: 3 } },
  { id: 2, name: "More Solar", description: "Expand your solar farm", target: 50, budget: 500, time: 50, availableTypes: ["solar"], weather: "sunny", gridSize: { cols: 5, rows: 3 } },
  { id: 3, name: "Wind Power", description: "Harness the power of wind", target: 70, budget: 550, time: 55, availableTypes: ["solar", "wind"], weather: "windy", gridSize: { cols: 5, rows: 3 } },
  { id: 4, name: "Rainy Day", description: "Solar struggles - try hydro!", target: 90, budget: 650, time: 55, availableTypes: ["solar", "wind", "hydro"], weather: "rainy", gridSize: { cols: 5, rows: 4 } },
  { id: 5, name: "Mixed Sources", description: "Combine multiple energy types", target: 110, budget: 800, time: 55, availableTypes: ["solar", "wind", "hydro"], weather: "cloudy", gridSize: { cols: 5, rows: 4 } },
  { id: 6, name: "Storm Chaser", description: "Use the storm to your advantage", target: 130, budget: 950, time: 60, availableTypes: ["wind", "hydro", "tidal"], weather: "stormy", gridSize: { cols: 6, rows: 4 } },
  { id: 7, name: "Green City", description: "Power a small city!", target: 160, budget: 1100, time: 60, availableTypes: ["solar", "wind", "hydro", "biomass"], weather: "sunny", gridSize: { cols: 6, rows: 4 } },
  { id: 8, name: "Deep Earth", description: "Unlock geothermal energy", target: 190, budget: 1300, time: 65, availableTypes: ["solar", "wind", "geothermal", "biomass"], weather: "cloudy", gridSize: { cols: 6, rows: 4 } },
  { id: 9, name: "Ocean Power", description: "Harness tidal energy", target: 220, budget: 1400, time: 65, availableTypes: ["wind", "hydro", "tidal"], weather: "stormy", gridSize: { cols: 6, rows: 5 } },
  { id: 10, name: "Balanced Grid", description: "Use at least 3 energy types", target: 260, budget: 1550, time: 65, availableTypes: ["solar", "wind", "hydro", "geothermal", "biomass"], weather: "sunny", gridSize: { cols: 6, rows: 5 }, bonusObjective: { type: "single_type", value: 3 } },
  { id: 11, name: "Stormy Seas", description: "Maximize storm energy", target: 300, budget: 1700, time: 70, availableTypes: ["wind", "hydro", "tidal", "geothermal"], weather: "stormy", gridSize: { cols: 7, rows: 5 } },
  { id: 12, name: "Budget Challenge", description: "Achieve target under budget", target: 300, budget: 1800, time: 75, availableTypes: ["solar", "wind", "hydro", "geothermal", "biomass"], weather: "cloudy", gridSize: { cols: 7, rows: 5 }, bonusObjective: { type: "budget_save", value: 300 } },
  { id: 13, name: "Mega City", description: "Power a large metropolis!", target: 400, budget: 1900, time: 75, availableTypes: ["solar", "wind", "hydro", "geothermal", "biomass", "tidal"], weather: "sunny", gridSize: { cols: 7, rows: 5 } },
  { id: 14, name: "Efficiency Expert", description: "High efficiency required", target: 460, budget: 2000, time: 75, availableTypes: ["solar", "wind", "hydro", "geothermal", "biomass", "tidal"], weather: "windy", gridSize: { cols: 7, rows: 5 }, bonusObjective: { type: "efficiency", value: 85 } },
  { id: 15, name: "Energy Master", description: "The ultimate power challenge!", target: 450, budget: 2800, time: 90, availableTypes: ["solar", "wind", "hydro", "geothermal", "biomass", "tidal"], weather: "sunny", gridSize: { cols: 8, rows: 5 } },
];

const WEATHER_EFFECTS: Record<Weather, { bg: string; icon: typeof Sun; label: string }> = {
  sunny: { bg: "from-yellow-100 to-orange-100", icon: Sun, label: "☀️ Sunny" },
  cloudy: { bg: "from-gray-200 to-blue-100", icon: Cloud, label: "☁️ Cloudy" },
  windy: { bg: "from-blue-100 to-cyan-100", icon: Wind, label: "💨 Windy" },
  stormy: { bg: "from-gray-400 to-purple-200", icon: Cloud, label: "⛈️ Stormy" },
  rainy: { bg: "from-blue-200 to-gray-200", icon: Droplets, label: "🌧️ Rainy" },
};

const GAME_ID = "energy-race";

const EnergyRace = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [currentLevel, setCurrentLevel] = useState(0);
  const [sources, setSources] = useState<EnergySource[]>([]);
  const [budget, setBudget] = useState(LEVELS[0].budget);
  const [selectedType, setSelectedType] = useState<EnergyType | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(LEVELS[0].time);
  const [totalPower, setTotalPower] = useState(0);
  const [score, setScore] = useState(0);
  const [gameResult, setGameResult] = useState<"win" | "lose" | null>(null);
  const [stars, setStars] = useState(0);
  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [hasReachedTarget, setHasReachedTarget] = useState(false);
  
  // Track time remaining for star calculation
  const timeRemainingRef = useRef(LEVELS[0].time);

  // Refs to avoid stale values inside timer callbacks
  const sourcesRef = useRef<EnergySource[]>([]);
  const budgetRef = useRef<number>(LEVELS[0].budget);
  const checkWinConditionRef = useRef<(overrideSources?: EnergySource[], overrideBudget?: number) => void>(() => {});

  const level = LEVELS[currentLevel];

  const initializeLevel = useCallback(() => {
    const levelData = LEVELS[currentLevel];
    setSources([]);
    setBudget(levelData.budget);
    setTimeLeft(levelData.time);
    timeRemainingRef.current = levelData.time;
    setTotalPower(0);
    setIsPlaying(false);
    setGameResult(null);
    setStars(0);
    setSelectedType(levelData.availableTypes[0]);
    setHasReachedTarget(false);
  }, [currentLevel]);

  useEffect(() => {
    initializeLevel();
  }, [initializeLevel]);

  useEffect(() => {
    sourcesRef.current = sources;
  }, [sources]);

  useEffect(() => {
    budgetRef.current = budget;
  }, [budget]);

  useEffect(() => {
    if (!isPlaying || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((t) => {
        const newTime = t - 1;
        timeRemainingRef.current = newTime;

        if (newTime <= 0) {
          setIsPlaying(false);
          // If target was reached, auto-complete with a win even without Submit.
          setTimeout(() => checkWinConditionRef.current(sourcesRef.current, budgetRef.current), 0);
          return 0;
        }

        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, timeLeft]);

  // Track power and check if target is reached for sound effect
  useEffect(() => {
    const power = sources.reduce((sum, s) => sum + s.power * s.efficiency, 0);
    const roundedPower = Math.round(power);
    setTotalPower(roundedPower);
    
    // Play sound when target is first reached
    if (isPlaying && roundedPower >= level.target && !hasReachedTarget) {
      setHasReachedTarget(true);
      playSound('targetReached');
    }
  }, [sources, isPlaying, level.target, hasReachedTarget, playSound]);

  const checkBonusObjective = useCallback(() => {
    if (!level.bonusObjective) return false;
    
    switch (level.bonusObjective.type) {
      case "efficiency":
        const avgEff = sources.length > 0 
          ? sources.reduce((sum, s) => sum + s.efficiency, 0) / sources.length * 100 
          : 0;
        return avgEff >= level.bonusObjective.value;
      case "single_type":
        const types = new Set(sources.map(s => s.type));
        return types.size >= level.bonusObjective.value;
      case "budget_save":
        return budget >= level.bonusObjective.value;
      default:
        return false;
    }
  }, [level, sources, budget]);

  const checkWinCondition = useCallback((overrideSources?: EnergySource[], overrideBudget?: number) => {
    const activeSources = overrideSources ?? sources;
    const activeBudget = overrideBudget ?? budget;

    const power = activeSources.reduce((sum, s) => sum + s.power * s.efficiency, 0);
    if (power >= level.target) {
      let earnedStars = 1;

      // Time bonus - use ref for accurate time
      const timeRemaining = timeRemainingRef.current;
      if (timeRemaining > level.time * 0.5) earnedStars = 3;
      else if (timeRemaining > level.time * 0.2 || checkBonusObjective()) earnedStars = 2;

      setStars(earnedStars);
      setGameResult("win");
      playSound('levelComplete');
      if (earnedStars >= 2) playSound('star');
      setScore((s) => s + Math.round(power * 10) + activeBudget + timeRemaining * 5);
      completeLevel(currentLevel, earnedStars);
    } else {
      setGameResult("lose");
      playSound('gameOver');
    }
  }, [sources, budget, level, checkBonusObjective, currentLevel, completeLevel, playSound]);

  useEffect(() => {
    checkWinConditionRef.current = checkWinCondition;
  }, [checkWinCondition]);

  const calculateEfficiency = (type: EnergyType): number => {
    const typeInfo = ENERGY_TYPES[type];
    const weatherBonus = typeInfo.weatherBonus[level.weather] || 1;
    return weatherBonus;
  };

  const handleGridClick = (row: number, col: number) => {
    if (!isPlaying || !selectedType) return;

    const x = col;
    const y = row;
    const typeInfo = ENERGY_TYPES[selectedType];

    const isOccupied = sources.some((s) => s.x === x && s.y === y);
    if (isOccupied || budget < typeInfo.cost) return;

    const efficiency = calculateEfficiency(selectedType);
    const power = typeInfo.basePower + Math.floor(Math.random() * 10);

    const newSource: EnergySource = {
      id: `source-${Date.now()}`,
      type: selectedType,
      x,
      y,
      power,
      cost: typeInfo.cost,
      efficiency,
    };

    setSources((prev) => [...prev, newSource]);
    setBudget((b) => b - typeInfo.cost);
    playSound('drop');
  };

  const removeSource = (id: string) => {
    const source = sources.find(s => s.id === id);
    if (source && isPlaying) {
      setSources((prev) => prev.filter((s) => s.id !== id));
      setBudget((b) => b + Math.floor(source.cost * 0.5)); // 50% refund
    }
  };

  const startGame = () => {
    setIsPlaying(true);
    setShowLevelSelect(false);
  };

  const nextLevel = () => {
    playSound('click');
    if (currentLevel < LEVELS.length - 1) {
      setCurrentLevel((l) => l + 1);
      setGameResult(null);
    } else {
      setShowCertificate(true);
    }
  };

  const handleRetry = () => {
    playSound('click');
    initializeLevel();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  const getSourceIcon = (type: EnergyType) => {
    const IconComponent = ENERGY_TYPES[type].icon;
    return <IconComponent className="w-5 h-5" style={{ color: ENERGY_TYPES[type].color }} />;
  };

  const weatherEffect = WEATHER_EFFECTS[level.weather];

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Energy Race"
          gameIcon={<Zap className="w-10 h-10" />}
          levels={LEVELS.map(l => ({ id: l.id, name: l.name, description: l.description }))}
          progress={progress}
          colorClass="energy"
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
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-stem-coral/10 text-stem-coral rounded-full text-sm font-medium mb-2">
            <Target className="w-4 h-4" />
            Level {level.id}: {level.name}
          </div>
          <p className="text-muted-foreground text-sm">{level.description}</p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap justify-center gap-2 mb-4">
          <Button 
            onClick={() => setShowLevelSelect(true)} 
            className="gap-1 sm:gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="flex items-center gap-2 px-3 py-2 bg-card rounded-xl border border-border">
            <span className="font-semibold text-foreground text-sm">💰 ${budget}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-stem-teal/10 rounded-xl border border-stem-teal/20">
            <Zap className="w-4 h-4 text-stem-teal" />
            <span className="font-semibold text-stem-teal text-sm">{totalPower}/{level.target} MW</span>
          </div>
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${timeLeft <= 10 ? "bg-stem-coral/10 border-stem-coral/20 text-stem-coral" : "bg-card border-border text-foreground"}`}>
            <span className="font-semibold text-sm">⏱️ {timeLeft}s</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-stem-yellow/10 rounded-xl border border-stem-yellow/20">
            <span className="text-sm">{weatherEffect.label}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-stem-purple/10 rounded-xl border border-stem-purple/20">
            <Trophy className="w-4 h-4 text-stem-purple" />
            <span className="font-semibold text-stem-purple text-sm">{score}</span>
          </div>
        </div>

        {/* Energy Type Selector */}
        <div className="flex justify-center gap-2 mb-4 flex-wrap">
          {level.availableTypes.map((type) => {
            const info = ENERGY_TYPES[type];
            const Icon = info.icon;
            const efficiency = calculateEfficiency(type);
            return (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                disabled={!isPlaying || budget < info.cost}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all ${
                  selectedType === type
                    ? "border-stem-purple bg-stem-purple/10 scale-105"
                    : "border-border bg-card hover:border-stem-purple/50"
                } ${budget < info.cost ? "opacity-50" : ""}`}
              >
                <Icon className="w-4 h-4" style={{ color: info.color }} />
                <div className="text-left">
                  <p className="font-semibold text-xs text-foreground">{info.name}</p>
                  <p className="text-xs text-muted-foreground">
                    ${info.cost} • {info.basePower}MW
                    <span className={efficiency > 1 ? "text-stem-teal" : efficiency < 1 ? "text-stem-coral" : ""}>
                      {efficiency !== 1 && ` (${Math.round(efficiency * 100)}%)`}
                    </span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Game Grid */}
        <div className="flex justify-center mb-4">
          <div className={`bg-gradient-to-b ${weatherEffect.bg} p-3 rounded-2xl border-2 border-border shadow-lg`}>
            <div 
              className="grid gap-1"
              style={{ gridTemplateColumns: `repeat(${level.gridSize.cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: level.gridSize.cols * level.gridSize.rows }).map((_, i) => {
                const row = Math.floor(i / level.gridSize.cols);
                const col = i % level.gridSize.cols;
                const source = sources.find((s) => s.x === col && s.y === row);

                return (
                  <button
                    key={i}
                    onClick={() => source ? removeSource(source.id) : handleGridClick(row, col)}
                    disabled={!isPlaying}
                    className={`w-12 h-12 md:w-14 md:h-14 rounded-lg border-2 flex flex-col items-center justify-center transition-all ${
                      source
                        ? "bg-white border-gray-300"
                        : isPlaying
                          ? "bg-white/50 border-dashed border-gray-300 hover:bg-white hover:border-stem-teal cursor-pointer"
                          : "bg-white/30 border-transparent"
                    }`}
                  >
                    {source && (
                      <div className="text-center">
                        {getSourceIcon(source.type)}
                        <p className="text-xs font-bold" style={{ color: ENERGY_TYPES[source.type].color }}>
                          {Math.round(source.power * source.efficiency)}
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bonus Objective */}
        {level.bonusObjective && (
          <div className="text-center mb-4">
            <span className="text-sm text-stem-yellow">
              ⭐ Bonus: {level.bonusObjective.type === "efficiency" && `Maintain ${level.bonusObjective.value}%+ efficiency`}
              {level.bonusObjective.type === "single_type" && `Use ${level.bonusObjective.value}+ different types`}
              {level.bonusObjective.type === "budget_save" && `Save $${level.bonusObjective.value}+`}
            </span>
          </div>
        )}

        {/* Start/Reset Buttons */}
        <div className="flex justify-center gap-3">
          {!isPlaying && !gameResult && (
            <Button onClick={startGame} size="lg" className="gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white">
              <Play className="w-5 h-5" />
              Start Building!
            </Button>
          )}
          {isPlaying && totalPower >= level.target && (
            <Button onClick={() => checkWinCondition()} size="lg" className="gap-2 bg-stem-purple hover:bg-stem-purple/90 text-white animate-pulse">
              <Trophy className="w-5 h-5" />
              Submit!
            </Button>
          )}
          <Button 
            variant="outline" 
            onClick={initializeLevel} 
            className="gap-2 border-energy text-energy hover:bg-energy hover:text-white"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
          <Button onClick={() => setShowLevelSelect(true)} className="bg-stem-teal hover:bg-stem-teal/90 text-white">
            Levels
          </Button>
        </div>

        {/* Power Progress Bar */}
        <div className="max-w-md mx-auto mt-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-muted-foreground">Power Generated</span>
            <span className="font-semibold text-foreground">{Math.round((totalPower / level.target) * 100)}%</span>
          </div>
          <div className="h-3 bg-secondary rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${totalPower >= level.target ? "bg-stem-teal" : "bg-stem-yellow"}`}
              style={{ width: `${Math.min(100, (totalPower / level.target) * 100)}%` }}
            />
          </div>
        </div>

        {/* Result Modal */}
        {gameResult && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-card border border-border rounded-2xl p-8 max-w-md text-center animate-scale-in shadow-xl">
              <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${
                gameResult === "win" ? "bg-gradient-to-br from-stem-teal to-stem-purple" : "bg-gradient-to-br from-stem-coral to-stem-yellow"
              }`}>
                {gameResult === "win" ? <Trophy className="w-10 h-10 text-white" /> : <Target className="w-10 h-10 text-white" />}
              </div>
              
              {gameResult === "win" && (
                <div className="flex justify-center gap-1 mb-4">
                  {[1, 2, 3].map((s) => (
                    <Star key={s} className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted-foreground"}`} />
                  ))}
                </div>
              )}
              
              <h2 className="text-2xl font-bold text-foreground mb-2">
                {gameResult === "win" ? "🎉 Goal Reached!" : "⏰ Time's Up!"}
              </h2>
              <p className="text-muted-foreground mb-4">
                {gameResult === "win"
                  ? `Amazing! You generated ${totalPower} MW of clean energy!`
                  : `You generated ${totalPower}/${level.target} MW. Try again!`}
              </p>
              <div className="flex gap-3 justify-center flex-wrap">
                {gameResult === "win" && (
                  <Button onClick={nextLevel} className="bg-stem-purple hover:bg-stem-purple/90 text-white gap-2">
                    {currentLevel < LEVELS.length - 1 ? (
                      <>Next Level <ChevronRight className="w-4 h-4" /></>
                    ) : (
                      "Get Certificate"
                    )}
                  </Button>
                )}
                <Button onClick={handleRetry} className="bg-stem-teal hover:bg-stem-teal/90 text-white gap-2">
                  <RotateCcw className="w-4 h-4" />
                  {gameResult === "win" ? "Play Again" : "Try Again"}
                </Button>
                <Button onClick={() => setShowLevelSelect(true)} className="bg-stem-teal hover:bg-stem-teal/90 text-white">Levels</Button>
              </div>
            </div>
          </div>
        )}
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

export default EnergyRace;

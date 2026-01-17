import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, ChevronRight, Trophy, Star, Sun, Cloud, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface Level {
  id: number;
  name: string;
  description: string;
  targetEnergy: number;
  timeLimit: number;
  sunSpeed: number;
  cloudCount: number;
  panelCount: number;
  starThresholds: [number, number, number];
}

// More generous star thresholds - based on time remaining when reaching target
const levels: Level[] = [
  { id: 1, name: "Dawn", description: "Collect 60 energy", targetEnergy: 60, timeLimit: 50, sunSpeed: 0.14, cloudCount: 0, panelCount: 1, starThresholds: [60, 60, 60] },
  { id: 2, name: "Morning Light", description: "Collect 70 energy", targetEnergy: 70, timeLimit: 50, sunSpeed: 0.15, cloudCount: 0, panelCount: 1, starThresholds: [70, 70, 70] },
  { id: 3, name: "Sunrise", description: "Collect 85 energy", targetEnergy: 85, timeLimit: 50, sunSpeed: 0.16, cloudCount: 1, panelCount: 1, starThresholds: [85, 85, 85] },
  { id: 4, name: "Two Panels", description: "Use two solar panels", targetEnergy: 100, timeLimit: 50, sunSpeed: 0.16, cloudCount: 1, panelCount: 2, starThresholds: [100, 100, 100] },
  { id: 5, name: "Cloudy Start", description: "Navigate around clouds", targetEnergy: 120, timeLimit: 50, sunSpeed: 0.18, cloudCount: 2, panelCount: 2, starThresholds: [120, 120, 120] },
  { id: 6, name: "Mid Morning", description: "Collect 140 energy", targetEnergy: 140, timeLimit: 50, sunSpeed: 0.18, cloudCount: 2, panelCount: 2, starThresholds: [140, 140, 140] },
  { id: 7, name: "Three Panels", description: "Manage three panels", targetEnergy: 160, timeLimit: 50, sunSpeed: 0.20, cloudCount: 2, panelCount: 3, starThresholds: [160, 160, 160] },
  { id: 8, name: "High Noon", description: "Maximum sunlight!", targetEnergy: 180, timeLimit: 50, sunSpeed: 0.20, cloudCount: 3, panelCount: 3, starThresholds: [180, 180, 180] },
  { id: 9, name: "Cloud Cover", description: "Three clouds to manage", targetEnergy: 200, timeLimit: 50, sunSpeed: 0.22, cloudCount: 3, panelCount: 3, starThresholds: [200, 200, 200] },
  { id: 10, name: "Afternoon Sun", description: "Collect 220 energy", targetEnergy: 220, timeLimit: 50, sunSpeed: 0.22, cloudCount: 3, panelCount: 4, starThresholds: [220, 220, 220] },
  { id: 11, name: "Four Panels", description: "Control four panels", targetEnergy: 240, timeLimit: 50, sunSpeed: 0.24, cloudCount: 3, panelCount: 4, starThresholds: [240, 240, 240] },
  { id: 12, name: "Storm Clouds", description: "Four clouds moving", targetEnergy: 260, timeLimit: 55, sunSpeed: 0.24, cloudCount: 4, panelCount: 4, starThresholds: [260, 260, 260] },
  { id: 13, name: "Sunset Race", description: "Collect before sunset", targetEnergy: 280, timeLimit: 55, sunSpeed: 0.26, cloudCount: 4, panelCount: 5, starThresholds: [280, 280, 280] },
  { id: 14, name: "Expert Collector", description: "High target challenge", targetEnergy: 300, timeLimit: 55, sunSpeed: 0.26, cloudCount: 4, panelCount: 5, starThresholds: [300, 300, 300] },
  { id: 15, name: "Solar Master", description: "The ultimate challenge!", targetEnergy: 320, timeLimit: 60, sunSpeed: 0.28, cloudCount: 5, panelCount: 5, starThresholds: [320, 320, 320] },
];

// Deterministic cloud configurations for each level - no randomness
const getCloudConfig = (levelId: number, cloudIndex: number): { startX: number; speed: number } => {
  // Predictable cloud patterns based on level and cloud index
  const baseSpeed = 0.4 + (levelId * 0.02); // Slightly faster clouds at higher levels
  const spacing = 200; // Fixed spacing between clouds
  const startOffset = -100 - (cloudIndex * spacing);
  
  return {
    startX: startOffset,
    speed: baseSpeed + (cloudIndex % 2 === 0 ? 0.1 : 0), // Alternating speeds for variety but still predictable
  };
};

const GAME_ID = "solar-collector";

const SolarCollector = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [energy, setEnergy] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [sunAngle, setSunAngle] = useState(0);
  const [panelAngles, setPanelAngles] = useState<number[]>([45]);
  const [selectedPanel, setSelectedPanel] = useState(0);
  const [clouds, setClouds] = useState<{ x: number; speed: number }[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [stars, setStars] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);

  const level = levels[currentLevel];

  const initLevel = useCallback(() => {
    setEnergy(0);
    setTimeLeft(level.timeLimit);
    setSunAngle(0);
    setPanelAngles(Array(level.panelCount).fill(45));
    setSelectedPanel(0);
    setIsComplete(false);
    setIsFailed(false);
    setStars(0);
    setGameStarted(false);

    // Use deterministic cloud positions - no randomness
    const newClouds = Array(level.cloudCount).fill(0).map((_, i) => {
      const config = getCloudConfig(level.id, i);
      return {
        x: config.startX,
        speed: config.speed,
      };
    });
    setClouds(newClouds);
    
    // Delay game start to ensure energy visually starts at 0
    setTimeout(() => setGameStarted(true), 100);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      initLevel();
    }
  }, [initLevel, showLevelSelect, currentLevel]);

  // Game loop - starts only after initial frame to ensure energy starts at 0
  useEffect(() => {
    if (showLevelSelect || isComplete || isFailed || !gameStarted) return;

    const gameLoop = setInterval(() => {
      // Move sun
      setSunAngle(prev => {
        const newAngle = prev + level.sunSpeed;
        return newAngle > 180 ? 180 : newAngle;
      });

      // Move clouds
      setClouds(prev => prev.map(cloud => ({
        ...cloud,
        x: cloud.x > 500 ? -100 : cloud.x + cloud.speed,
      })));

      // Calculate energy collection for each panel
      setPanelAngles(angles => {
        let totalGain = 0;
        
        angles.forEach((panelAngle, i) => {
          const panelX = 100 + (i * 100);
          
          // Check if cloud is blocking
          const isBlocked = clouds.some(cloud => 
            cloud.x > panelX - 45 && cloud.x < panelX + 45
          );

          if (!isBlocked) {
            // Very forgiving angle calculation - wider angle acceptance
            const sunEffectiveAngle = sunAngle;
            const angleDiff = Math.abs(sunEffectiveAngle - panelAngle);
            const efficiency = Math.max(0, 1 - (angleDiff / 120)); // Even wider angle acceptance
            // Energy gain - slower for early levels (1-8), faster for later levels
            const energyMultiplier = level.id <= 8 ? 0.55 : 0.85;
            totalGain += efficiency * energyMultiplier;
          }
        });

        setEnergy(prev => {
          const newEnergy = prev + totalGain;
          if (newEnergy >= level.targetEnergy) {
            // Stars based on time remaining - much more generous
            let earnedStars = 1;
            if (timeLeft >= 15) earnedStars = 3;  // 15+ seconds left = 3 stars
            else if (timeLeft >= 5) earnedStars = 2;  // 5+ seconds left = 2 stars

            setStars(earnedStars);
            setIsComplete(true);
            playSound('levelComplete');
            if (earnedStars >= 2) playSound('star');
            completeLevel(currentLevel, earnedStars);
          }
          return newEnergy;
        });

        return angles;
      });
    }, 50);

    return () => clearInterval(gameLoop);
  }, [showLevelSelect, isComplete, isFailed, gameStarted, level, clouds, currentLevel, completeLevel]);

  // Timer
  useEffect(() => {
    if (showLevelSelect || isComplete || isFailed) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsFailed(true);
          playSound('gameOver');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showLevelSelect, isComplete, isFailed]);

  const adjustPanel = (direction: number) => {
    playSound('click');
    setPanelAngles(prev => {
      const newAngles = [...prev];
      newAngles[selectedPanel] = Math.max(0, Math.min(180, prev[selectedPanel] + direction * 10));
      return newAngles;
    });
  };

  const handleNextLevel = () => {
    playSound('click');
    if (currentLevel < levels.length - 1) {
      setCurrentLevel(prev => prev + 1);
    } else {
      setShowCertificate(true);
    }
  };

  const handleRetry = () => {
    playSound('click');
    initLevel();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Solar Collector"
          gameIcon={<Sun className="w-10 h-10" />}
          levels={levels}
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

  const sunX = 250 + Math.sin((sunAngle - 90) * Math.PI / 180) * 200;
  const sunY = 250 - Math.cos((sunAngle - 90) * Math.PI / 180) * 180;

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
            <h1 className="text-sm sm:text-xl font-bold text-energy">Level {level.id}: {level.name}</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">{level.description}</p>
          </div>
          <Button 
            variant="outline" 
            onClick={initLevel} 
            className="gap-1 sm:gap-2 border-energy text-energy hover:bg-energy hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        <div className="bg-card rounded-xl p-6 border border-energy/20">
          {/* Stats */}
          <div className="flex justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-energy" />
                <span className="font-bold">{Math.floor(energy)} / {level.targetEnergy}</span>
              </div>
            </div>
            <span className={`font-bold ${timeLeft <= 10 ? "text-destructive" : "text-muted-foreground"}`}>
              ⏱️ {timeLeft}s
            </span>
          </div>

          {/* Energy Progress */}
          <div className="w-full h-3 bg-secondary rounded-full mb-4 overflow-hidden">
            <div 
              className="h-full bg-energy transition-all duration-300"
              style={{ width: `${Math.min(100, (energy / level.targetEnergy) * 100)}%` }}
            />
          </div>

          {/* Game Area */}
          <div 
            className="relative rounded-lg overflow-hidden"
            style={{ width: "100%", height: 300, background: "linear-gradient(to bottom, #87CEEB 0%, #E0F6FF 100%)" }}
          >
            {/* Sun */}
            <div
              className="absolute transition-all duration-100"
              style={{ left: sunX - 25, top: sunY - 25 }}
            >
              <div className="w-12 h-12 rounded-full bg-yellow-400 shadow-lg shadow-yellow-400/50 flex items-center justify-center">
                <Sun className="w-8 h-8 text-yellow-600" />
              </div>
            </div>

            {/* Clouds */}
            {clouds.map((cloud, i) => (
              <div
                key={i}
                className="absolute transition-all"
                style={{ left: cloud.x, top: 40 + (i % 3) * 30 }}
              >
                <Cloud className="w-16 h-12 text-white drop-shadow-md" fill="white" />
              </div>
            ))}

            {/* Sun rays (visual) */}
            {Array(level.panelCount).fill(0).map((_, i) => {
              const panelX = 100 + (i * 100);
              const isBlocked = clouds.some(cloud => 
                cloud.x > panelX - 60 && cloud.x < panelX + 60
              );
              if (isBlocked) return null;
              
              return (
                <div
                  key={`ray-${i}`}
                  className="absolute bg-gradient-to-b from-yellow-300/40 to-transparent"
                  style={{
                    left: sunX - 20,
                    top: sunY + 20,
                    width: 40,
                    height: 200,
                    transformOrigin: "top center",
                    transform: `rotate(${Math.atan2(280 - sunY, panelX - sunX + 50) * 180 / Math.PI - 90}deg)`,
                  }}
                />
              );
            })}

            {/* Ground */}
            <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-green-600 to-green-500" />

            {/* Solar Panels */}
            {panelAngles.map((angle, i) => (
              <button
                key={i}
                onClick={() => setSelectedPanel(i)}
                className={`absolute bottom-10 transition-all ${selectedPanel === i ? "ring-2 ring-energy ring-offset-2" : ""}`}
                style={{ left: 80 + (i * 100) }}
              >
                <div 
                  className="w-16 h-3 bg-blue-800 rounded-sm border border-blue-900 shadow-lg"
                  style={{ 
                    transform: `rotate(${90 - angle}deg)`,
                    transformOrigin: "center center",
                  }}
                />
                <div className="w-1 h-6 bg-gray-600 mx-auto" />
              </button>
            ))}

            {/* Complete/Failed Overlay */}
            {(isComplete || isFailed) && (
              <div className="absolute inset-0 bg-background/90 flex flex-col items-center justify-center">
                <p className={`text-2xl font-bold mb-4 ${isComplete ? "text-energy" : "text-destructive"}`}>
                  {isComplete ? "🎉 Level Complete!" : "⏰ Time's Up!"}
                </p>
                
                {isComplete && (
                  <div className="flex gap-1 mb-4">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                      />
                    ))}
                  </div>
                )}
                
                <p className="text-muted-foreground mb-4">Energy: {Math.floor(energy)}</p>
                
                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleRetry} className="border-energy text-energy hover:bg-energy hover:text-white">
                    Try Again
                  </Button>
                  {isComplete && (
                    <Button 
                      onClick={handleNextLevel} 
                      className="bg-energy hover:bg-energy/90 gap-2"
                    >
                      {currentLevel < levels.length - 1 ? (
                        <>Next Level <ChevronRight className="w-4 h-4" /></>
                      ) : (
                        "Get Certificate"
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Panel Controls */}
          <div className="mt-4 flex justify-center gap-4 items-center">
            <span className="text-sm text-muted-foreground">Panel {selectedPanel + 1}:</span>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => adjustPanel(-1)}
              className="border-energy text-energy hover:bg-energy hover:text-white"
            >
              ← Tilt Left
            </Button>
            <span className="font-bold text-energy">{panelAngles[selectedPanel]}°</span>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => adjustPanel(1)}
              className="border-energy text-energy hover:bg-energy hover:text-white"
            >
              Tilt Right →
            </Button>
          </div>

          <p className="text-center text-muted-foreground mt-4 text-sm">
            Adjust panel angles to collect maximum sunlight as the sun moves!
          </p>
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

export default SolarCollector;
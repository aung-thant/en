import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, ChevronRight, Trophy, Star, Factory, Package, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface ProductPart {
  id: string;
  type: "body" | "wheel" | "engine" | "seat" | "door" | "window" | "exhaust" | "light" | "mirror" | "bumper";
  position: number;
  placed: boolean;
}

interface Level {
  id: number;
  name: string;
  description: string;
  requiredParts: ProductPart[];
  timeLimit: number;
  orderCount: number;
  starThresholds: [number, number, number];
}

const PART_TYPES = {
  body: { name: "Body", color: "#04d5b8", emoji: "🚗" },
  wheel: { name: "Wheel", color: "#ff8fa3", emoji: "⚙️" },
  engine: { name: "Engine", color: "#c4b5fd", emoji: "🔧" },
  seat: { name: "Seat", color: "#f6dd69", emoji: "💺" },
  door: { name: "Door", color: "#04d5b8", emoji: "🚪" },
  window: { name: "Window", color: "#93c5fd", emoji: "🪟" },
  exhaust: { name: "Exhaust", color: "#9ca3af", emoji: "💨" },
  light: { name: "Light", color: "#fbbf24", emoji: "💡" },
  mirror: { name: "Mirror", color: "#d8b4fe", emoji: "🪞" },
  bumper: { name: "Bumper", color: "#86efac", emoji: "🛡️" },
};

const createLevels = (): Level[] => {
  const partSequences: (keyof typeof PART_TYPES)[][] = [
    ["body", "wheel"],
    ["body", "wheel", "seat"],
    ["body", "engine", "wheel"],
    ["body", "door", "wheel", "seat"],
    ["body", "engine", "door", "wheel"],
    ["body", "window", "door", "wheel", "seat"],
    ["body", "engine", "exhaust", "wheel", "wheel"],
    ["body", "door", "window", "seat", "engine", "wheel"],
    ["body", "light", "door", "window", "wheel", "exhaust"],
    ["body", "engine", "door", "window", "seat", "wheel", "mirror"],
    ["body", "bumper", "door", "window", "seat", "engine", "wheel"],
    ["body", "engine", "door", "window", "seat", "wheel", "light", "exhaust"],
    ["body", "bumper", "door", "window", "seat", "engine", "wheel", "mirror"],
    ["body", "engine", "door", "window", "seat", "wheel", "light", "exhaust", "mirror"],
    ["body", "bumper", "engine", "door", "window", "seat", "wheel", "light", "exhaust", "mirror"],
  ];

  return partSequences.map((sequence, i) => ({
    id: i + 1,
    name: i === 0 ? "Simple Car" :
          i < 3 ? "Basic Assembly" :
          i < 6 ? "Standard Build" :
          i < 9 ? "Advanced Assembly" :
          i < 12 ? "Expert Line" : "Master Production",
    description: `Assemble ${sequence.length} parts in order`,
    requiredParts: sequence.map((type, pos) => ({
      id: `part-${i}-${pos}`,
      type,
      position: pos,
      placed: false,
    })),
    timeLimit: 30 + i * 5,
    orderCount: 1,
    starThresholds: [95, 80, 60] as [number, number, number],
  }));
};

const levels = createLevels();
const GAME_ID = "factory-assembly";

const FactoryAssembly = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [requiredParts, setRequiredParts] = useState<ProductPart[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [availableParts, setAvailableParts] = useState<(keyof typeof PART_TYPES)[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [stars, setStars] = useState(0);
  const [message, setMessage] = useState("");

  const level = levels[currentLevel];

  const initLevel = useCallback(() => {
    const parts = level.requiredParts.map(p => ({ ...p, placed: false }));
    setRequiredParts(parts);
    setCurrentStep(0);
    setTimeLeft(level.timeLimit);
    setScore(0);
    setMistakes(0);
    setIsComplete(false);
    setIsFailed(false);
    setStars(0);
    setMessage("");

    // Shuffle available parts
    const partTypes = parts.map(p => p.type);
    const shuffled = [...partTypes].sort(() => Math.random() - 0.5);
    setAvailableParts(shuffled);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      initLevel();
    }
  }, [initLevel, showLevelSelect, currentLevel]);

  useEffect(() => {
    if (showLevelSelect || isComplete || isFailed) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsFailed(true);
          setMessage("Time's up!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showLevelSelect, isComplete, isFailed]);

  const handlePartClick = (partType: keyof typeof PART_TYPES, index: number) => {
    if (isComplete || isFailed) return;

    const expectedPart = requiredParts[currentStep];
    
    if (partType === expectedPart.type) {
      // Correct part
      playSound('success');
      setRequiredParts(prev => 
        prev.map((p, i) => i === currentStep ? { ...p, placed: true } : p)
      );
      setAvailableParts(prev => prev.filter((_, i) => i !== index));
      setScore(prev => prev + 10);
      setCurrentStep(prev => prev + 1);
      setMessage("Correct!");

      // Check completion
      if (currentStep + 1 >= requiredParts.length) {
        const timeBonus = Math.floor(timeLeft * 2);
        const mistakePenalty = mistakes * 5;
        const finalScore = Math.max(0, 100 - mistakePenalty + Math.min(timeBonus, 20));
        
        let earnedStars = 1;
        if (finalScore >= level.starThresholds[0]) earnedStars = 3;
        else if (finalScore >= level.starThresholds[1]) earnedStars = 2;

        setStars(earnedStars);
        setScore(finalScore);
        setIsComplete(true);
        setMessage("Assembly Complete!");
        playSound('levelComplete');
        completeLevel(currentLevel, earnedStars);
      }
    } else {
      // Wrong part
      playSound('error');
      setMistakes(prev => prev + 1);
      setMessage(`Wrong! Need ${PART_TYPES[expectedPart.type].name}`);
      
      if (mistakes >= 4) {
        setIsFailed(true);
        setMessage("Too many mistakes!");
        playSound('gameOver');
      }
    }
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
          gameTitle="Factory Assembly"
          gameIcon={<Factory className="w-10 h-10" />}
          levels={levels}
          progress={progress}
          colorClass="mechanical"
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
            <h1 className="text-sm sm:text-xl font-bold text-mechanical">Level {level.id}: {level.name}</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">{level.description}</p>
          </div>
          <Button 
            variant="outline" 
            onClick={initLevel} 
            className="gap-1 sm:gap-2 border-mechanical text-mechanical hover:bg-mechanical hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        <div className="bg-card rounded-xl p-6 border border-mechanical/20">
          {/* Stats */}
          <div className="flex justify-between mb-4 text-sm">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-mechanical" />
                <span className="font-bold">{score} pts</span>
              </div>
              <span className="text-muted-foreground">
                Step: {currentStep + 1}/{requiredParts.length}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className={`font-bold ${timeLeft <= 10 ? "text-destructive" : "text-muted-foreground"}`}>
                ⏱️ {timeLeft}s
              </span>
              <span className="text-destructive font-medium">
                ❌ {mistakes}/5
              </span>
            </div>
          </div>

          {/* Assembly Line */}
          <div className="bg-stem-purple/10 rounded-lg p-4 mb-4">
            <p className="text-sm font-medium text-muted-foreground mb-3">Assembly Line:</p>
            <div className="flex gap-2 flex-wrap justify-center">
              {requiredParts.map((part, index) => (
                <div
                  key={part.id}
                  className={`w-14 h-14 rounded-lg border-2 flex items-center justify-center text-2xl transition-all ${
                    part.placed
                      ? "bg-mechanical/20 border-mechanical"
                      : index === currentStep
                        ? "bg-energy/20 border-energy animate-pulse"
                        : "bg-muted border-muted-foreground/20"
                  }`}
                >
                  {part.placed ? PART_TYPES[part.type].emoji : index === currentStep ? "❓" : "⬜"}
                </div>
              ))}
            </div>
          </div>

          {/* Current Part Needed */}
          {!isComplete && !isFailed && (
            <div className="text-center mb-4 py-2 bg-energy/10 rounded-lg">
              <p className="font-medium text-energy">
                Next: {PART_TYPES[requiredParts[currentStep]?.type]?.name || "Complete!"}
                <span className="text-2xl ml-2">{PART_TYPES[requiredParts[currentStep]?.type]?.emoji}</span>
              </p>
            </div>
          )}

          {/* Available Parts */}
          <div className="bg-secondary/30 rounded-lg p-4 mb-4">
            <p className="text-sm font-medium text-muted-foreground mb-3">Available Parts (click the correct one):</p>
            <div className="flex gap-3 flex-wrap justify-center">
              {availableParts.map((partType, index) => (
                <button
                  key={index}
                  onClick={() => handlePartClick(partType, index)}
                  disabled={isComplete || isFailed}
                  className="w-16 h-16 rounded-xl bg-card border-2 border-border hover:border-mechanical hover:scale-110 transition-all flex flex-col items-center justify-center gap-1 disabled:opacity-50"
                >
                  <span className="text-2xl">{PART_TYPES[partType].emoji}</span>
                  <span className="text-xs font-medium text-muted-foreground">{PART_TYPES[partType].name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          {message && (
            <div className={`text-center py-2 px-4 rounded-lg mb-4 ${
              message.includes("Correct") || message.includes("Complete") 
                ? "bg-energy/20 text-energy" 
                : "bg-destructive/20 text-destructive"
            }`}>
              <p className="font-bold">{message}</p>
            </div>
          )}

          {/* Complete/Failed Overlay */}
          {(isComplete || isFailed) && (
            <div className="p-6 bg-card rounded-xl border border-mechanical/20 text-center">
              <p className={`text-2xl font-bold mb-4 ${isComplete ? "text-energy" : "text-destructive"}`}>
                {isComplete ? "🎉 Assembly Complete!" : "❌ Assembly Failed!"}
              </p>
              
              {isComplete && (
                <div className="flex justify-center gap-1 mb-4">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                    />
                  ))}
                </div>
              )}
              
              <p className="text-muted-foreground mb-4">Score: {score} points</p>
              
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={handleRetry} className="border-mechanical text-mechanical hover:bg-mechanical hover:text-white">
                  Try Again
                </Button>
                {isComplete && (
                  <Button 
                    onClick={handleNextLevel} 
                    className="bg-mechanical hover:bg-mechanical/90 gap-2"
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

          <p className="text-center text-muted-foreground mt-4 text-sm">
            Click parts in the correct assembly order!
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

export default FactoryAssembly;

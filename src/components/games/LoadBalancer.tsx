import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, RotateCcw, Trophy, Scale, Star, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface Level {
  id: number;
  name: string;
  description: string;
  beamCount: number;
  targetLoad: number;
  weights: number[];
  starThresholds: [number, number, number]; // Moves for 3, 2, 1 star
}

const GAME_ID = "load-balancer";

const createLevels = (): Level[] => {
  return [
    { id: 1, name: "Two Beams", description: "Balance 2 beams equally", beamCount: 2, targetLoad: 10, weights: [5, 5, 4, 6], starThresholds: [4, 5, 6] },
    { id: 2, name: "Simple Split", description: "Distribute to 2 beams", beamCount: 2, targetLoad: 12, weights: [6, 4, 5, 3, 6], starThresholds: [5, 6, 8] },
    { id: 3, name: "Three Way", description: "Balance 3 beams", beamCount: 3, targetLoad: 9, weights: [3, 3, 3, 4, 5, 9], starThresholds: [6, 7, 9] },
    { id: 4, name: "Equal Parts", description: "Make all beams equal", beamCount: 3, targetLoad: 15, weights: [5, 5, 5, 4, 6, 3, 7, 10], starThresholds: [8, 10, 12] },
    { id: 5, name: "Four Corners", description: "Balance 4 beams", beamCount: 4, targetLoad: 10, weights: [4, 4, 3, 3, 2, 2, 5, 5, 6, 6], starThresholds: [10, 12, 14] },
    { id: 6, name: "Heavy Lifting", description: "Handle big weights", beamCount: 3, targetLoad: 24, weights: [8, 8, 8, 6, 6, 6, 10, 10, 10], starThresholds: [9, 11, 13] },
    { id: 7, name: "Precision", description: "Exact balance needed", beamCount: 4, targetLoad: 12, weights: [3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5], starThresholds: [12, 14, 17] },
    { id: 8, name: "Five Beams", description: "Distribute across 5", beamCount: 5, targetLoad: 10, weights: [2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5], starThresholds: [16, 18, 21] },
    { id: 9, name: "Odd Numbers", description: "Handle odd weights", beamCount: 4, targetLoad: 15, weights: [1, 1, 3, 3, 5, 5, 5, 5, 7, 7, 9, 9], starThresholds: [12, 14, 17] },
    { id: 10, name: "Expert Split", description: "Complex distribution", beamCount: 5, targetLoad: 15, weights: [3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7], starThresholds: [15, 18, 22] },
    { id: 11, name: "Mixed Loads", description: "Various weights", beamCount: 4, targetLoad: 20, weights: [2, 4, 6, 8, 10, 5, 7, 9, 11, 4, 6, 8], starThresholds: [12, 14, 17] },
    { id: 12, name: "Six Beams", description: "Maximum distribution", beamCount: 6, targetLoad: 12, weights: [3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5], starThresholds: [18, 21, 25] },
    { id: 13, name: "Challenge", description: "Tricky balance", beamCount: 5, targetLoad: 18, weights: [3, 6, 9, 2, 4, 8, 5, 7, 1, 9, 6, 3, 8, 4, 5, 10], starThresholds: [16, 19, 23] },
    { id: 14, name: "Master Load", description: "Advanced balancing", beamCount: 6, targetLoad: 15, weights: [2, 3, 4, 5, 6, 7, 2, 3, 4, 5, 6, 7, 3, 4, 5, 6, 7, 11], starThresholds: [18, 21, 26] },
    { id: 15, name: "Ultimate Balance", description: "The final test", beamCount: 6, targetLoad: 20, weights: [2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 3, 4, 5, 6, 7, 8, 9, 10, 6, 6], starThresholds: [20, 24, 28] },
  ];
};

const levels = createLevels();

const LoadBalancer = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [beams, setBeams] = useState<number[]>([]);
  const [availableWeights, setAvailableWeights] = useState<number[]>([]);
  const [selectedWeight, setSelectedWeight] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [balanced, setBalanced] = useState(false);
  const [stars, setStars] = useState(0);

  const level = levels[currentLevel];

  const initLevel = useCallback(() => {
    setBeams(Array(level.beamCount).fill(0));
    setAvailableWeights([...level.weights].sort(() => Math.random() - 0.5));
    setSelectedWeight(null);
    setMoves(0);
    setBalanced(false);
    setStars(0);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      initLevel();
    }
  }, [showLevelSelect, currentLevel, initLevel]);

  useEffect(() => {
    if (beams.length === 0 || availableWeights.length > 0) return;
    
    const allEqual = beams.every(b => b === level.targetLoad);
    if (allEqual) {
      setBalanced(true);
      playSound('levelComplete');
      
      let earnedStars = 1;
      if (moves <= level.starThresholds[0]) earnedStars = 3;
      else if (moves <= level.starThresholds[1]) earnedStars = 2;
      
      setStars(earnedStars);
      if (earnedStars >= 2) playSound('star');
      completeLevel(currentLevel, earnedStars);
    }
  }, [beams, availableWeights, level, moves, currentLevel, completeLevel, playSound]);

  const handleWeightClick = (weight: number, index: number) => {
    if (balanced) return;
    playSound('click');
    setSelectedWeight(index);
  };

  const handleBeamClick = (beamIndex: number) => {
    if (balanced || selectedWeight === null) return;
    
    const weight = availableWeights[selectedWeight];
    playSound('drop');
    
    setBeams(prev => {
      const newBeams = [...prev];
      newBeams[beamIndex] += weight;
      return newBeams;
    });
    
    setAvailableWeights(prev => prev.filter((_, i) => i !== selectedWeight));
    setSelectedWeight(null);
    setMoves(m => m + 1);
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
    initLevel();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  const getBeamColor = (beamLoad: number) => {
    if (beamLoad === level.targetLoad) return "bg-white border-2 border-energy text-energy ring-2 ring-energy ring-offset-2";
    if (beamLoad > level.targetLoad) return "bg-destructive/20 border-2 border-destructive text-destructive";
    return "bg-white border-2 border-civil/50 text-civil";
  };

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Load Balancer"
          gameIcon={<Scale className="w-10 h-10" />}
          levels={levels}
          progress={progress}
          colorClass="civil"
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
      <div className="container mx-auto max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <Button 
            onClick={() => setShowLevelSelect(true)} 
            className="gap-1 sm:gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="text-center flex-1 mx-2">
            <h1 className="text-sm sm:text-xl font-bold text-civil">Level {level.id}: {level.name}</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">{level.description}</p>
          </div>
          <Button 
            variant="outline" 
            onClick={initLevel} 
            className="gap-1 sm:gap-2 border-civil text-civil hover:bg-civil hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        <div className="bg-card rounded-xl p-6 border border-civil/20">
          <div className="flex justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-civil" />
                <span className="font-bold">Target: {level.targetLoad} per beam</span>
              </div>
            </div>
            <span className="text-muted-foreground">Moves: {moves}</span>
          </div>

          {/* Beams */}
          <div className="flex flex-wrap gap-4 justify-center mb-6">
            {beams.map((load, index) => (
              <button
                key={index}
                onClick={() => handleBeamClick(index)}
                disabled={balanced || selectedWeight === null}
                className={`p-4 rounded-xl border-2 transition-all min-w-[80px] ${
                  selectedWeight !== null && !balanced
                    ? "border-civil cursor-pointer hover:scale-105"
                    : "border-border"
                } ${getBeamColor(load)}`}
              >
                <div className="text-center relative">
                  {load === level.targetLoad && (
                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-energy rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <Scale className="w-6 h-6 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{load}</p>
                  <p className="text-xs opacity-70">Beam {index + 1}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Target indicator */}
          <div className="text-center mb-4 py-2 bg-white rounded-lg border border-civil/30">
            <p className="text-sm text-foreground">
              Each beam needs exactly <span className="font-bold text-civil">{level.targetLoad}</span> units
            </p>
          </div>

          {/* Available weights */}
          <div className="bg-white rounded-lg p-4 mb-4 border border-civil/30">
            <p className="text-sm font-medium text-foreground mb-3">
              Available Weights (click to select, then click a beam):
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {availableWeights.map((weight, idx) => (
                <button
                  key={idx}
                  onClick={() => handleWeightClick(weight, idx)}
                  disabled={balanced}
                  className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold transition-all ${
                    selectedWeight === idx 
                      ? "bg-civil text-white scale-110 ring-2 ring-civil ring-offset-2" 
                      : "bg-white text-civil hover:bg-civil/10 border border-civil/30"
                  }`}
                >
                  {weight}
                </button>
              ))}
            </div>
          </div>

          {/* Instructions */}
          {availableWeights.length > 0 && !balanced && (
            <p className="text-center text-muted-foreground text-sm">
              {selectedWeight !== null 
                ? "Now click a beam to place the weight" 
                : "Select a weight to place it on a beam"}
            </p>
          )}

          {/* Win state */}
          {balanced && (
            <div className="p-4 bg-energy/20 rounded-lg text-center">
              <p className="text-xl font-bold text-energy mb-2">Perfectly Balanced!</p>
              <div className="flex justify-center gap-1 mb-3">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                  />
                ))}
              </div>
              <p className="text-muted-foreground mb-3">Completed in {moves} moves</p>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={handleReplay} className="border-civil text-civil hover:bg-civil hover:text-white">
                  Replay
                </Button>
                <Button 
                  onClick={handleNextLevel} 
                  className="bg-civil hover:bg-civil/90 text-white gap-2"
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

export default LoadBalancer;

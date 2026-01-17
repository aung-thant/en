import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, RotateCcw, Trophy, Layers, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface Block {
  id: number;
  width: number;
  x: number;
}

interface Level {
  id: number;
  name: string;
  description: string;
  baseWidth: number;
  speed: number;
  targetFloors: number;
  bonusScore: number;
  windEffect?: number;
  shrinkRate?: number;
  starThresholds: [number, number, number]; // Score needed for 3, 2, 1 star
}

const levels: Level[] = [
  { id: 1, name: "Foundation", description: "Build 5 floors", baseWidth: 200, speed: 2, targetFloors: 5, bonusScore: 100, starThresholds: [400, 300, 200] },
  { id: 2, name: "Steady Builder", description: "Build 5 floors faster", baseWidth: 190, speed: 2.3, targetFloors: 5, bonusScore: 110, starThresholds: [420, 320, 220] },
  { id: 3, name: "Quick Hands", description: "Build 6 floors", baseWidth: 180, speed: 2.5, targetFloors: 6, bonusScore: 120, starThresholds: [480, 380, 260] },
  { id: 4, name: "Precision", description: "Build 6 floors with smaller base", baseWidth: 170, speed: 2.5, targetFloors: 6, bonusScore: 140, starThresholds: [500, 400, 280] },
  { id: 5, name: "Windy Day", description: "Build with light wind!", baseWidth: 180, speed: 2.5, targetFloors: 6, bonusScore: 160, windEffect: 0.3, starThresholds: [520, 400, 300] },
  { id: 6, name: "Tower Rise", description: "Build 7 floors", baseWidth: 175, speed: 2.8, targetFloors: 7, bonusScore: 180, starThresholds: [580, 460, 340] },
  { id: 7, name: "Speed Builder", description: "Fast moving blocks", baseWidth: 170, speed: 3, targetFloors: 7, bonusScore: 200, starThresholds: [600, 480, 360] },
  { id: 8, name: "Gusty Heights", description: "Moderate winds", baseWidth: 175, speed: 2.8, targetFloors: 7, bonusScore: 220, windEffect: 0.5, starThresholds: [620, 500, 380] },
  { id: 9, name: "Shrinking Tower", description: "Blocks shrink faster", baseWidth: 180, speed: 3, targetFloors: 7, bonusScore: 240, shrinkRate: 1.1, starThresholds: [640, 520, 400] },
  { id: 10, name: "High Rise", description: "Build 8 floors", baseWidth: 170, speed: 3.2, targetFloors: 8, bonusScore: 260, starThresholds: [700, 560, 420] },
  { id: 11, name: "Wind & Shrink", description: "Combined challenge", baseWidth: 170, speed: 3, targetFloors: 8, bonusScore: 280, windEffect: 0.4, shrinkRate: 1.05, starThresholds: [720, 580, 440] },
  { id: 12, name: "Skyscraper", description: "Build 8 floors fast", baseWidth: 165, speed: 3.5, targetFloors: 8, bonusScore: 300, starThresholds: [760, 600, 460] },
  { id: 13, name: "Storm Builder", description: "Strong winds", baseWidth: 170, speed: 3.2, targetFloors: 8, bonusScore: 320, windEffect: 0.8, starThresholds: [780, 620, 480] },
  { id: 14, name: "Marathon", description: "Build 9 floors!", baseWidth: 165, speed: 3.5, targetFloors: 9, bonusScore: 350, shrinkRate: 1.1, starThresholds: [850, 680, 520] },
  { id: 15, name: "Master Builder", description: "The ultimate challenge", baseWidth: 160, speed: 3.8, targetFloors: 10, bonusScore: 400, windEffect: 0.6, shrinkRate: 1.05, starThresholds: [950, 760, 580] },
];

const GAME_ID = "structure-stack";

const StructureStack = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  // Persist UI state in case the page refreshes / component remounts mid-level.
  const UI_STATE_KEY = `${GAME_ID}_ui_state`;
  const readUIState = () => {
    try {
      const raw = sessionStorage.getItem(UI_STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.showLevelSelect !== "boolean") return null;
      if (typeof parsed?.currentLevel !== "number") return null;
      return parsed as { showLevelSelect: boolean; currentLevel: number };
    } catch {
      return null;
    }
  };

  const initialUI = readUIState();

  const [showLevelSelect, setShowLevelSelect] = useState(initialUI?.showLevelSelect ?? true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(initialUI?.currentLevel ?? 0);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [currentBlock, setCurrentBlock] = useState<Block | null>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [levelComplete, setLevelComplete] = useState(false);
  const [direction, setDirection] = useState(1);
  const [speed, setSpeed] = useState(3);
  const [stars, setStars] = useState(0);

  useEffect(() => {
    try {
      sessionStorage.setItem(UI_STATE_KEY, JSON.stringify({ showLevelSelect, currentLevel }));
    } catch {
      // ignore storage failures
    }
  }, [showLevelSelect, currentLevel]);

  const level = levels[currentLevel];
  const BLOCK_HEIGHT = 25;

  const startGame = useCallback(() => {
    setBlocks([{ id: 0, width: level.baseWidth, x: 150 }]);
    setCurrentBlock({ id: 1, width: level.baseWidth, x: 0 });
    setScore(0);
    setGameOver(false);
    setLevelComplete(false);
    setDirection(1);
    setSpeed(level.speed);
    setStars(0);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      startGame();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLevelSelect, currentLevel]);

  useEffect(() => {
    if (!currentBlock || gameOver || levelComplete || showLevelSelect) return;

    const interval = setInterval(() => {
      setCurrentBlock(prev => {
        if (!prev) return null;
        
        let newX = prev.x + direction * speed;
        const windOffset = level.windEffect ? Math.sin(Date.now() / 500) * level.windEffect : 0;
        newX += windOffset;
        
        if (newX <= 0 || newX >= 500 - prev.width) {
          setDirection(d => -d);
        }
        return { ...prev, x: Math.max(0, Math.min(500 - prev.width, newX)) };
      });
    }, 16);

    return () => clearInterval(interval);
  }, [currentBlock, direction, speed, gameOver, levelComplete, level.windEffect, showLevelSelect]);

  const dropBlock = () => {
    if (!currentBlock || gameOver || levelComplete) return;

    const lastBlock = blocks[blocks.length - 1];
    const overlap = Math.min(lastBlock.x + lastBlock.width, currentBlock.x + currentBlock.width) - 
                    Math.max(lastBlock.x, currentBlock.x);

    if (overlap <= 0) {
      setGameOver(true);
      playSound('gameOver');
      return;
    }
    
    playSound('drop');

    const shrinkMultiplier = level.shrinkRate || 1;
    const newWidth = Math.max(overlap * (1 / shrinkMultiplier), 20);
    const newX = Math.max(lastBlock.x, currentBlock.x);

    setBlocks(prev => [...prev, { id: currentBlock.id, width: newWidth, x: newX }]);
    const overlapBonus = Math.floor(overlap);
    setScore(prev => prev + overlapBonus);
    setSpeed(prev => Math.min(prev + 0.15, 8));

    // Check for level completion
    if (blocks.length + 1 >= level.targetFloors) {
      const finalScore = score + overlapBonus + level.bonusScore;
      setScore(finalScore);
      setLevelComplete(true);
      
      let earnedStars = 1;
      if (finalScore >= level.starThresholds[0]) earnedStars = 3;
      else if (finalScore >= level.starThresholds[1]) earnedStars = 2;
      
      setStars(earnedStars);
      playSound('levelComplete');
      if (earnedStars >= 2) playSound('star');
      completeLevel(currentLevel, earnedStars);
    } else {
      setCurrentBlock({ id: currentBlock.id + 1, width: newWidth, x: 0 });
    }
  };

  const handleNextLevel = () => {
    playSound('click');
    if (currentLevel < levels.length - 1) {
      setCurrentLevel(prev => prev + 1);
      startGame();
    } else {
      setShowCertificate(true);
    }
  };

  const handleReplay = () => {
    playSound('click');
    startGame();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Structure Stack"
          gameIcon={<Layers className="w-10 h-10" />}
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
            <h1 className="text-sm sm:text-xl font-bold text-civil">Level {level.id}: {level.name}</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">{level.description}</p>
          </div>
          <Button 
            variant="outline" 
            onClick={startGame} 
            className="gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        <div className="bg-card rounded-xl p-6 border border-civil/20">
          <div className="flex justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-civil" />
              <span className="font-bold">Score: {score}</span>
            </div>
            <span className="text-muted-foreground">
              Floors: {blocks.length} / {level.targetFloors}
            </span>
          </div>

          {level.windEffect && (
            <div className="text-center text-sm text-civil mb-2">
              🌬️ Wind Active!
            </div>
          )}

          <div 
            className="relative bg-white rounded-lg overflow-hidden cursor-pointer border border-civil/30"
            style={{ width: 500, height: 400 }}
            onClick={dropBlock}
          >
            {/* Stacked blocks */}
            {blocks.map((block, index) => (
              <div
                key={block.id}
                className="absolute bg-civil"
                style={{
                  width: block.width,
                  height: BLOCK_HEIGHT,
                  left: block.x,
                  bottom: index * BLOCK_HEIGHT,
                }}
              />
            ))}

            {/* Moving block */}
            {currentBlock && !gameOver && !levelComplete && (
              <div
                className="absolute bg-civil/70 border-2 border-civil"
                style={{
                  width: currentBlock.width,
                  height: BLOCK_HEIGHT,
                  left: currentBlock.x,
                  bottom: blocks.length * BLOCK_HEIGHT,
                }}
              />
            )}

            {/* Game Over */}
            {gameOver && (
              <div className="absolute inset-0 bg-background/80 flex flex-col items-center justify-center">
                <p className="text-2xl font-bold text-civil mb-2">Game Over!</p>
                <p className="text-muted-foreground mb-4">Score: {score}</p>
                <Button onClick={startGame} className="bg-civil hover:bg-civil/90">
                  Try Again
                </Button>
              </div>
            )}

            {/* Level Complete */}
            {levelComplete && (
              <div className="absolute inset-0 bg-background/90 flex flex-col items-center justify-center">
                <p className="text-2xl font-bold text-civil mb-2">Level Complete!</p>
                <div className="flex gap-1 mb-4">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                    />
                  ))}
                </div>
                <p className="text-muted-foreground mb-4">Final Score: {score}</p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleReplay}>
                    Replay
                  </Button>
                  <Button onClick={handleNextLevel} className="bg-civil hover:bg-civil/90 gap-2">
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

          <p className="text-center text-muted-foreground mt-4">
            Click to drop blocks and build {level.targetFloors} floors!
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

export default StructureStack;

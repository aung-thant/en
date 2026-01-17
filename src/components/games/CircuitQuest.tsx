import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Zap, RotateCcw, Star, ChevronRight, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface Card {
  id: number;
  symbol: string;
  name: string;
  description: string;
  isFlipped: boolean;
  isMatched: boolean;
}

interface Level {
  id: number;
  name: string;
  description: string;
  pairs: number;
  gridCols: number;
  peekTime: number;
  starThresholds: [number, number, number];
}

const GAME_ID = "circuit-quest";

const symbols = [
  { symbol: "💡", name: "LED", description: "Light Emitting Diode" },
  { symbol: "🔌", name: "Plug", description: "Power connector" },
  { symbol: "🔋", name: "Battery", description: "Energy storage device" },
  { symbol: "📡", name: "Antenna", description: "Signal transmitter/receiver" },
  { symbol: "⚙️", name: "Motor", description: "Converts electrical to mechanical energy" },
  { symbol: "🎛️", name: "Switch", description: "Controls circuit flow" },
  { symbol: "📱", name: "Chip", description: "Integrated circuit" },
  { symbol: "🔊", name: "Speaker", description: "Audio output device" },
  { symbol: "🎤", name: "Microphone", description: "Audio input device" },
  { symbol: "🌡️", name: "Thermometer", description: "Measures heat levels" },
  { symbol: "📶", name: "WiFi", description: "Wireless communication" },
  { symbol: "⚡", name: "Capacitor", description: "Stores electrical energy" },
];

const createLevels = (): Level[] => [
  { id: 1, name: "First Circuit", description: "Match 3 pairs", pairs: 3, gridCols: 3, peekTime: 3, starThresholds: [6, 9, 12] },
  { id: 2, name: "Basic Wiring", description: "Match 3 pairs", pairs: 3, gridCols: 3, peekTime: 3, starThresholds: [6, 9, 12] },
  { id: 3, name: "Power Up", description: "Match 4 pairs", pairs: 4, gridCols: 4, peekTime: 3, starThresholds: [8, 12, 16] },
  { id: 4, name: "Circuit Board", description: "Match 4 pairs", pairs: 4, gridCols: 4, peekTime: 2, starThresholds: [8, 12, 16] },
  { id: 5, name: "LED Array", description: "Match 5 pairs", pairs: 5, gridCols: 5, peekTime: 2, starThresholds: [10, 15, 20] },
  { id: 6, name: "Component Mix", description: "Match 5 pairs", pairs: 5, gridCols: 5, peekTime: 2, starThresholds: [10, 15, 20] },
  { id: 7, name: "Memory Test", description: "Match 6 pairs", pairs: 6, gridCols: 4, peekTime: 2, starThresholds: [12, 18, 24] },
  { id: 8, name: "Quick Flash", description: "Match 6 pairs", pairs: 6, gridCols: 4, peekTime: 2, starThresholds: [12, 18, 24] },
  { id: 9, name: "Sensor Array", description: "Match 8 pairs", pairs: 8, gridCols: 4, peekTime: 2, starThresholds: [16, 24, 32] },
  { id: 10, name: "Full Grid", description: "Match 8 pairs", pairs: 8, gridCols: 4, peekTime: 2, starThresholds: [16, 24, 32] },
  { id: 11, name: "Expert Mode", description: "Match 9 pairs", pairs: 9, gridCols: 6, peekTime: 2, starThresholds: [18, 27, 36] },
  { id: 12, name: "Circuit Master", description: "Match 9 pairs", pairs: 9, gridCols: 6, peekTime: 1, starThresholds: [18, 27, 36] },
  { id: 13, name: "Speed Round", description: "Match 10 pairs", pairs: 10, gridCols: 5, peekTime: 1, starThresholds: [20, 30, 40] },
  { id: 14, name: "Final Test", description: "Match 10 pairs", pairs: 10, gridCols: 5, peekTime: 1, starThresholds: [20, 30, 40] },
  { id: 15, name: "Master Engineer", description: "Match 12 pairs", pairs: 12, gridCols: 6, peekTime: 1, starThresholds: [24, 36, 48] },
];

const levels = createLevels();

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const CircuitQuest = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedCards, setFlippedCards] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [stars, setStars] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [showTooltip, setShowTooltip] = useState<{ name: string; description: string } | null>(null);

  const level = levels[currentLevel];

  const initializeGame = useCallback(() => {
    const selectedSymbols = shuffleArray(symbols).slice(0, level.pairs);
    const duplicatedSymbols = [...selectedSymbols, ...selectedSymbols];
    const shuffledCards = shuffleArray(duplicatedSymbols).map((item, index) => ({
      id: index,
      symbol: item.symbol,
      name: item.name,
      description: item.description,
      isFlipped: false,
      isMatched: false,
    }));
    setCards(shuffledCards);
    setFlippedCards([]);
    setMoves(0);
    setStars(0);
    setIsComplete(false);
    setShowTooltip(null);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      initializeGame();
    }
  }, [showLevelSelect, currentLevel, initializeGame]);

  useEffect(() => {
    // Prevent auto-win on empty cards or if already complete
    if (cards.length === 0 || isComplete) return;
    
    if (cards.every((card) => card.isMatched)) {
      let earnedStars = 1;
      if (moves <= level.starThresholds[0]) earnedStars = 3;
      else if (moves <= level.starThresholds[1]) earnedStars = 2;
      
      setStars(earnedStars);
      setIsComplete(true);
      playSound('levelComplete');
      if (earnedStars >= 2) playSound('star');
      completeLevel(currentLevel, earnedStars);
    }
  }, [cards, moves, level.starThresholds, currentLevel, completeLevel, playSound, isComplete]);

  const handleCardClick = (cardId: number) => {
    const card = cards.find((c) => c.id === cardId);
    if (!card || card.isFlipped || card.isMatched || flippedCards.length >= 2 || isComplete) {
      return;
    }

    playSound('click');
    const newCards = cards.map((c) =>
      c.id === cardId ? { ...c, isFlipped: true } : c
    );
    setCards(newCards);

    const newFlippedCards = [...flippedCards, cardId];
    setFlippedCards(newFlippedCards);

    if (newFlippedCards.length === 2) {
      setMoves((prev) => prev + 1);
      const [firstId, secondId] = newFlippedCards;
      const firstCard = newCards.find((c) => c.id === firstId);
      const secondCard = newCards.find((c) => c.id === secondId);

      if (firstCard && secondCard && firstCard.symbol === secondCard.symbol) {
        playSound('collect');
        setShowTooltip({ name: firstCard.name, description: firstCard.description });
        setTimeout(() => setShowTooltip(null), 2000);
        
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, isMatched: true }
                : c
            )
          );
          setFlippedCards([]);
        }, 500);
      } else {
        playSound('error');
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, isFlipped: false }
                : c
            )
          );
          setFlippedCards([]);
        }, 1000);
      }
    }
  };

  const handleNextLevel = () => {
    playSound('click');
    if (currentLevel < levels.length - 1) {
      setCurrentLevel((prev) => prev + 1);
    } else {
      setShowCertificate(true);
    }
  };

  const handleReplay = () => {
    playSound('click');
    initializeGame();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Circuit Quest"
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

  const gridRows = Math.ceil((level.pairs * 2) / level.gridCols);

  return (
    <div className="min-h-screen bg-gradient-to-b from-muted to-background p-4">
      <div className="container mx-auto max-w-2xl">
        {/* Header */}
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
            onClick={initializeGame} 
            className="gap-1 sm:gap-2 border-electrical text-electrical hover:bg-electrical hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        {/* Stats */}
        <div className="flex justify-center gap-6 mb-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-xl border border-border">
            <Zap className="w-5 h-5 text-electrical" />
            <span className="font-semibold">
              {cards.filter((c) => c.isMatched).length / 2} / {level.pairs} pairs
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-xl border border-border">
            <span className="text-muted-foreground">Moves:</span>
            <span className="font-semibold">{moves}</span>
          </div>
        </div>

        {/* Educational Tooltip */}
        {showTooltip && (
          <div className="mb-4 p-3 bg-electrical/20 rounded-lg text-center animate-fade-in">
            <p className="font-semibold text-electrical">{showTooltip.name}</p>
            <p className="text-sm text-muted-foreground">{showTooltip.description}</p>
          </div>
        )}

        {/* Game Board */}
        <div className="bg-card rounded-xl p-4 border border-electrical/20">
          <div
            className="grid gap-2 justify-center"
            style={{
              gridTemplateColumns: `repeat(${level.gridCols}, minmax(0, 1fr))`,
            }}
          >
            {cards.map((card) => (
              <button
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                disabled={card.isMatched || isComplete}
                className={`aspect-square rounded-lg text-3xl md:text-4xl flex items-center justify-center transition-all duration-300 transform ${
                  card.isFlipped || card.isMatched
                    ? "bg-electrical/20 scale-100"
                    : "bg-muted hover:bg-muted/80 hover:scale-105"
                } ${card.isMatched ? "opacity-50" : ""}`}
                style={{ minHeight: "60px" }}
              >
                {card.isFlipped || card.isMatched ? (
                  <span className="animate-scale-in">{card.symbol}</span>
                ) : (
                  <span className="text-electrical/30">?</span>
                )}
              </button>
            ))}
          </div>

          {/* Win State */}
          {isComplete && (
            <div className="mt-4 p-4 bg-energy/20 rounded-lg text-center">
              <p className="text-xl font-bold text-energy mb-2">Level Complete!</p>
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
                <Button 
                  variant="outline" 
                  onClick={handleReplay} 
                  className="border-electrical text-electrical hover:bg-electrical hover:text-white"
                >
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
            <p className="text-center text-muted-foreground mt-4">
              Match the circuit components!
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

export default CircuitQuest;

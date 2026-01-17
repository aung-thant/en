import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, RotateCcw, Trophy, Zap, Home, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

interface Cell {
  type: "empty" | "source" | "building" | "wire" | "obstacle";
  powered: boolean;
}

interface Level {
  id: number;
  name: string;
  description: string;
  gridSize: number;
  buildings: { row: number; col: number }[];
  obstacles: { row: number; col: number }[];
  sourcePos: { row: number; col: number };
  wireCount: number;
  starThresholds: [number, number, number];
}

const GAME_ID = "power-grid";

const createLevels = (): Level[] => {
  return [
    { id: 1, name: "First Light", description: "Power 1 building", gridSize: 4, buildings: [{ row: 2, col: 2 }], obstacles: [], sourcePos: { row: 0, col: 0 }, wireCount: 5, starThresholds: [3, 4, 6] },
    { id: 2, name: "Two Houses", description: "Power 2 buildings", gridSize: 4, buildings: [{ row: 1, col: 3 }, { row: 3, col: 1 }], obstacles: [], sourcePos: { row: 0, col: 0 }, wireCount: 8, starThresholds: [5, 7, 10] },
    { id: 3, name: "Obstacle", description: "Work around walls", gridSize: 5, buildings: [{ row: 2, col: 4 }], obstacles: [{ row: 1, col: 2 }, { row: 2, col: 2 }], sourcePos: { row: 0, col: 0 }, wireCount: 7, starThresholds: [5, 7, 10] },
    { id: 4, name: "Three Homes", description: "Connect all three", gridSize: 5, buildings: [{ row: 0, col: 4 }, { row: 2, col: 2 }, { row: 4, col: 0 }], obstacles: [], sourcePos: { row: 2, col: 0 }, wireCount: 10, starThresholds: [6, 9, 13] },
    { id: 5, name: "The Wall", description: "Navigate the barrier", gridSize: 5, buildings: [{ row: 2, col: 4 }, { row: 4, col: 4 }], obstacles: [{ row: 0, col: 2 }, { row: 1, col: 2 }, { row: 2, col: 2 }, { row: 3, col: 2 }], sourcePos: { row: 0, col: 0 }, wireCount: 12, starThresholds: [8, 11, 15] },
    { id: 6, name: "Efficiency", description: "Minimal wires", gridSize: 5, buildings: [{ row: 1, col: 1 }, { row: 1, col: 3 }, { row: 3, col: 1 }, { row: 3, col: 3 }], obstacles: [], sourcePos: { row: 2, col: 2 }, wireCount: 8, starThresholds: [4, 6, 9] },
    { id: 7, name: "Corners", description: "Reach all corners", gridSize: 6, buildings: [{ row: 0, col: 5 }, { row: 5, col: 0 }, { row: 5, col: 5 }], obstacles: [], sourcePos: { row: 0, col: 0 }, wireCount: 15, starThresholds: [12, 14, 17] },
    { id: 8, name: "Maze", description: "Navigate the maze", gridSize: 6, buildings: [{ row: 3, col: 5 }], obstacles: [{ row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 3, col: 2 }, { row: 3, col: 3 }, { row: 3, col: 4 }], sourcePos: { row: 0, col: 0 }, wireCount: 12, starThresholds: [8, 11, 15] },
    { id: 9, name: "Five Houses", description: "Power the village", gridSize: 6, buildings: [{ row: 0, col: 3 }, { row: 1, col: 5 }, { row: 3, col: 0 }, { row: 4, col: 4 }, { row: 5, col: 2 }], obstacles: [], sourcePos: { row: 2, col: 2 }, wireCount: 14, starThresholds: [10, 14, 18] },
    { id: 10, name: "Blocked", description: "Limited paths", gridSize: 6, buildings: [{ row: 0, col: 5 }, { row: 5, col: 5 }], obstacles: [{ row: 2, col: 1 }, { row: 2, col: 2 }, { row: 2, col: 3 }, { row: 4, col: 3 }, { row: 4, col: 4 }], sourcePos: { row: 0, col: 0 }, wireCount: 16, starThresholds: [11, 14, 18] },
    { id: 11, name: "City Grid", description: "Urban planning", gridSize: 7, buildings: [{ row: 1, col: 1 }, { row: 1, col: 5 }, { row: 3, col: 3 }, { row: 5, col: 1 }, { row: 5, col: 5 }], obstacles: [], sourcePos: { row: 3, col: 0 }, wireCount: 16, starThresholds: [12, 16, 21] },
    { id: 12, name: "Fortress", description: "Breach the walls", gridSize: 7, buildings: [{ row: 3, col: 3 }], obstacles: [{ row: 2, col: 2 }, { row: 2, col: 4 }, { row: 3, col: 2 }, { row: 3, col: 4 }, { row: 4, col: 2 }, { row: 4, col: 4 }], sourcePos: { row: 0, col: 0 }, wireCount: 10, starThresholds: [6, 8, 11] },
    { id: 13, name: "Sprawl", description: "Large coverage", gridSize: 7, buildings: [{ row: 0, col: 6 }, { row: 2, col: 0 }, { row: 2, col: 4 }, { row: 4, col: 2 }, { row: 6, col: 0 }, { row: 6, col: 6 }], obstacles: [], sourcePos: { row: 3, col: 3 }, wireCount: 20, starThresholds: [14, 18, 24] },
    { id: 14, name: "Expert", description: "Advanced grid", gridSize: 7, buildings: [{ row: 0, col: 3 }, { row: 3, col: 0 }, { row: 3, col: 6 }, { row: 6, col: 3 }], obstacles: [{ row: 1, col: 1 }, { row: 1, col: 5 }, { row: 3, col: 3 }, { row: 5, col: 1 }, { row: 5, col: 5 }], sourcePos: { row: 0, col: 0 }, wireCount: 18, starThresholds: [14, 18, 23] },
    { id: 15, name: "Master Grid", description: "The ultimate challenge", gridSize: 8, buildings: [{ row: 0, col: 7 }, { row: 2, col: 2 }, { row: 2, col: 5 }, { row: 5, col: 2 }, { row: 5, col: 5 }, { row: 7, col: 0 }, { row: 7, col: 7 }], obstacles: [{ row: 3, col: 3 }, { row: 3, col: 4 }, { row: 4, col: 3 }, { row: 4, col: 4 }], sourcePos: { row: 0, col: 0 }, wireCount: 25, starThresholds: [18, 23, 30] },
  ];
};

const levels = createLevels();

const PowerGrid = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [grid, setGrid] = useState<Cell[][]>([]);
  const [wiresUsed, setWiresUsed] = useState(0);
  const [stars, setStars] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const level = levels[currentLevel];

  const generateLevel = useCallback(() => {
    const newGrid: Cell[][] = Array(level.gridSize).fill(null).map(() => 
      Array(level.gridSize).fill(null).map(() => ({ type: "empty" as const, powered: false }))
    );
    
    // Add power source
    newGrid[level.sourcePos.row][level.sourcePos.col] = { type: "source", powered: true };
    
    // Add buildings
    level.buildings.forEach(b => {
      newGrid[b.row][b.col] = { type: "building", powered: false };
    });
    
    // Add obstacles
    level.obstacles.forEach(o => {
      newGrid[o.row][o.col] = { type: "obstacle", powered: false };
    });
    
    setGrid(newGrid);
    setWiresUsed(0);
    setStars(0);
    setIsComplete(false);
  }, [level]);

  useEffect(() => {
    if (!showLevelSelect) {
      generateLevel();
    }
  }, [showLevelSelect, currentLevel, generateLevel]);

  const propagatePower = useCallback((g: Cell[][]): Cell[][] => {
    const newGrid = g.map(r => r.map(c => ({ ...c, powered: c.type === "source" })));
    
    let changed = true;
    while (changed) {
      changed = false;
      for (let y = 0; y < level.gridSize; y++) {
        for (let x = 0; x < level.gridSize; x++) {
          if (newGrid[y][x].powered) continue;
          if (newGrid[y][x].type === "empty" || newGrid[y][x].type === "obstacle") continue;
          
          const neighbors = [
            [y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]
          ];
          
          for (const [ny, nx] of neighbors) {
            if (ny >= 0 && ny < level.gridSize && nx >= 0 && nx < level.gridSize) {
              if (newGrid[ny][nx].powered && newGrid[ny][nx].type !== "obstacle") {
                newGrid[y][x].powered = true;
                changed = true;
                break;
              }
            }
          }
        }
      }
    }
    
    return newGrid;
  }, [level.gridSize]);

  useEffect(() => {
    if (grid.length === 0 || isComplete) return;
    
    const poweredGrid = propagatePower(grid);
    const allPowered = poweredGrid.flat().filter(c => c.type === "building").every(c => c.powered);
    
    if (allPowered && level.buildings.length > 0) {
      setIsComplete(true);
      playSound('levelComplete');
      
      let earnedStars = 1;
      if (wiresUsed <= level.starThresholds[0]) earnedStars = 3;
      else if (wiresUsed <= level.starThresholds[1]) earnedStars = 2;
      
      setStars(earnedStars);
      if (earnedStars >= 2) playSound('star');
      completeLevel(currentLevel, earnedStars);
    }
    
    setGrid(poweredGrid);
  }, [wiresUsed]);

  const placeWire = (row: number, col: number) => {
    if (isComplete) return;
    if (wiresUsed >= level.wireCount) return;
    if (grid[row][col].type !== "empty") return;
    
    playSound('connect');
    setGrid(prev => {
      const newGrid = prev.map(r => r.map(c => ({ ...c })));
      newGrid[row][col] = { type: "wire", powered: false };
      return propagatePower(newGrid);
    });
    setWiresUsed(w => w + 1);
  };

  const removeWire = (row: number, col: number) => {
    if (isComplete) return;
    if (grid[row][col].type !== "wire") return;
    
    playSound('click');
    setGrid(prev => {
      const newGrid = prev.map(r => r.map(c => ({ ...c })));
      newGrid[row][col] = { type: "empty", powered: false };
      return propagatePower(newGrid);
    });
    setWiresUsed(w => w - 1);
  };

  const handleCellClick = (row: number, col: number) => {
    if (grid[row][col].type === "wire") {
      removeWire(row, col);
    } else {
      placeWire(row, col);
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
          gameTitle="Power Grid"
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

  const allPowered = grid.flat().filter(c => c.type === "building").every(c => c.powered);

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
                <span className="font-bold">Buildings: {grid.flat().filter(c => c.type === "building" && c.powered).length}/{level.buildings.length}</span>
              </div>
            </div>
            <span className={`font-medium ${wiresUsed >= level.wireCount ? "text-destructive" : "text-muted-foreground"}`}>
              Wires: {wiresUsed}/{level.wireCount}
            </span>
          </div>

          <div className="flex justify-center mb-4">
            <div 
              className="grid gap-1 bg-secondary/50 p-2 rounded-lg"
              style={{ gridTemplateColumns: `repeat(${level.gridSize}, 44px)` }}
            >
              {grid.map((row, y) =>
                row.map((cell, x) => (
                  <button
                    key={`${y}-${x}`}
                    onClick={() => handleCellClick(y, x)}
                    disabled={cell.type === "source" || cell.type === "building" || cell.type === "obstacle" || isComplete}
                    className={`w-[44px] h-[44px] rounded flex items-center justify-center transition-all ${
                      cell.powered && cell.type !== "obstacle" ? "bg-electrical/30" : "bg-card"
                    } ${cell.type === "empty" && !isComplete ? "hover:bg-electrical/10 cursor-pointer" : ""} ${
                      cell.type === "obstacle" ? "bg-muted" : ""
                    } border border-electrical/20`}
                  >
                    {cell.type === "source" && (
                      <Zap className={`w-5 h-5 ${cell.powered ? "text-electrical" : "text-muted-foreground"}`} />
                    )}
                    {cell.type === "building" && (
                      <Home className={`w-5 h-5 ${cell.powered ? "text-energy" : "text-muted-foreground"}`} />
                    )}
                    {cell.type === "wire" && (
                      <div className={`w-3 h-3 rounded-full ${cell.powered ? "bg-electrical" : "bg-muted-foreground"}`} />
                    )}
                    {cell.type === "obstacle" && (
                      <div className="w-full h-full bg-muted-foreground/20 rounded" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Win state */}
          {isComplete && (
            <div className="p-4 bg-energy/20 rounded-lg text-center">
              <p className="text-xl font-bold text-energy mb-2">All Buildings Powered!</p>
              <div className="flex justify-center gap-1 mb-3">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                  />
                ))}
              </div>
              <p className="text-muted-foreground mb-3">Used {wiresUsed} wires</p>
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
              Click to place/remove wires. Connect all buildings to the power source!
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

export default PowerGrid;

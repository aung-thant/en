import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, RotateCcw, Trophy, Star, ChevronRight, Droplets } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import LevelSelect from "./LevelSelect";
import GameCertificate from "./GameCertificate";

// Pipe types: straight, L-bend, T-junction, cross
// Each pipe has openings in certain directions
// Water flows from source to destination

type Direction = "top" | "right" | "bottom" | "left";
type PipeType = "straight" | "bend" | "tee" | "cross";

interface Pipe {
  type: PipeType;
  rotation: number; // 0, 90, 180, 270 degrees
  hasWater: boolean;
}

interface Position {
  row: number;
  col: number;
}

interface Level {
  id: number;
  name: string;
  description: string;
  gridSize: number;
  starThresholds: [number, number, number];
}

const GAME_ID = "pipeline-puzzle";

// Define pipe openings based on type and rotation
const getPipeOpenings = (type: PipeType, rotation: number): Direction[] => {
  const rotateDir = (dir: Direction, times: number): Direction => {
    const dirs: Direction[] = ["top", "right", "bottom", "left"];
    const idx = dirs.indexOf(dir);
    return dirs[(idx + times) % 4];
  };
  
  const rotations = rotation / 90;
  
  switch (type) {
    case "straight":
      return [rotateDir("top", rotations), rotateDir("bottom", rotations)];
    case "bend":
      return [rotateDir("top", rotations), rotateDir("right", rotations)];
    case "tee":
      return [rotateDir("top", rotations), rotateDir("right", rotations), rotateDir("bottom", rotations)];
    case "cross":
      return ["top", "right", "bottom", "left"];
    default:
      return [];
  }
};

const getOppositeDirection = (dir: Direction): Direction => {
  const opposites: Record<Direction, Direction> = {
    top: "bottom",
    bottom: "top",
    left: "right",
    right: "left"
  };
  return opposites[dir];
};

const getNeighbor = (pos: Position, dir: Direction, gridSize: number): Position | null => {
  const { row, col } = pos;
  switch (dir) {
    case "top": return row > 0 ? { row: row - 1, col } : null;
    case "bottom": return row < gridSize - 1 ? { row: row + 1, col } : null;
    case "left": return col > 0 ? { row, col: col - 1 } : null;
    case "right": return col < gridSize - 1 ? { row, col: col + 1 } : null;
  }
};

// Create levels with increasing difficulty
const createLevels = (): Level[] => {
  return [
    { id: 1, name: "First Flow", description: "Connect the pipes", gridSize: 3, starThresholds: [4, 8, 12] },
    { id: 2, name: "Getting Bigger", description: "Larger grid", gridSize: 3, starThresholds: [5, 10, 15] },
    { id: 3, name: "More Pipes", description: "4x4 grid", gridSize: 4, starThresholds: [6, 12, 18] },
    { id: 4, name: "Twisty Turns", description: "Navigate the maze", gridSize: 4, starThresholds: [8, 14, 22] },
    { id: 5, name: "Complexity", description: "5x5 grid", gridSize: 5, starThresholds: [10, 18, 28] },
    { id: 6, name: "Expert Path", description: "Find the route", gridSize: 5, starThresholds: [12, 20, 32] },
    { id: 7, name: "Master Plumber", description: "6x6 challenge", gridSize: 6, starThresholds: [15, 25, 40] },
    { id: 8, name: "Pipeline Pro", description: "Complex network", gridSize: 6, starThresholds: [18, 30, 45] },
    { id: 9, name: "Water Works", description: "7x7 grid", gridSize: 7, starThresholds: [22, 38, 55] },
    { id: 10, name: "Flow Master", description: "Expert level", gridSize: 7, starThresholds: [25, 42, 60] },
    { id: 11, name: "Pipeline King", description: "8x8 grid", gridSize: 8, starThresholds: [30, 50, 75] },
    { id: 12, name: "Water Emperor", description: "Ultimate challenge", gridSize: 8, starThresholds: [35, 58, 85] },
    { id: 13, name: "Legendary", description: "9x9 grid", gridSize: 9, starThresholds: [40, 68, 100] },
    { id: 14, name: "Mythic Flow", description: "Near impossible", gridSize: 9, starThresholds: [45, 75, 110] },
    { id: 15, name: "Ultimate Master", description: "10x10 finale!", gridSize: 10, starThresholds: [55, 90, 130] },
  ];
};

const levels = createLevels();

const PipelinePuzzle = () => {
  const navigate = useNavigate();
  const { progress, completeLevel, isGameCompleted, maxStars } = useGameProgress(GAME_ID);
  const { playSound } = useGameAudio();

  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [grid, setGrid] = useState<Pipe[][]>([]);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const [stars, setStars] = useState(0);
  const [sourcePos] = useState<Position>({ row: 0, col: 0 });
  const [destPos, setDestPos] = useState<Position>({ row: 0, col: 0 });

  const level = levels[currentLevel];
  const gridSize = level.gridSize;

  // Generate a guaranteed solvable puzzle
  const generateLevel = useCallback(() => {
    const types: PipeType[] = ["straight", "bend", "tee", "cross"];
    
    // First, create a solved path from source to destination
    const dest = { row: gridSize - 1, col: gridSize - 1 };
    setDestPos(dest);
    
    // Create empty grid
    const newGrid: Pipe[][] = [];
    for (let r = 0; r < gridSize; r++) {
      const row: Pipe[] = [];
      for (let c = 0; c < gridSize; c++) {
        row.push({
          type: "cross", // Placeholder
          rotation: 0,
          hasWater: false
        });
      }
      newGrid.push(row);
    }
    
    // Generate a valid path from (0,0) to (gridSize-1, gridSize-1)
    const path: Position[] = [{ row: 0, col: 0 }];
    let current = { row: 0, col: 0 };
    
    while (current.row !== dest.row || current.col !== dest.col) {
      const possibleMoves: Position[] = [];
      
      // Prefer moving towards destination
      if (current.col < dest.col) possibleMoves.push({ row: current.row, col: current.col + 1 });
      if (current.row < dest.row) possibleMoves.push({ row: current.row + 1, col: current.col });
      
      // Add some randomness for variety (but not going backwards)
      if (current.col < dest.col && current.row > 0 && Math.random() < 0.2) {
        possibleMoves.push({ row: current.row - 1, col: current.col });
      }
      if (current.row < dest.row && current.col > 0 && Math.random() < 0.2) {
        possibleMoves.push({ row: current.row, col: current.col - 1 });
      }
      
      // Filter to valid moves not already in path
      const validMoves = possibleMoves.filter(m => 
        m.row >= 0 && m.row < gridSize && 
        m.col >= 0 && m.col < gridSize &&
        !path.some(p => p.row === m.row && p.col === m.col)
      );
      
      if (validMoves.length === 0) {
        // Stuck - just go direct
        if (current.col < dest.col) {
          current = { row: current.row, col: current.col + 1 };
        } else {
          current = { row: current.row + 1, col: current.col };
        }
      } else {
        current = validMoves[Math.floor(Math.random() * validMoves.length)];
      }
      path.push(current);
    }
    
    // Now set pipe types along the path that connect properly
    for (let i = 0; i < path.length; i++) {
      const pos = path[i];
      const prev = i > 0 ? path[i - 1] : null;
      const next = i < path.length - 1 ? path[i + 1] : null;
      
      const openings: string[] = [];
      if (prev) {
        if (prev.row < pos.row) openings.push("top");
        if (prev.row > pos.row) openings.push("bottom");
        if (prev.col < pos.col) openings.push("left");
        if (prev.col > pos.col) openings.push("right");
      }
      if (next) {
        if (next.row < pos.row) openings.push("top");
        if (next.row > pos.row) openings.push("bottom");
        if (next.col < pos.col) openings.push("left");
        if (next.col > pos.col) openings.push("right");
      }
      
      // Find a pipe type and rotation that has these openings
      let foundPipe = false;
      for (const type of ["tee", "cross", "bend", "straight"] as PipeType[]) {
        for (const rotation of [0, 90, 180, 270]) {
          const pipeOpenings = getPipeOpenings(type, rotation);
          if (openings.every(o => pipeOpenings.includes(o as any))) {
            newGrid[pos.row][pos.col] = { type, rotation, hasWater: false };
            foundPipe = true;
            break;
          }
        }
        if (foundPipe) break;
      }
    }
    
    // Fill remaining cells with random pipes
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (!path.some(p => p.row === r && p.col === c)) {
          const rand = Math.random();
          let type: PipeType;
          if (rand < 0.3) type = "straight";
          else if (rand < 0.6) type = "bend";
          else if (rand < 0.9) type = "tee";
          else type = "cross";
          
          newGrid[r][c] = {
            type,
            rotation: [0, 90, 180, 270][Math.floor(Math.random() * 4)],
            hasWater: false
          };
        }
      }
    }
    
    // Scramble all rotations (but puzzle is solvable)
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        newGrid[r][c].rotation = [0, 90, 180, 270][Math.floor(Math.random() * 4)];
      }
    }
    
    setGrid(newGrid);
    setMoves(0);
    setSolved(false);
    setStars(0);
  }, [gridSize]);

  useEffect(() => {
    if (!showLevelSelect) {
      generateLevel();
    }
  }, [showLevelSelect, currentLevel, generateLevel]);

  // Check if water can flow from source to destination using BFS
  const findWaterPath = useCallback((currentGrid: Pipe[][]): Position[] => {
    if (currentGrid.length === 0) return [];
    
    const visited = new Set<string>();
    const queue: { pos: Position; path: Position[] }[] = [{ pos: sourcePos, path: [sourcePos] }];
    
    while (queue.length > 0) {
      const { pos, path } = queue.shift()!;
      const key = `${pos.row},${pos.col}`;
      
      if (visited.has(key)) continue;
      visited.add(key);
      
      // Check if reached destination
      if (pos.row === destPos.row && pos.col === destPos.col) {
        return path;
      }
      
      const pipe = currentGrid[pos.row][pos.col];
      const openings = getPipeOpenings(pipe.type, pipe.rotation);
      
      for (const dir of openings) {
        const neighbor = getNeighbor(pos, dir, gridSize);
        if (!neighbor) continue;
        
        const neighborKey = `${neighbor.row},${neighbor.col}`;
        if (visited.has(neighborKey)) continue;
        
        const neighborPipe = currentGrid[neighbor.row][neighbor.col];
        const neighborOpenings = getPipeOpenings(neighborPipe.type, neighborPipe.rotation);
        const requiredOpening = getOppositeDirection(dir);
        
        // Check if neighbor has an opening facing back
        if (neighborOpenings.includes(requiredOpening)) {
          queue.push({ pos: neighbor, path: [...path, neighbor] });
        }
      }
    }
    
    return [];
  }, [sourcePos, destPos, gridSize]);

  // Update water flow visualization
  const updateWaterFlow = useCallback((currentGrid: Pipe[][]): Pipe[][] => {
    const path = findWaterPath(currentGrid);
    const pathSet = new Set(path.map(p => `${p.row},${p.col}`));
    
    return currentGrid.map((row, r) =>
      row.map((pipe, c) => ({
        ...pipe,
        hasWater: pathSet.has(`${r},${c}`)
      }))
    );
  }, [findWaterPath]);

  // Check for solution - require at least 1 move to prevent auto-complete
  useEffect(() => {
    if (grid.length > 0 && !solved && moves > 0) {
      const path = findWaterPath(grid);
      if (path.length > 0 && path[path.length - 1].row === destPos.row && path[path.length - 1].col === destPos.col) {
        setSolved(true);
        
        // Update grid with water
        setGrid(updateWaterFlow(grid));
        
        let earnedStars = 1;
        if (moves <= level.starThresholds[0]) earnedStars = 3;
        else if (moves <= level.starThresholds[1]) earnedStars = 2;
        
        setStars(earnedStars);
        playSound('levelComplete');
        if (earnedStars >= 2) playSound('star');
        completeLevel(currentLevel, earnedStars);
      }
    }
  }, [grid, solved, findWaterPath, destPos, level, moves, currentLevel, completeLevel, updateWaterFlow, playSound]);

  const rotatePipe = (row: number, col: number) => {
    if (solved) return;
    
    playSound('click');
    setGrid(prev => {
      const newGrid = prev.map((r, ri) =>
        r.map((pipe, ci) => {
          if (ri === row && ci === col) {
            return {
              ...pipe,
              rotation: (pipe.rotation + 90) % 360
            };
          }
          return pipe;
        })
      );
      return newGrid;
    });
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
    generateLevel();
  };

  const handleSelectLevel = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    setShowLevelSelect(false);
  };

  const renderPipe = (pipe: Pipe, row: number, col: number) => {
    const isSource = row === sourcePos.row && col === sourcePos.col;
    const isDest = row === destPos.row && col === destPos.col;
    const openings = getPipeOpenings(pipe.type, pipe.rotation);
    
    // Get pipe color based on state
    const getPipeColor = () => {
      if (pipe.hasWater) return "bg-stem-teal";
      return "bg-stem-purple/60";
    };
    
    const getBorderColor = () => {
      if (pipe.hasWater) return "border-stem-teal";
      if (isSource) return "border-stem-teal";
      if (isDest) return "border-stem-yellow";
      return "border-stem-purple/40";
    };
    
    // Calculate dynamic size based on grid size for better mobile visibility
    const getSizeClass = () => {
      if (gridSize <= 4) return "w-14 h-14 sm:w-16 sm:h-16 md:w-18 md:h-18 lg:w-20 lg:h-20";
      if (gridSize <= 6) return "w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-18 lg:h-18";
      if (gridSize <= 8) return "w-9 h-9 sm:w-11 sm:h-11 md:w-14 md:h-14 lg:w-16 lg:h-16";
      return "w-7 h-7 sm:w-9 sm:h-9 md:w-12 md:h-12 lg:w-14 lg:h-14";
    };
    
    return (
      <button
        key={`${row}-${col}`}
        onClick={() => rotatePipe(row, col)}
        disabled={solved}
        className={`
          relative ${getSizeClass()} rounded-md sm:rounded-lg border-2 transition-all duration-200
          ${getBorderColor()}
          ${isSource ? 'bg-stem-teal/20' : isDest ? 'bg-stem-yellow/20' : 'bg-card'}
          ${!solved ? 'hover:scale-105 hover:shadow-lg cursor-pointer active:scale-95' : 'cursor-default'}
          overflow-hidden
        `}
      >
        {/* Pipe visual - center hub */}
        <div className={`absolute inset-0 flex items-center justify-center`}>
          {/* Center circle */}
          <div className={`w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 rounded-full ${getPipeColor()} z-10`} />
          
          {/* Pipe arms based on openings */}
          {openings.includes("top") && (
            <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-3 sm:w-4 md:w-5 h-1/2 ${getPipeColor()}`}>
              {pipe.hasWater && (
                <div className="absolute inset-0 overflow-hidden">
                  <div 
                    className="absolute w-full bg-gradient-to-b from-white/50 to-transparent"
                    style={{ height: '50%', animation: 'flowDown 0.8s infinite linear' }}
                  />
                </div>
              )}
            </div>
          )}
          {openings.includes("bottom") && (
            <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-3 sm:w-4 md:w-5 h-1/2 ${getPipeColor()}`}>
              {pipe.hasWater && (
                <div className="absolute inset-0 overflow-hidden">
                  <div 
                    className="absolute w-full bg-gradient-to-t from-white/50 to-transparent"
                    style={{ height: '50%', bottom: 0, animation: 'flowUp 0.8s infinite linear' }}
                  />
                </div>
              )}
            </div>
          )}
          {openings.includes("left") && (
            <div className={`absolute left-0 top-1/2 -translate-y-1/2 h-3 sm:h-4 md:h-5 w-1/2 ${getPipeColor()}`}>
              {pipe.hasWater && (
                <div className="absolute inset-0 overflow-hidden">
                  <div 
                    className="absolute h-full bg-gradient-to-r from-white/50 to-transparent"
                    style={{ width: '50%', animation: 'flowRight 0.8s infinite linear' }}
                  />
                </div>
              )}
            </div>
          )}
          {openings.includes("right") && (
            <div className={`absolute right-0 top-1/2 -translate-y-1/2 h-3 sm:h-4 md:h-5 w-1/2 ${getPipeColor()}`}>
              {pipe.hasWater && (
                <div className="absolute inset-0 overflow-hidden">
                  <div 
                    className="absolute h-full bg-gradient-to-l from-white/50 to-transparent"
                    style={{ width: '50%', right: 0, animation: 'flowLeft 0.8s infinite linear' }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Source/Destination indicator */}
        {isSource && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Droplets className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-stem-teal drop-shadow-lg z-20" />
          </div>
        )}
        {isDest && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className={`w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full flex items-center justify-center text-xs sm:text-sm md:text-base font-bold z-20 ${pipe.hasWater ? 'bg-stem-teal text-white' : 'bg-stem-yellow/80 text-stem-navy'}`}>
              ✓
            </div>
          </div>
        )}
        
        {/* Rotation indicator for non-cross pipes */}
        {!solved && pipe.type !== "cross" && (
          <div className="absolute bottom-0.5 right-0.5 bg-background/90 rounded-full p-0.5">
            <RotateCcw className="w-2.5 h-2.5 text-muted-foreground" />
          </div>
        )}
      </button>
    );
  };

  if (showLevelSelect) {
    return (
      <>
        <LevelSelect
          gameTitle="Pipeline Puzzle"
          gameIcon={<Droplets className="w-10 h-10" />}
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
      {/* Animation styles */}
      <style>{`
        @keyframes flowDown {
          0% { transform: translateY(-100%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateY(100%); opacity: 0; }
        }
        @keyframes flowUp {
          0% { transform: translateY(100%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateY(-100%); opacity: 0; }
        }
        @keyframes flowRight {
          0% { transform: translateX(-100%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        @keyframes flowLeft {
          0% { transform: translateX(100%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateX(-100%); opacity: 0; }
        }
      `}</style>
      
      <div className="container mx-auto max-w-3xl">
        <div className="flex items-center justify-between mb-4">
          <Button 
            onClick={() => setShowLevelSelect(true)} 
            className="gap-1 sm:gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="text-center flex-1 mx-2">
            <h1 className="text-sm sm:text-xl font-bold text-stem-coral">Level {level.id}: {level.name}</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">{level.description}</p>
          </div>
          <Button 
            variant="outline" 
            onClick={generateLevel} 
            className="gap-1 sm:gap-2 border-stem-coral text-stem-coral hover:bg-stem-coral hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
        </div>

        <div className="bg-card rounded-xl p-4 md:p-6 border-2 border-stem-purple/30 shadow-lg">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-3">
              <Trophy className="w-5 h-5 text-stem-yellow" />
              <span className="font-bold text-foreground text-sm md:text-base">Level {level.id}/15</span>
            </div>
            <span className="font-semibold text-stem-purple text-sm md:text-base">Moves: {moves}</span>
          </div>

          {/* Instructions */}
          <div className="text-center mb-3 p-2 bg-stem-teal/10 rounded-lg border border-stem-teal/20">
            <p className="text-sm font-medium text-stem-teal">
              🔧 Rotate pipes to connect water from <span className="font-bold">💧 SOURCE</span> to <span className="font-bold">✓ DESTINATION</span>
            </p>
          </div>

          {/* Pipe type legend */}
          <div className="flex flex-wrap justify-center gap-3 mb-4 text-xs">
            <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
              <div className="w-3 h-3 bg-stem-purple/60 rounded-sm" />
              <span className="text-muted-foreground">Pipe</span>
            </div>
            <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
              <div className="w-3 h-3 bg-stem-teal rounded-sm" />
              <span className="text-muted-foreground">Water</span>
            </div>
            <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
              <Droplets className="w-3 h-3 text-stem-teal" />
              <span className="text-muted-foreground">Source</span>
            </div>
            <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
              <div className="w-3 h-3 bg-stem-yellow rounded-full flex items-center justify-center text-[8px] font-bold text-stem-navy">✓</div>
              <span className="text-muted-foreground">Goal</span>
            </div>
          </div>

          {/* Grid */}
          <div className="flex justify-center overflow-x-auto">
            <div 
              className="grid gap-1 bg-stem-navy/5 p-3 rounded-xl border-2 border-stem-navy/20"
              style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
            >
              {grid.map((row, r) =>
                row.map((pipe, c) => renderPipe(pipe, r, c))
              )}
            </div>
          </div>

          {solved && (
            <div className="mt-4 p-4 bg-stem-teal/20 rounded-lg text-center animate-fade-in border-2 border-stem-teal/30">
              <p className="text-xl font-bold text-stem-teal mb-2">💧 Water Connected! 💧</p>
              <div className="flex justify-center gap-1 mb-3">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-8 h-8 transition-all ${s <= stars ? "text-stem-yellow fill-stem-yellow scale-110" : "text-muted"}`}
                  />
                ))}
              </div>
              <p className="text-foreground font-medium mb-3">Completed in {moves} moves</p>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={handleReplay} className="border-stem-purple text-stem-purple hover:bg-stem-purple hover:text-white">
                  Replay
                </Button>
                <Button 
                  onClick={handleNextLevel} 
                  className="bg-stem-teal hover:bg-stem-teal/90 text-white gap-2"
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

          <p className="text-center text-muted-foreground text-sm mt-3">
            👆 Click pipes to rotate them 90°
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

export default PipelinePuzzle;

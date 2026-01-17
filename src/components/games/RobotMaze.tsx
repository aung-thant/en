import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Home, RotateCcw, Play, ChevronRight, Trophy, Bot, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Trash2, Star, Repeat, Battery, Key, Zap, Gamepad2, Award, Lock } from "lucide-react";
import GameCertificate from "./GameCertificate";
import { useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";

type Direction = "up" | "down" | "left" | "right";
type CellType = "empty" | "wall" | "start" | "goal" | "hazard" | "battery" | "key" | "door";
type CommandType = Direction | "loop_start" | "loop_end";

interface Position {
  x: number;
  y: number;
}

interface Command {
  type: CommandType;
  repeatCount?: number;
}

interface Level {
  id: number;
  name: string;
  description: string;
  grid: CellType[][];
  start: Position;
  goal: Position;
  maxCommands: number;
  collectibles?: { type: "battery" | "key"; pos: Position }[];
  doors?: Position[];
  hazards?: Position[];
  allowLoops?: boolean;
  starThresholds: [number, number, number]; // Commands for 3, 2, 1 star
}

const levels: Level[] = [
  {
    id: 1,
    name: "First Steps",
    description: "Move right to reach the goal",
    grid: [
      ["wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 3, y: 1 },
    maxCommands: 5,
    starThresholds: [2, 3, 5],
  },
  {
    id: 2,
    name: "Turn Around",
    description: "Navigate the L-shaped path",
    grid: [
      ["wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "empty", "wall"],
      ["wall", "goal", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 1, y: 3 },
    maxCommands: 8,
    starThresholds: [6, 7, 8],
  },
  {
    id: 3,
    name: "Maze Runner",
    description: "Find your way through the maze",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "wall", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "wall", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "wall", "empty", "wall", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 5, y: 4 },
    maxCommands: 12,
    starThresholds: [8, 10, 12],
  },
  {
    id: 4,
    name: "Loop Learning",
    description: "Use loops to repeat commands!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 6, y: 1 },
    maxCommands: 4,
    allowLoops: true,
    starThresholds: [2, 3, 4],
  },
  {
    id: 5,
    name: "Battery Boost",
    description: "Collect the battery for bonus points!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 4, y: 3 },
    maxCommands: 10,
    collectibles: [{ type: "battery", pos: { x: 4, y: 1 } }],
    starThresholds: [6, 8, 10],
  },
  {
    id: 6,
    name: "Key & Door",
    description: "Collect the key to unlock the door",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "wall", "goal", "wall"],
      ["wall", "wall", "wall", "empty", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 5, y: 1 },
    maxCommands: 12,
    collectibles: [{ type: "key", pos: { x: 1, y: 3 } }],
    doors: [{ x: 4, y: 1 }],
    starThresholds: [8, 10, 12],
  },
  {
    id: 7,
    name: "Hazard Zone",
    description: "Avoid the red hazard tiles!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "hazard", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "hazard", "wall"],
      ["wall", "hazard", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "hazard", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 5, y: 4 },
    maxCommands: 12,
    hazards: [{ x: 3, y: 1 }, { x: 5, y: 2 }, { x: 1, y: 3 }, { x: 3, y: 4 }],
    starThresholds: [7, 9, 12],
  },
  {
    id: 8,
    name: "Loop Master",
    description: "Complex maze with loops",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "empty", "wall", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "wall", "empty", "wall", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "empty", "wall", "wall"],
      ["wall", "empty", "wall", "wall", "wall", "wall", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 7, y: 5 },
    maxCommands: 8,
    allowLoops: true,
    collectibles: [{ type: "battery", pos: { x: 7, y: 1 } }],
    starThresholds: [5, 6, 8],
  },
  {
    id: 9,
    name: "Ultimate Challenge",
    description: "Combine all your skills!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "hazard", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "wall", "wall", "wall", "empty", "wall", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "wall", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "hazard", "empty", "wall", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 7, y: 5 },
    maxCommands: 10,
    allowLoops: true,
    hazards: [{ x: 3, y: 1 }, { x: 3, y: 4 }],
    collectibles: [{ type: "key", pos: { x: 1, y: 5 } }, { type: "battery", pos: { x: 7, y: 3 } }],
    doors: [{ x: 6, y: 5 }],
    starThresholds: [7, 8, 10],
  },
  {
    id: 10,
    name: "Double Keys",
    description: "Two keys, two doors!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "wall", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "empty", "wall", "empty", "wall", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "empty", "wall", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 6, y: 5 },
    maxCommands: 14,
    collectibles: [{ type: "key", pos: { x: 1, y: 3 } }, { type: "key", pos: { x: 6, y: 1 } }],
    doors: [{ x: 5, y: 5 }],
    starThresholds: [10, 12, 14],
  },
  {
    id: 11,
    name: "Spiral Path",
    description: "Navigate the spiral maze",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "wall", "wall", "wall", "empty", "wall"],
      ["wall", "empty", "wall", "goal", "empty", "wall", "empty", "wall"],
      ["wall", "empty", "wall", "wall", "empty", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "wall", "empty", "wall"],
      ["wall", "start", "wall", "wall", "wall", "wall", "empty", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 6 },
    goal: { x: 3, y: 3 },
    maxCommands: 15,
    starThresholds: [10, 12, 15],
  },
  {
    id: 12,
    name: "Battery Hunt",
    description: "Collect all batteries!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "empty", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "empty", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 5, y: 5 },
    maxCommands: 12,
    collectibles: [
      { type: "battery", pos: { x: 5, y: 1 } },
      { type: "battery", pos: { x: 1, y: 3 } },
      { type: "battery", pos: { x: 5, y: 3 } },
    ],
    starThresholds: [8, 10, 12],
  },
  {
    id: 13,
    name: "Hazard Maze",
    description: "Navigate through dangerous territory",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "hazard", "empty", "hazard", "empty", "wall"],
      ["wall", "hazard", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "empty", "empty", "hazard", "empty", "hazard", "empty", "wall"],
      ["wall", "empty", "hazard", "empty", "empty", "empty", "hazard", "wall"],
      ["wall", "empty", "empty", "empty", "hazard", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 6, y: 5 },
    maxCommands: 12,
    hazards: [
      { x: 3, y: 1 }, { x: 5, y: 1 }, { x: 1, y: 2 },
      { x: 3, y: 3 }, { x: 5, y: 3 }, { x: 2, y: 4 },
      { x: 6, y: 4 }, { x: 4, y: 5 }
    ],
    starThresholds: [9, 10, 12],
  },
  {
    id: 14,
    name: "Loop Expert",
    description: "Master loops to solve efficiently",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "empty", "wall"],
      ["wall", "goal", "empty", "empty", "empty", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 1, y: 3 },
    maxCommands: 6,
    allowLoops: true,
    starThresholds: [3, 4, 6],
  },
  {
    id: 15,
    name: "Grand Finale",
    description: "The ultimate robot programming test!",
    grid: [
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
      ["wall", "start", "empty", "empty", "hazard", "empty", "empty", "empty", "empty", "wall"],
      ["wall", "wall", "wall", "empty", "wall", "wall", "wall", "wall", "empty", "wall"],
      ["wall", "empty", "empty", "empty", "empty", "empty", "hazard", "empty", "empty", "wall"],
      ["wall", "empty", "wall", "wall", "wall", "empty", "wall", "wall", "wall", "wall"],
      ["wall", "empty", "empty", "hazard", "empty", "empty", "empty", "empty", "goal", "wall"],
      ["wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall", "wall"],
    ],
    start: { x: 1, y: 1 },
    goal: { x: 8, y: 5 },
    maxCommands: 14,
    allowLoops: true,
    hazards: [{ x: 4, y: 1 }, { x: 6, y: 3 }, { x: 3, y: 5 }],
    collectibles: [
      { type: "key", pos: { x: 1, y: 3 } },
      { type: "battery", pos: { x: 8, y: 1 } },
    ],
    doors: [{ x: 7, y: 5 }],
    starThresholds: [10, 12, 14],
  },
];

const RobotMaze = () => {
  const navigate = useNavigate();
  const { progress, completeLevel } = useGameProgress("robot-maze");
  const { playSound } = useGameAudio();
  
  const [currentLevel, setCurrentLevel] = useState(0);
  const [commands, setCommands] = useState<Command[]>([]);
  const [robotPos, setRobotPos] = useState<Position>({ x: 0, y: 0 });
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("");
  const [path, setPath] = useState<Position[]>([]);
  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [stars, setStars] = useState(0);
  
  // Collectibles state
  const [collectedItems, setCollectedItems] = useState<string[]>([]);
  const [hasKey, setHasKey] = useState(false);
  
  // Loop building
  const [isLoopMode, setIsLoopMode] = useState(false);
  const [loopCommands, setLoopCommands] = useState<Direction[]>([]);
  const [loopRepeat, setLoopRepeat] = useState(2);
  const [showCertificate, setShowCertificate] = useState(false);

  const level = levels[currentLevel];

  const initLevel = useCallback(() => {
    setRobotPos({ ...level.start });
    setCommands([]);
    setIsRunning(false);
    setIsComplete(false);
    setMessage("");
    setPath([]);
    setCollectedItems([]);
    setHasKey(false);
    setIsLoopMode(false);
    setLoopCommands([]);
    setStars(0);
  }, [level]);

  useEffect(() => {
    initLevel();
  }, [initLevel]);

  const getCommandCount = () => {
    return commands.reduce((count, cmd) => {
      if (cmd.type === "loop_start" || cmd.type === "loop_end") return count;
      return count + 1;
    }, 0);
  };

  const addCommand = (dir: Direction) => {
    if (isRunning || isComplete) return;
    
    if (isLoopMode) {
      setLoopCommands([...loopCommands, dir]);
      playSound('click');
      return;
    }
    
    if (getCommandCount() >= level.maxCommands) {
      setMessage(`Maximum ${level.maxCommands} commands!`);
      playSound('error');
      setTimeout(() => setMessage(""), 2000);
      return;
    }
    playSound('click');
    setCommands([...commands, { type: dir }]);
  };

  const startLoop = () => {
    if (!level.allowLoops || isRunning || isComplete) return;
    setIsLoopMode(true);
    setLoopCommands([]);
  };

  const endLoop = () => {
    if (loopCommands.length === 0) {
      setIsLoopMode(false);
      return;
    }
    
    const loopCmd: Command[] = [
      { type: "loop_start", repeatCount: loopRepeat },
      ...loopCommands.map(dir => ({ type: dir as CommandType })),
      { type: "loop_end" },
    ];
    
    setCommands([...commands, ...loopCmd]);
    setIsLoopMode(false);
    setLoopCommands([]);
  };

  const removeLastCommand = () => {
    if (isRunning || isComplete) return;
    if (isLoopMode) {
      setLoopCommands(loopCommands.slice(0, -1));
      return;
    }
    // Remove last command or entire loop
    const lastIdx = commands.length - 1;
    if (commands[lastIdx]?.type === "loop_end") {
      // Find matching loop_start
      let depth = 1;
      let i = lastIdx - 1;
      while (i >= 0 && depth > 0) {
        if (commands[i].type === "loop_end") depth++;
        if (commands[i].type === "loop_start") depth--;
        i--;
      }
      setCommands(commands.slice(0, i + 1));
    } else {
      setCommands(commands.slice(0, -1));
    }
  };

  const expandCommands = (): Direction[] => {
    const expanded: Direction[] = [];
    let i = 0;
    while (i < commands.length) {
      const cmd = commands[i];
      if (cmd.type === "loop_start") {
        const repeat = cmd.repeatCount || 2;
        const loopContent: Direction[] = [];
        i++;
        while (i < commands.length && commands[i].type !== "loop_end") {
          if (["up", "down", "left", "right"].includes(commands[i].type)) {
            loopContent.push(commands[i].type as Direction);
          }
          i++;
        }
        for (let r = 0; r < repeat; r++) {
          expanded.push(...loopContent);
        }
      } else if (["up", "down", "left", "right"].includes(cmd.type)) {
        expanded.push(cmd.type as Direction);
      }
      i++;
    }
    return expanded;
  };

  const runCommands = useCallback(async () => {
    const expandedCmds = expandCommands();
    if (expandedCmds.length === 0) {
      setMessage("Add some commands first!");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    setIsRunning(true);
    setPath([level.start]);
    let pos = { ...level.start };
    let collected = [...collectedItems];
    let hasKeyLocal = hasKey;

    for (const dir of expandedCmds) {
      await new Promise((r) => setTimeout(r, 300));

      let newPos = { ...pos };
      switch (dir) {
        case "up": newPos.y -= 1; break;
        case "down": newPos.y += 1; break;
        case "left": newPos.x -= 1; break;
        case "right": newPos.x += 1; break;
      }

      // Check bounds and walls
      if (
        newPos.y < 0 ||
        newPos.y >= level.grid.length ||
        newPos.x < 0 ||
        newPos.x >= level.grid[0].length ||
        level.grid[newPos.y][newPos.x] === "wall"
      ) {
        setMessage("Oops! Hit a wall!");
        playSound('error');
        setIsRunning(false);
        return;
      }

      // Check hazards
      if (level.hazards?.some(h => h.x === newPos.x && h.y === newPos.y)) {
        setMessage("⚠️ Hit a hazard!");
        playSound('gameOver');
        setIsRunning(false);
        return;
      }

      // Check doors
      if (level.doors?.some(d => d.x === newPos.x && d.y === newPos.y) && !hasKeyLocal) {
        setMessage("🔒 Need a key!");
        playSound('error');
        setIsRunning(false);
        return;
      }

      playSound('move');
      pos = newPos;
      setRobotPos({ ...pos });
      setPath((prev) => [...prev, { ...pos }]);

      // Check collectibles
      const collectible = level.collectibles?.find(c => c.pos.x === pos.x && c.pos.y === pos.y);
      if (collectible && !collected.includes(`${pos.x}-${pos.y}`)) {
        collected.push(`${pos.x}-${pos.y}`);
        setCollectedItems([...collected]);
        playSound('collect');
        if (collectible.type === "key") {
          hasKeyLocal = true;
          setHasKey(true);
          playSound('unlock');
        }
      }

      // Check goal
      if (pos.x === level.goal.x && pos.y === level.goal.y) {
        setIsComplete(true);
        setIsRunning(false);
        
        const cmdCount = getCommandCount();
        let earnedStars = 1;
        if (cmdCount <= level.starThresholds[0]) earnedStars = 3;
        else if (cmdCount <= level.starThresholds[1]) earnedStars = 2;
        
        const bonus = Math.max(0, (level.maxCommands - cmdCount) * 20);
        const collectBonus = collected.length * 50;
        setStars(earnedStars);
        setScore((prev) => prev + 100 + bonus + collectBonus);
        setMessage(`Level Complete! +${100 + bonus + collectBonus} points`);
        playSound('levelComplete');
        if (earnedStars >= 2) playSound('star');
        
        // Save progress using the hook
        completeLevel(currentLevel, earnedStars);
        return;
      }
    }

    setMessage("Didn't reach the goal. Try again!");
    playSound('error');
    setIsRunning(false);
  }, [commands, level, collectedItems, hasKey, currentLevel, completeLevel, playSound]);

  const handleNextLevel = () => {
    playSound('click');
    if (currentLevel < levels.length - 1) {
      setCurrentLevel((prev) => prev + 1);
    }
  };

  const handleRetry = () => {
    playSound('click');
    initLevel();
  };

  const getCellColor = (cell: CellType, x: number, y: number) => {
    if (robotPos.x === x && robotPos.y === y) return "bg-stem-purple";
    if (x === level.goal.x && y === level.goal.y) return "bg-stem-teal";
    if (path.some((p) => p.x === x && p.y === y)) return "bg-stem-purple/30";
    if (level.hazards?.some(h => h.x === x && h.y === y)) return "bg-stem-coral/75";
    if (level.doors?.some(d => d.x === x && d.y === y)) return hasKey ? "bg-stem-coral/40" : "bg-stem-coral/75";
    if (cell === "wall") return "bg-stem-coral/60";
    if (cell === "start") return "bg-stem-yellow/30";
    return "bg-stem-yellow/30";
  };

  const commandIcons: Record<string, typeof ArrowUp> = {
    up: ArrowUp,
    down: ArrowDown,
    left: ArrowLeft,
    right: ArrowRight,
  };

  if (showCertificate) {
    return (
      <GameCertificate
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
        gameId="robot-maze"
        totalStars={progress.totalStars}
        maxStars={levels.length * 3}
      />
    );
  }

  if (showLevelSelect) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto pt-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex gap-2">
              <Button
                onClick={() => navigate("/")}
                className="bg-stem-teal hover:bg-stem-teal/90 text-white"
              >
                <Home className="w-5 h-5 mr-2" />
                Home
              </Button>
              <Button
                onClick={() => {
                  navigate("/#games");
                  setTimeout(() => {
                    const gamesSection = document.getElementById("games");
                    if (gamesSection) gamesSection.scrollIntoView({ behavior: "smooth" });
                  }, 100);
                }}
                className="bg-stem-teal hover:bg-stem-teal/90 text-white"
              >
                <Gamepad2 className="w-5 h-5 mr-2" />
                All Games
              </Button>
            </div>
            <div className="flex items-center gap-2 text-stem-yellow">
              <Trophy className="w-5 h-5" />
              <span className="font-bold">{progress.totalStars}</span>
              <Star className="w-4 h-4 fill-stem-yellow" />
            </div>
          </div>
          
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Bot className="w-10 h-10 text-stem-coral" />
              <h1 className="text-3xl font-bold text-foreground">Robot Maze</h1>
            </div>
            <p className="text-muted-foreground">Select a level to start programming!</p>
            
            {/* Certificate Button */}
            {progress.completedLevels.length >= levels.length && (
              <Button
                onClick={() => setShowCertificate(true)}
                className="mt-4 gap-2 bg-stem-coral hover:bg-stem-coral/90 text-white"
              >
                <Award className="w-5 h-5" />
                View Certificate
              </Button>
            )}
          </div>

          <div className="grid grid-cols-3 md:grid-cols-5 gap-3 mb-8">
            {levels.map((lvl, i) => (
              <button
                key={lvl.id}
                onClick={() => { setCurrentLevel(i); setShowLevelSelect(false); }}
                disabled={!progress.unlockedLevels.includes(i)}
                className={`p-4 rounded-xl border-2 transition-all ${
                  progress.unlockedLevels.includes(i)
                    ? "border-stem-coral/50 hover:border-stem-coral bg-card hover:bg-stem-coral/10 text-foreground"
                    : "border-border bg-muted/50 opacity-50"
                }`}
              >
                <div className="text-2xl font-bold mb-2 text-foreground">{progress.unlockedLevels.includes(i) ? lvl.id : <Lock className="w-6 h-6 mx-auto text-muted-foreground" />}</div>
                <p className="text-foreground text-sm font-medium">{lvl.name}</p>
                {lvl.allowLoops && <span className="text-xs text-stem-teal">🔄 Loops</span>}
                {progress.completedLevels.includes(i) && (
                  <div className="flex justify-center gap-0.5 mt-2">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${s <= (progress.starsPerLevel[i] || 0) ? "text-stem-yellow fill-stem-yellow" : "text-muted-foreground/30"}`}
                      />
                    ))}
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Progress Summary */}
          <div className="p-4 bg-muted rounded-xl border border-border">
            <div className="flex justify-between items-center text-muted-foreground">
              <span>Levels Completed</span>
              <span className="font-bold text-foreground">
                {progress.completedLevels.length} / {levels.length}
              </span>
            </div>
            <div className="w-full h-2 bg-border rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-stem-coral transition-all duration-500"
                style={{ width: `${(progress.completedLevels.length / levels.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 pt-16">
          <Button
            onClick={() => setShowLevelSelect(true)}
            className="gap-1 sm:gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="flex items-center gap-3">
            <Bot className="w-6 h-6 text-stem-purple" />
            <h1 className="text-xl font-bold text-slate-900">Level {level.id}</h1>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-stem-yellow/20 rounded-lg">
            <Trophy className="w-4 h-4 text-stem-yellow" />
            <span className="text-slate-900 font-bold">{score}</span>
          </div>
        </div>

        {/* Level Info */}
        <div className="bg-white rounded-xl p-3 mb-4 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{level.name}</h2>
              <p className="text-slate-600 text-sm">{level.description}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-600 text-sm">Commands</p>
              <p className="text-xl font-bold text-stem-purple">
                {getCommandCount()}/{level.maxCommands}
              </p>
            </div>
          </div>
          {/* Collected items */}
          <div className="flex gap-2 mt-2">
            {hasKey && <span className="text-stem-yellow">🔑</span>}
            {collectedItems.filter(c => level.collectibles?.find(col => `${col.pos.x}-${col.pos.y}` === c && col.type === "battery")).length > 0 && (
              <span className="text-stem-teal">🔋</span>
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Maze Grid */}
          <div className="bg-white rounded-xl p-3 border border-slate-200">
            <div className="flex flex-col items-center gap-1">
              {level.grid.map((row, y) => (
                <div key={y} className="flex gap-1">
                  {row.map((cell, x) => {
                    const collectible = level.collectibles?.find(c => c.pos.x === x && c.pos.y === y);
                    const isCollected = collectedItems.includes(`${x}-${y}`);
                    const isDoor = level.doors?.some(d => d.x === x && d.y === y);
                    
                    return (
                      <div
                        key={`${x}-${y}`}
                        className={`w-10 h-10 rounded-lg ${getCellColor(cell, x, y)} flex items-center justify-center transition-all duration-200`}
                      >
                        {robotPos.x === x && robotPos.y === y && (
                          <Bot className="w-6 h-6 text-white animate-bounce" />
                        )}
                        {x === level.goal.x && y === level.goal.y && robotPos.x !== x && robotPos.y !== y && (
                          <span className="text-xl">🎯</span>
                        )}
                        {collectible && !isCollected && robotPos.x !== x && robotPos.y !== y && (
                          collectible.type === "key" ? <Key className="w-5 h-5 text-stem-yellow" /> : <Battery className="w-5 h-5 text-stem-teal" />
                        )}
                        {isDoor && !hasKey && robotPos.x !== x && robotPos.y !== y && (
                          <span className="text-lg">🚪</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {message && (
              <div className={`mt-3 text-center px-3 py-2 rounded-lg ${
                isComplete ? "bg-stem-teal" : "bg-stem-coral"
              } text-white font-bold text-sm`}>
                {message}
              </div>
            )}
            
            {isComplete && (
              <div className="flex justify-center gap-1 mt-2">
                {[1, 2, 3].map((s) => (
                  <Star key={s} className={`w-6 h-6 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-slate-500"}`} />
                ))}
              </div>
            )}
          </div>

          {/* Command Panel */}
          <div className="space-y-3">
            {/* Command Buttons */}
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <p className="text-slate-600 text-sm mb-2">Add Commands:</p>
              <div className="grid grid-cols-3 gap-2">
                <div />
                <Button onClick={() => addCommand("up")} disabled={isRunning || isComplete} className="bg-stem-teal hover:bg-stem-teal/80 text-white h-12">
                  <ArrowUp className="w-5 h-5" />
                </Button>
                <div />
                <Button onClick={() => addCommand("left")} disabled={isRunning || isComplete} className="bg-stem-teal hover:bg-stem-teal/80 text-white h-12">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <Button onClick={() => addCommand("down")} disabled={isRunning || isComplete} className="bg-stem-teal hover:bg-stem-teal/80 text-white h-12">
                  <ArrowDown className="w-5 h-5" />
                </Button>
                <Button onClick={() => addCommand("right")} disabled={isRunning || isComplete} className="bg-stem-teal hover:bg-stem-teal/80 text-white h-12">
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </div>
              
              {/* Loop Controls */}
              {level.allowLoops && (
                <div className="mt-3 flex gap-2 items-center">
                  {!isLoopMode ? (
                    <Button onClick={startLoop} disabled={isRunning || isComplete} className="bg-stem-purple hover:bg-stem-purple/80 text-white gap-2 flex-1">
                      <Repeat className="w-4 h-4" />
                      Start Loop
                    </Button>
                  ) : (
                    <>
                      <select 
                        value={loopRepeat} 
                        onChange={(e) => setLoopRepeat(Number(e.target.value))}
                        className="bg-slate-100 text-slate-900 rounded px-2 py-1 border border-slate-300"
                      >
                        {[2, 3, 4, 5].map(n => <option key={n} value={n}>{n}x</option>)}
                      </select>
                      <Button onClick={endLoop} className="bg-stem-yellow hover:bg-stem-yellow/80 text-white gap-2 flex-1">
                        <Zap className="w-4 h-4" />
                        End Loop ({loopCommands.length} cmds)
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Command Queue */}
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-slate-600 text-sm">Command Queue:</p>
                <Button variant="ghost" size="sm" onClick={removeLastCommand} disabled={isRunning || isComplete || (commands.length === 0 && loopCommands.length === 0)} className="text-stem-coral hover:bg-stem-teal hover:text-white">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1 min-h-[40px]">
                {commands.map((cmd, i) => {
                  if (cmd.type === "loop_start") {
                    return <div key={i} className="px-2 py-1 bg-stem-purple/30 rounded text-stem-purple text-xs">🔄 x{cmd.repeatCount}</div>;
                  }
                  if (cmd.type === "loop_end") {
                    return <div key={i} className="px-2 py-1 bg-stem-purple/30 rounded text-stem-purple text-xs">↩</div>;
                  }
                  const Icon = commandIcons[cmd.type];
                  return (
                    <div key={i} className="w-8 h-8 bg-stem-purple/20 rounded-lg flex items-center justify-center">
                      <Icon className="w-4 h-4 text-stem-purple" />
                    </div>
                  );
                })}
                {isLoopMode && loopCommands.map((cmd, i) => {
                  const Icon = commandIcons[cmd];
                  return (
                    <div key={`loop-${i}`} className="w-8 h-8 bg-stem-yellow/20 rounded-lg flex items-center justify-center border border-stem-yellow/50">
                      <Icon className="w-4 h-4 text-stem-yellow" />
                    </div>
                  );
                })}
                {commands.length === 0 && !isLoopMode && (
                  <p className="text-slate-400 text-sm">No commands yet...</p>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex gap-2">
              <Button onClick={handleRetry} className="flex-1 gap-2 bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200">
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button onClick={runCommands} disabled={isRunning || isComplete} className="flex-1 gap-2 bg-stem-purple hover:bg-stem-purple/90 text-white">
                <Play className="w-4 h-4" />
                Run
              </Button>
              {isComplete && currentLevel < levels.length - 1 && (
                <Button onClick={handleNextLevel} className="flex-1 gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white">
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}
              {isComplete && currentLevel === levels.length - 1 && (
                <Button onClick={() => setShowCertificate(true)} className="flex-1 gap-2 bg-stem-coral hover:bg-stem-coral/90 text-white">
                  <Award className="w-4 h-4" />
                  Get Certificate
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 p-3 bg-white rounded-xl border border-slate-200">
          <h3 className="text-slate-900 font-bold mb-2 text-sm">How to Play:</h3>
          <ul className="text-slate-700 text-sm space-y-1">
            <li>• Program the robot by adding movement commands using arrow buttons</li>
            <li>• Press Run to execute your program and guide the robot to 🎯 the goal</li>
            <li>• 🧱 Coral tiles are walls and hazards - the robot cannot pass through them</li>
            <li>• 🔑 Keys unlock 🚪 doors (appear in later levels)</li>
            <li>• 🔋 Batteries give bonus points (appear in later levels)</li>
            {level.allowLoops && <li>• 🔄 Use loops to repeat commands efficiently!</li>}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default RobotMaze;

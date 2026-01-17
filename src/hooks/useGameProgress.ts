import { useState, useEffect, useCallback } from "react";

export interface GameProgress {
  currentLevel: number;
  unlockedLevels: number[];
  completedLevels: number[];
  totalStars: number;
  starsPerLevel: Record<number, number>;
  lastPlayed: string;
}

export interface AllGamesProgress {
  [gameId: string]: GameProgress;
}

const STORAGE_KEY = "stemsphere_game_progress";
const TOTAL_GAMES = 12;
const LEVELS_PER_GAME = 15;

const defaultProgress: GameProgress = {
  currentLevel: 0,
  unlockedLevels: [0],
  completedLevels: [],
  totalStars: 0,
  starsPerLevel: {},
  lastPlayed: new Date().toISOString(),
};

// Games ordered by centre grouping (original order)
// Mechanical (coral/pink): Factory Assembly, Pipeline Puzzle, Robot Maze
// Civil (yellow): Bridge Builder, Structure Stack, Load Balancer  
// Electrical (purple): Circuit Quest, Wire Connect, Power Grid
// Energy (teal): Energy Race, Solar Collector, Rocket Launch
export const GAME_IDS = [
  "factory-assembly",
  "pipeline-puzzle",
  "robot-maze",
  "bridge-builder",
  "structure-stack",
  "load-balancer",
  "circuit-quest",
  "wire-connect",
  "power-grid",
  "energy-race",
  "solar-collector",
  "rocket-launch",
];

export const GAME_GRADES: Record<string, number> = {
  "wire-connect": 1,
  "factory-assembly": 2,
  "circuit-quest": 3,
  "load-balancer": 4,
  "pipeline-puzzle": 5,
  "power-grid": 6,
  "structure-stack": 7,
  "rocket-launch": 8,
  "robot-maze": 9,
  "solar-collector": 10,
  "energy-race": 11,
  "bridge-builder": 12,
};

export const GAME_NAMES: Record<string, string> = {
  "factory-assembly": "Factory Assembly",
  "pipeline-puzzle": "Pipeline Puzzle",
  "robot-maze": "Robot Maze",
  "bridge-builder": "Bridge Builder",
  "structure-stack": "Structure Stack",
  "load-balancer": "Load Balancer",
  "circuit-quest": "Circuit Quest",
  "wire-connect": "Wire Connect",
  "power-grid": "Power Grid",
  "energy-race": "Energy Race",
  "solar-collector": "Solar Collector",
  "rocket-launch": "Rocket Launch",
};

export const GAME_COLORS: Record<string, string> = {
  "factory-assembly": "mechanical",
  "pipeline-puzzle": "mechanical",
  "robot-maze": "mechanical",
  "bridge-builder": "civil",
  "structure-stack": "civil",
  "load-balancer": "civil",
  "circuit-quest": "electrical",
  "wire-connect": "electrical",
  "power-grid": "electrical",
  "energy-race": "energy",
  "solar-collector": "energy",
  "rocket-launch": "energy",
};

export const getAllProgress = (): AllGamesProgress => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

export const saveAllProgress = (progress: AllGamesProgress) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.error("Failed to save progress:", e);
  }
};

export const useGameProgress = (gameId: string) => {
  const [progress, setProgress] = useState<GameProgress>(() => {
    const all = getAllProgress();
    return all[gameId] || { ...defaultProgress };
  });

  useEffect(() => {
    const all = getAllProgress();
    if (all[gameId]) {
      setProgress(all[gameId]);
    }
  }, [gameId]);

  const saveProgress = useCallback((newProgress: Partial<GameProgress>) => {
    setProgress(prev => {
      const updated = { ...prev, ...newProgress, lastPlayed: new Date().toISOString() };
      const all = getAllProgress();
      all[gameId] = updated;
      saveAllProgress(all);
      return updated;
    });
  }, [gameId]);

  const completeLevel = useCallback((levelIndex: number, stars: number) => {
    setProgress(prev => {
      const completedLevels = prev.completedLevels.includes(levelIndex) 
        ? prev.completedLevels 
        : [...prev.completedLevels, levelIndex];
      
      const unlockedLevels = prev.unlockedLevels.includes(levelIndex + 1) || levelIndex >= LEVELS_PER_GAME - 1
        ? prev.unlockedLevels
        : [...prev.unlockedLevels, levelIndex + 1];

      const existingStars = prev.starsPerLevel[levelIndex] || 0;
      const newStarsForLevel = Math.max(existingStars, stars);
      const starsPerLevel = { ...prev.starsPerLevel, [levelIndex]: newStarsForLevel };
      
      const totalStars = Object.values(starsPerLevel).reduce((a, b) => a + b, 0);

      const updated: GameProgress = {
        ...prev,
        completedLevels,
        unlockedLevels,
        starsPerLevel,
        totalStars,
        lastPlayed: new Date().toISOString(),
      };

      const all = getAllProgress();
      all[gameId] = updated;
      saveAllProgress(all);

      return updated;
    });
  }, [gameId]);

  const resetProgress = useCallback(() => {
    const fresh = { ...defaultProgress };
    setProgress(fresh);
    const all = getAllProgress();
    all[gameId] = fresh;
    saveAllProgress(all);
  }, [gameId]);

  const isGameCompleted = progress.completedLevels.length >= LEVELS_PER_GAME;
  const maxStars = LEVELS_PER_GAME * 3;

  return {
    progress,
    saveProgress,
    completeLevel,
    resetProgress,
    isGameCompleted,
    maxStars,
    LEVELS_PER_GAME,
  };
};

export const useMasterProgress = () => {
  const [completedGames, setCompletedGames] = useState<string[]>([]);
  const [totalStars, setTotalStars] = useState(0);
  const [allProgress, setAllProgress] = useState<AllGamesProgress>({});

  useEffect(() => {
    const all = getAllProgress();
    setAllProgress(all);
    
    const completed: string[] = [];
    let stars = 0;
    
    GAME_IDS.forEach(id => {
      if (all[id]) {
        stars += all[id].totalStars;
        if (all[id].completedLevels.length >= LEVELS_PER_GAME) {
          completed.push(id);
        }
      }
    });
    
    setCompletedGames(completed);
    setTotalStars(stars);
  }, []);

  const refresh = useCallback(() => {
    const all = getAllProgress();
    setAllProgress(all);
    
    const completed: string[] = [];
    let stars = 0;
    
    GAME_IDS.forEach(id => {
      if (all[id]) {
        stars += all[id].totalStars;
        if (all[id].completedLevels.length >= LEVELS_PER_GAME) {
          completed.push(id);
        }
      }
    });
    
    setCompletedGames(completed);
    setTotalStars(stars);
  }, []);

  const isMasterCompleted = completedGames.length >= TOTAL_GAMES;
  const maxTotalStars = TOTAL_GAMES * LEVELS_PER_GAME * 3;

  return {
    completedGames,
    totalStars,
    maxTotalStars,
    allProgress,
    isMasterCompleted,
    refresh,
    TOTAL_GAMES,
    LEVELS_PER_GAME,
  };
};

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw, Play, ChevronRight, Trophy, Rocket, Target, Star, Fuel, ArrowLeft, Home, Gamepad2, Lock, Award } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Slider } from "@/components/ui/slider";
import { useGameAudio } from "@/hooks/useGameAudio";
import { useGameProgress } from "@/hooks/useGameProgress";
import GameCertificate from "@/components/games/GameCertificate";
interface RocketState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuel: number;
  active: boolean;
  trail: { x: number; y: number }[];
}

interface TargetZone {
  x: number;
  y: number;
  radius: number;
  points: number;
}

interface Level {
  id: number;
  name: string;
  description: string;
  launchX: number;
  launchY: number;
  targets: TargetZone[];
  obstacles: { x: number; y: number; width: number; height: number }[];
  gravity: number;
  wind: number;
  maxFuel: number;
  starThresholds: [number, number, number]; // Attempts for 3, 2, 1 star
}

const levels: Level[] = [
  {
    id: 1,
    name: "First Flight",
    description: "Launch the rocket to hit the target!",
    launchX: 60, launchY: 350,
    targets: [{ x: 400, y: 320, radius: 45, points: 100 }],
    obstacles: [],
    gravity: 0.12, wind: 0, maxFuel: 100,
    starThresholds: [1, 2, 4],
  },
  {
    id: 2,
    name: "Higher Arc",
    description: "Aim higher to reach the elevated target!",
    launchX: 60, launchY: 350,
    targets: [{ x: 420, y: 250, radius: 40, points: 100 }],
    obstacles: [],
    gravity: 0.13, wind: 0, maxFuel: 100,
    starThresholds: [1, 3, 5],
  },
  {
    id: 3,
    name: "Over the Hill",
    description: "Arc over the obstacle to reach the target!",
    launchX: 60, launchY: 350,
    targets: [{ x: 450, y: 320, radius: 40, points: 100 }],
    obstacles: [{ x: 250, y: 220, width: 35, height: 180 }],
    gravity: 0.13, wind: 0, maxFuel: 100,
    starThresholds: [1, 3, 5],
  },
  {
    id: 4,
    name: "Light Breeze",
    description: "Account for gentle wind!",
    launchX: 60, launchY: 350,
    targets: [{ x: 430, y: 280, radius: 40, points: 120 }],
    obstacles: [{ x: 240, y: 230, width: 30, height: 170 }],
    gravity: 0.13, wind: 0.03, maxFuel: 100,
    starThresholds: [2, 3, 5],
  },
  {
    id: 5,
    name: "Double Barrier",
    description: "Navigate between two walls!",
    launchX: 60, launchY: 350,
    targets: [{ x: 470, y: 300, radius: 38, points: 130 }],
    obstacles: [{ x: 200, y: 200, width: 30, height: 200 }, { x: 350, y: 150, width: 30, height: 200 }],
    gravity: 0.14, wind: 0, maxFuel: 100,
    starThresholds: [2, 3, 5],
  },
  {
    id: 6,
    name: "Windy Path",
    description: "Stronger winds push your rocket!",
    launchX: 60, launchY: 350,
    targets: [{ x: 450, y: 270, radius: 38, points: 140 }],
    obstacles: [{ x: 230, y: 180, width: 35, height: 220 }],
    gravity: 0.14, wind: 0.06, maxFuel: 95,
    starThresholds: [2, 4, 6],
  },
  {
    id: 7,
    name: "Sky High",
    description: "Reach the high altitude target!",
    launchX: 60, launchY: 350,
    targets: [{ x: 480, y: 120, radius: 35, points: 150 }],
    obstacles: [{ x: 200, y: 80, width: 30, height: 200 }, { x: 380, y: 150, width: 30, height: 250 }],
    gravity: 0.12, wind: 0, maxFuel: 90,
    starThresholds: [2, 3, 5],
  },
  {
    id: 8,
    name: "Moon Mission",
    description: "Low gravity environment!",
    launchX: 60, launchY: 350,
    targets: [{ x: 470, y: 100, radius: 35, points: 160 }],
    obstacles: [{ x: 200, y: 60, width: 30, height: 200 }, { x: 360, y: 120, width: 30, height: 280 }],
    gravity: 0.06, wind: 0, maxFuel: 85,
    starThresholds: [2, 3, 5],
  },
  {
    id: 9,
    name: "Crosswinds",
    description: "Account for the crosswind!",
    launchX: 60, launchY: 350,
    targets: [{ x: 450, y: 280, radius: 45, points: 170 }],
    obstacles: [{ x: 240, y: 180, width: 30, height: 200 }],
    gravity: 0.13, wind: 0.04, maxFuel: 95,
    starThresholds: [2, 4, 6],
  },
  {
    id: 10,
    name: "Fuel Crisis",
    description: "Limited fuel - aim carefully!",
    launchX: 60, launchY: 350,
    targets: [{ x: 480, y: 300, radius: 32, points: 180 }],
    obstacles: [{ x: 280, y: 180, width: 40, height: 220 }],
    gravity: 0.15, wind: 0.03, maxFuel: 60,
    starThresholds: [1, 2, 4],
  },
  {
    id: 11,
    name: "Precision Shot",
    description: "Aim carefully to hit the target!",
    launchX: 60, launchY: 350,
    targets: [{ x: 475, y: 280, radius: 35, points: 200 }],
    obstacles: [
      { x: 200, y: 180, width: 28, height: 200 },
      { x: 350, y: 120, width: 28, height: 180 },
    ],
    gravity: 0.13, wind: 0.02, maxFuel: 95,
    starThresholds: [2, 4, 6],
  },
  {
    id: 12,
    name: "Debris Field",
    description: "Navigate through floating debris!",
    launchX: 60, launchY: 350,
    targets: [{ x: 490, y: 200, radius: 32, points: 220 }],
    obstacles: [
      { x: 160, y: 150, width: 40, height: 40 },
      { x: 250, y: 260, width: 45, height: 45 },
      { x: 340, y: 120, width: 35, height: 35 },
      { x: 410, y: 220, width: 40, height: 40 },
    ],
    gravity: 0.13, wind: -0.04, maxFuel: 85,
    starThresholds: [2, 4, 6],
  },
  {
    id: 13,
    name: "Storm Flight",
    description: "Navigate through the storm!",
    launchX: 60, launchY: 350,
    targets: [{ x: 450, y: 280, radius: 50, points: 250 }],
    obstacles: [
      { x: 200, y: 160, width: 25, height: 180 },
      { x: 340, y: 200, width: 25, height: 160 },
    ],
    gravity: 0.11, wind: 0.04, maxFuel: 100,
    starThresholds: [2, 4, 7],
  },
  {
    id: 14,
    name: "Expert Flight",
    description: "Multiple targets to hit!",
    launchX: 60, launchY: 350,
    targets: [
      { x: 250, y: 250, radius: 40, points: 100 },
      { x: 420, y: 300, radius: 45, points: 200 },
    ],
    obstacles: [
      { x: 340, y: 200, width: 20, height: 120 },
    ],
    gravity: 0.10, wind: 0.02, maxFuel: 100,
    starThresholds: [3, 5, 8],
  },
  {
    id: 15,
    name: "Master Pilot",
    description: "The ultimate rocket challenge!",
    launchX: 60, launchY: 350,
    targets: [
      { x: 280, y: 220, radius: 38, points: 150 },
      { x: 450, y: 280, radius: 35, points: 350 },
    ],
    obstacles: [
      { x: 200, y: 150, width: 20, height: 180 },
      { x: 360, y: 180, width: 20, height: 140 },
    ],
    gravity: 0.10, wind: 0.03, maxFuel: 100,
    starThresholds: [3, 5, 8],
  },
];
const achievements = [
  { id: "first_launch", name: "Liftoff!", description: "Complete your first launch", icon: "🚀" },
  { id: "bullseye", name: "Bullseye", description: "Hit the smallest target", icon: "🎯" },
  { id: "fuel_efficient", name: "Fuel Saver", description: "Complete with 50%+ fuel", icon: "⛽" },
  { id: "perfect_pilot", name: "Perfect Pilot", description: "3 stars on any level", icon: "⭐" },
  { id: "moon_master", name: "Moon Master", description: "Complete the low gravity level", icon: "🌙" },
];

const RocketLaunch = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const { playSound } = useGameAudio();

  const [currentLevel, setCurrentLevel] = useState(0);
  const [angle, setAngle] = useState(45);
  const [power, setPower] = useState(50);
  const [rocket, setRocket] = useState<RocketState | null>(null);
  const [isLaunched, setIsLaunched] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [stars, setStars] = useState(0);
  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [earnedAchievements, setEarnedAchievements] = useState<string[]>([]);
  const [hitTargets, setHitTargets] = useState<number[]>([]);

  // Use the game progress hook for persistent progress
  const { progress, completeLevel: saveLevel, isGameCompleted, maxStars } = useGameProgress("rocket-launch");

  const level = levels[currentLevel];


  const initLevel = useCallback(() => {
    setRocket(null);
    setIsLaunched(false);
    setIsComplete(false);
    setMessage("");
    setAttempts(0);
    setAngle(45);
    setPower(50);
    setStars(0);
    setHitTargets([]);
  }, []);

  useEffect(() => {
    initLevel();
  }, [initLevel, currentLevel]);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, "#0f0f23");
    skyGrad.addColorStop(0.5, "#1a1a2e");
    skyGrad.addColorStop(1, "#16213e");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Ground
    ctx.fillStyle = "#2d4a3e";
    ctx.fillRect(0, 380, canvas.width, 20);

    // Stars
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 80; i++) {
      const x = (i * 137) % canvas.width;
      const y = (i * 73) % 250;
      const size = (i % 3) * 0.5 + 0.5;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wind and Fuel indicators are now shown in the Level Info card above the canvas
    // No longer drawn on canvas to avoid overflow issues

    // Obstacles
    ctx.fillStyle = "#4a5568";
    level.obstacles.forEach((obs) => {
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#2d3748";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    });

    // Targets
    level.targets.forEach((target, i) => {
      const isHit = hitTargets.includes(i);
      
      const grad = ctx.createRadialGradient(target.x, target.y, 0, target.x, target.y, target.radius);
      if (isHit) {
        grad.addColorStop(0, "rgba(34, 197, 94, 0.8)");
        grad.addColorStop(0.7, "rgba(34, 197, 94, 0.3)");
        grad.addColorStop(1, "rgba(34, 197, 94, 0)");
      } else {
        grad.addColorStop(0, "rgba(4, 213, 184, 0.8)");
        grad.addColorStop(0.7, "rgba(4, 213, 184, 0.3)");
        grad.addColorStop(1, "rgba(4, 213, 184, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.radius * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isHit ? "#22c55e" : "#04d5b8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(target.x, target.y, target.radius * 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(target.x, target.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = isHit ? "#22c55e" : "#04d5b8";
      ctx.fill();

      // Points label
      ctx.fillStyle = "#fff";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${target.points}pts`, target.x, target.y + target.radius + 15);
    });

    // Launch pad
    ctx.fillStyle = "#8568f8";
    ctx.fillRect(level.launchX - 20, level.launchY + 10, 40, 10);

    // Trajectory preview
    if (!isLaunched) {
      const radAngle = (angle * Math.PI) / 180;
      const velX = Math.cos(radAngle) * (power / 10);
      const velY = -Math.sin(radAngle) * (power / 10);

      ctx.strokeStyle = "rgba(133, 104, 248, 0.4)";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(level.launchX, level.launchY);

      let px = level.launchX;
      let py = level.launchY;
      let pvx = velX;
      let pvy = velY;

      for (let i = 0; i < 60; i++) {
        pvx += level.wind;
        pvy += level.gravity;
        px += pvx;
        py += pvy;
        if (py > 380 || px < 0 || px > canvas.width) break;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Launcher
      ctx.save();
      ctx.translate(level.launchX, level.launchY);
      ctx.rotate(-radAngle);
      ctx.fillStyle = "#fb597a";
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(40, 0);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Rocket trail and rocket
    if (rocket) {
      ctx.strokeStyle = "rgba(251, 89, 122, 0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      rocket.trail.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      if (rocket.active) {
        ctx.save();
        ctx.translate(rocket.x, rocket.y);
        const rocketAngle = Math.atan2(rocket.vy, rocket.vx);
        ctx.rotate(rocketAngle);

        ctx.fillStyle = "#fb597a";
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-10, -8);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 8);
        ctx.closePath();
        ctx.fill();

        if (rocket.fuel > 0) {
          ctx.fillStyle = "#f6dd69";
          ctx.beginPath();
          ctx.moveTo(-5, 0);
          ctx.lineTo(-20, -4);
          ctx.lineTo(-15, 0);
          ctx.lineTo(-20, 4);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }
    }
  }, [level, angle, power, isLaunched, rocket, hitTargets]);

  useEffect(() => {
    // When coming from the level select screen, the effect may have run before the canvas existed.
    // Re-draw once the canvas is actually mounted.
    if (showLevelSelect) return;

    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        drawScene();
      });
      return () => cancelAnimationFrame(raf2);
    });

    return () => cancelAnimationFrame(raf1);
  }, [drawScene, showLevelSelect]);

  const checkCollision = useCallback((x: number, y: number) => {
    for (const obs of level.obstacles) {
      if (x > obs.x && x < obs.x + obs.width && y > obs.y && y < obs.y + obs.height) {
        return "obstacle";
      }
    }

    for (let i = 0; i < level.targets.length; i++) {
      if (hitTargets.includes(i)) continue;
      const target = level.targets[i];
      const dx = x - target.x;
      const dy = y - target.y;
      if (Math.sqrt(dx * dx + dy * dy) < target.radius) {
        return { type: "target", index: i };
      }
    }

    if (y > 380) return "ground";
    if (x < 0 || x > 560) return "bounds";

    return null;
  }, [level, hitTargets]);

  const animate = useCallback(() => {
    setRocket((prev) => {
      if (!prev || !prev.active) return prev;

      const newVx = prev.vx + level.wind;
      const newVy = prev.vy + level.gravity;
      const newX = prev.x + newVx;
      const newY = prev.y + newVy;

      const collision = checkCollision(newX, newY);

      if (collision && typeof collision === "object" && collision.type === "target") {
        const target = level.targets[collision.index];
        setHitTargets((prev) => [...prev, collision.index]);
        setScore((s) => s + target.points);
        setMessage(`Target hit! +${target.points}`);
        playSound('collect');
        
        // Check if all targets hit
        if (hitTargets.length + 1 === level.targets.length) {
          setIsComplete(true);
          setIsLaunched(false);
          playSound('levelComplete');
          
          let earnedStars = 1;
          if (attempts <= level.starThresholds[0]) earnedStars = 3;
          else if (attempts <= level.starThresholds[1]) earnedStars = 2;
          
          setStars(earnedStars);
          if (earnedStars >= 2) playSound('star');
          
          // Save progress using the hook (this also unlocks next level)
          saveLevel(currentLevel, earnedStars);
          
          // Check achievements
          checkAchievements(earnedStars);
          
          return { ...prev, active: false };
        }
        
        return {
          ...prev,
          x: newX,
          y: newY,
          vx: newVx,
          vy: newVy,
          trail: [...prev.trail.slice(-50), { x: newX, y: newY }],
        };
      }

      if (collision) {
        setIsLaunched(false);
        const remainingTargets = level.targets.length - hitTargets.length;
        if (remainingTargets > 0 && hitTargets.length > 0) {
          setMessage(`${remainingTargets} target${remainingTargets > 1 ? 's' : ''} left!`);
        } else {
          setMessage(collision === "obstacle" ? "Hit an obstacle!" : "Missed the target!");
        }
        playSound('error');
        return { ...prev, active: false };
      }

      return {
        ...prev,
        x: newX,
        y: newY,
        vx: newVx,
        vy: newVy,
        fuel: Math.max(0, prev.fuel - 0.5),
        trail: [...prev.trail.slice(-50), { x: newX, y: newY }],
      };
    });

    animationRef.current = requestAnimationFrame(animate);
  }, [level, checkCollision, attempts, currentLevel, hitTargets, playSound, saveLevel]);

  const checkAchievements = (earnedStars: number) => {
    const newAchievements: string[] = [];
    
    if (!earnedAchievements.includes("first_launch")) {
      newAchievements.push("first_launch");
    }
    if (earnedStars === 3 && !earnedAchievements.includes("perfect_pilot")) {
      newAchievements.push("perfect_pilot");
    }
    if (level.id === 7 && !earnedAchievements.includes("moon_master")) {
      newAchievements.push("moon_master");
    }
    
    if (newAchievements.length > 0) {
      setEarnedAchievements((prev) => [...prev, ...newAchievements]);
    }
  };

  useEffect(() => {
    if (isLaunched && rocket?.active) {
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isLaunched, rocket?.active, animate]);

  const handleLaunch = () => {
    if (isLaunched || isComplete) return;

    const radAngle = (angle * Math.PI) / 180;
    const velX = Math.cos(radAngle) * (power / 10);
    const velY = -Math.sin(radAngle) * (power / 10);

    playSound('power');
    setRocket({
      x: level.launchX,
      y: level.launchY,
      vx: velX,
      vy: velY,
      fuel: level.maxFuel,
      active: true,
      trail: [{ x: level.launchX, y: level.launchY }],
    });
    setIsLaunched(true);
    setAttempts((a) => a + 1);
    setMessage("");
  };

  const handleRetry = () => {
    playSound('click');
    setRocket(null);
    setIsLaunched(false);
    setIsComplete(false);
    setMessage("");
    setHitTargets([]);
    setStars(0);
  };

  const handleNextLevel = () => {
    playSound('click');
    if (currentLevel < levels.length - 1) {
      setCurrentLevel((prev) => prev + 1);
    } else {
      setShowCertificate(true);
    }
  };

  if (showCertificate) {
    return (
      <GameCertificate
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
        gameId="rocket-launch"
        totalStars={progress.totalStars}
        maxStars={maxStars}
      />
    );
  }

  if (showLevelSelect) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto pt-8">
          {/* Header with buttons at top */}
          <div className="flex items-center justify-between mb-8">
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
            <div className="flex items-center gap-2 text-stem-yellow">
              <Trophy className="w-5 h-5" />
              <span className="font-bold">{progress.totalStars}</span>
              <Star className="w-4 h-4 fill-stem-yellow" />
            </div>
          </div>

          <header className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Rocket className="w-10 h-10 text-stem-teal" />
              <h1 className="text-3xl font-bold text-foreground">Rocket Launch</h1>
            </div>
            <p className="text-muted-foreground">Master physics and trajectory to hit targets!</p>
            
            {/* Certificate Button - under game description like other games */}
            {isGameCompleted && (
              <Button
                onClick={() => setShowCertificate(true)}
                className="mt-4 gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white"
              >
                <Award className="w-5 h-5" />
                Get Certificate
              </Button>
            )}
          </header>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
            {levels.map((lvl, i) => {
              const isUnlocked = progress.unlockedLevels.includes(i);
              const isCompleted = progress.completedLevels.includes(i);
              const levelStars = progress.starsPerLevel[i] || 0;
              
              return (
                <button
                  key={lvl.id}
                  onClick={() => {
                    setCurrentLevel(i);
                    setShowLevelSelect(false);
                  }}
                  disabled={!isUnlocked}
                  className={`relative p-4 rounded-xl border-2 transition-all ${
                    isUnlocked
                      ? "border-stem-teal/50 hover:border-stem-teal bg-card hover:bg-muted"
                      : "border-border bg-muted/50 opacity-50"
                  }`}
                >
                  <div className="text-2xl font-bold mb-2 text-foreground">
                    {isUnlocked ? lvl.id : <Lock className="w-6 h-6 mx-auto text-muted-foreground" />}
                  </div>
                  <p className="text-foreground text-sm font-medium">{lvl.name}</p>
                  <div className="flex gap-1 mt-1 justify-center">
                    {lvl.wind !== 0 && <span className="text-xs">💨</span>}
                    {lvl.targets.length > 1 && <span className="text-xs">🎯</span>}
                  </div>
                  
                  {/* Stars display */}
                  {isCompleted && (
                    <div className="flex justify-center gap-0.5 mt-2">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${s <= levelStars ? "text-stem-yellow fill-stem-yellow" : "text-muted-foreground/30"}`}
                        />
                      ))}
                    </div>
                  )}
                  
                  {/* Completed Badge */}
                  {isCompleted && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-stem-teal rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                </button>
              );
            })}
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
                className="h-full bg-stem-teal transition-all duration-500"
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
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="flex items-center gap-3">
            <Rocket className="w-6 h-6 text-stem-teal" />
            <h1 className="text-xl font-bold text-foreground">Level {level.id}</h1>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-muted border border-border rounded-lg">
            <Trophy className="w-4 h-4 text-stem-yellow" />
            <span className="text-foreground font-bold">{score}</span>
          </div>
        </div>

        {/* Level Info */}
        <div className="bg-card border border-border rounded-xl p-3 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">{level.name}</h2>
              <p className="text-muted-foreground text-sm">{level.description}</p>
            </div>
            <div className="flex items-center gap-4">
              {level.wind !== 0 && (
                <div className="text-right">
                  <p className="text-muted-foreground text-sm">Wind</p>
                  <p className="text-xl font-bold text-stem-purple">
                    {level.wind > 0 ? "→" : "←"} {Math.abs(level.wind * 100).toFixed(0)}%
                  </p>
                </div>
              )}
              <div className="text-right">
                <p className="text-muted-foreground text-sm">Fuel</p>
                <p className="text-xl font-bold text-stem-teal">{level.maxFuel}</p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground text-sm">Attempts</p>
                <p className="text-xl font-bold text-stem-coral">{attempts}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div className="relative mb-4">
          <canvas
            ref={canvasRef}
            width={560}
            height={400}
            className="w-full bg-[#0f0f23] rounded-xl border border-border"
          />

          {message && (
            <div className={`absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg ${
              isComplete ? "bg-stem-teal" : hitTargets.length > 0 ? "bg-stem-yellow" : "bg-stem-coral"
            } text-white font-bold`}>
              {message}
            </div>
          )}
          
          {isComplete && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 flex gap-1">
              {[1, 2, 3].map((s) => (
                <Star key={s} className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-white/20"}`} />
              ))}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="grid md:grid-cols-2 gap-3 mb-4">
          <div className="bg-card border border-border rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Angle</span>
              <span className="text-stem-coral font-bold">{angle}°</span>
            </div>
            <Slider
              value={[angle]}
              onValueChange={([v]) => setAngle(v)}
              min={10}
              max={90}
              step={1}
              disabled={isLaunched || isComplete}
              className="[&_[role=slider]]:bg-stem-coral"
            />
          </div>

          <div className="bg-card border border-border rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Power</span>
              <span className="text-stem-purple font-bold">{power}%</span>
            </div>
            <Slider
              value={[power]}
              onValueChange={([v]) => setPower(v)}
              min={20}
              max={120}
              step={1}
              disabled={isLaunched || isComplete}
              className="[&_[role=slider]]:bg-stem-purple"
            />
          </div>
        </div>

        {/* Complete Overlay */}
        {isComplete && (
          <div className="p-6 bg-card rounded-xl border border-stem-teal/20 text-center mb-4">
            <p className="text-2xl font-bold mb-4 text-energy">
              🎉 Target Hit!
            </p>
            <div className="flex justify-center gap-1 mb-4">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted"}`}
                />
              ))}
            </div>
            <p className="text-muted-foreground mb-4">Completed in {attempts} attempts</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleRetry} className="border-stem-coral text-stem-coral hover:bg-stem-coral hover:text-white">
                Try Again
              </Button>
              {currentLevel < levels.length - 1 ? (
                <Button 
                  onClick={handleNextLevel} 
                  className="bg-stem-teal hover:bg-stem-teal/90 gap-2"
                >
                  Next Level <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button 
                  onClick={handleNextLevel} 
                  className="bg-stem-teal hover:bg-stem-teal/90"
                >
                  Get Certificate
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Failed Overlay */}
        {!rocket?.active && !isComplete && isLaunched && (
          <div className="p-6 bg-card rounded-xl border border-destructive/20 text-center mb-4">
            <p className="text-2xl font-bold mb-4 text-destructive">
              ❌ Missed Target!
            </p>
            <p className="text-muted-foreground mb-4">Attempts: {attempts}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleRetry} className="border-stem-coral text-stem-coral hover:bg-stem-coral hover:text-white">
                Try Again
              </Button>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex justify-center gap-3 flex-wrap">
          {!isComplete && (
            <Button
              variant="outline"
              onClick={initLevel}
              className="gap-2 border-stem-teal text-stem-teal hover:bg-stem-teal hover:text-white"
              size="sm"
            >
              <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
          )}

          {!isLaunched && !isComplete && (
            <Button
              onClick={handleLaunch}
              className="gap-2 bg-stem-coral hover:bg-stem-coral/90 text-white"
            >
              <Rocket className="w-4 h-4" />
              Launch!
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RocketLaunch;

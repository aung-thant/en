import { Button } from "@/components/ui/button";
import { Home, Star, Lock, Trophy, Award, Gamepad2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { GameProgress } from "@/hooks/useGameProgress";

interface Level {
  id: number;
  name: string;
  description?: string;
}

interface LevelSelectProps {
  gameTitle: string;
  gameIcon: React.ReactNode;
  levels: Level[];
  progress: GameProgress;
  colorClass: string;
  onSelectLevel: (levelIndex: number) => void;
  onShowCertificate?: () => void;
  isGameCompleted: boolean;
}

const LevelSelect = ({
  gameTitle,
  gameIcon,
  levels,
  progress,
  colorClass,
  onSelectLevel,
  onShowCertificate,
  isGameCompleted,
}: LevelSelectProps) => {
  const navigate = useNavigate();

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; border: string; text: string; hover: string; buttonBg: string }> = {
      "stem-purple": {
        bg: "bg-stem-purple",
        border: "border-stem-purple/50 hover:border-stem-purple",
        text: "text-stem-purple",
        hover: "hover:bg-stem-purple/10",
        buttonBg: "bg-stem-purple hover:bg-stem-purple/90",
      },
      "stem-coral": {
        bg: "bg-stem-coral",
        border: "border-stem-coral/50 hover:border-stem-coral",
        text: "text-stem-coral",
        hover: "hover:bg-stem-coral/10",
        buttonBg: "bg-stem-coral hover:bg-stem-coral/90",
      },
      "mechanical": {
        bg: "bg-mechanical",
        border: "border-mechanical/50 hover:border-mechanical",
        text: "text-mechanical",
        hover: "hover:bg-mechanical/10",
        buttonBg: "bg-mechanical hover:bg-mechanical/90",
      },
      "civil": {
        bg: "bg-civil",
        border: "border-civil/50 hover:border-civil",
        text: "text-civil",
        hover: "hover:bg-civil/10",
        buttonBg: "bg-civil hover:bg-civil/90 text-white",
      },
      "electrical": {
        bg: "bg-electrical",
        border: "border-electrical/50 hover:border-electrical",
        text: "text-electrical",
        hover: "hover:bg-electrical/10",
        buttonBg: "bg-electrical hover:bg-electrical/90",
      },
      "energy": {
        bg: "bg-energy",
        border: "border-energy/50 hover:border-energy",
        text: "text-energy",
        hover: "hover:bg-energy/10",
        buttonBg: "bg-energy hover:bg-energy/90",
      },
    };
    return colors[color] || colors["energy"];
  };

  const c = getColorClasses(colorClass);

  const scrollToGames = () => {
    navigate("/#games");
    setTimeout(() => {
      const gamesSection = document.getElementById("games");
      if (gamesSection) {
        gamesSection.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto pt-8">
        {/* Header */}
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
              onClick={scrollToGames}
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

        {/* Title */}
        <div className="text-center mb-10">
          <div className={`flex items-center justify-center gap-3 mb-4 ${c.text}`}>
            {gameIcon}
            <h1 className="text-3xl font-bold text-foreground">{gameTitle}</h1>
          </div>
          <p className="text-muted-foreground">Select a level to continue your adventure!</p>
          
          {/* Certificate Button */}
          {isGameCompleted && onShowCertificate && (
            <Button
              onClick={onShowCertificate}
              className={`mt-4 gap-2 ${c.buttonBg}`}
            >
              <Award className="w-5 h-5" />
              View Certificate
            </Button>
          )}
        </div>

        {/* Levels Grid */}
        <div className="grid grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
          {levels.map((level, index) => {
            const isUnlocked = progress.unlockedLevels.includes(index);
            const isCompleted = progress.completedLevels.includes(index);
            const stars = progress.starsPerLevel[index] || 0;

            return (
              <button
                key={level.id}
                onClick={() => isUnlocked && onSelectLevel(index)}
                disabled={!isUnlocked}
                className={`relative p-4 rounded-xl border-2 transition-all ${
                  isUnlocked
                    ? `${c.border} bg-muted ${c.hover}`
                    : "border-border bg-muted/50 opacity-50 cursor-not-allowed"
                }`}
              >
                {/* Level Number */}
                <div className={`text-2xl font-bold mb-2 ${isUnlocked ? "text-foreground" : "text-muted-foreground"}`}>
                  {isUnlocked ? level.id : <Lock className="w-6 h-6 mx-auto" />}
                </div>

                {/* Level Name */}
                <p className={`text-xs truncate ${isUnlocked ? "text-muted-foreground" : "text-muted-foreground/50"}`}>
                  {level.name}
                </p>

                {/* Stars */}
                {isCompleted && (
                  <div className="flex justify-center gap-0.5 mt-2">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted-foreground/30"}`}
                      />
                    ))}
                  </div>
                )}

                {/* Completed Badge */}
                {isCompleted && (
                  <div className={`absolute -top-1 -right-1 w-4 h-4 ${c.bg} rounded-full flex items-center justify-center`}>
                    <span className="text-white text-xs">✓</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Progress Summary */}
        <div className="mt-10 p-4 bg-muted rounded-xl border border-border">
          <div className="flex justify-between items-center text-muted-foreground">
            <span>Levels Completed</span>
            <span className="font-bold text-foreground">
              {progress.completedLevels.length} / {levels.length}
            </span>
          </div>
          <div className="w-full h-2 bg-border rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full ${c.bg} transition-all duration-500`}
              style={{ width: `${(progress.completedLevels.length / levels.length) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LevelSelect;

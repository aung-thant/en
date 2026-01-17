import { useState, useEffect } from "react";
import { Gamepad2, Puzzle, Target, Sparkles, Play, Star, Bot, Rocket, Layers, Zap, Sun, Wrench, Scale, Grid3X3, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";

// Games ordered by centre grouping (original order)
const games = [
  // Mechanical (coral/pink)
  {
    id: 1,
    name: "Factory Assembly",
    description: "Assemble products in the correct order on the factory line. Learn manufacturing!",
    icon: Wrench,
    difficulty: "Easy",
    grade: 2,
    color: "coral",
    route: "/games/factory-assembly",
    features: ["Assembly Line", "Order Matching", "15 Levels"],
  },
  {
    id: 2,
    name: "Pipeline Puzzle",
    description: "Rotate pipes to connect the water flow. Master fluid mechanics through puzzles!",
    icon: Puzzle,
    difficulty: "Medium",
    grade: 5,
    color: "coral",
    route: "/games/pipeline-puzzle",
    features: ["Pipe Rotation", "Flow Physics", "Level Progression"],
  },
  {
    id: 3,
    name: "Robot Maze",
    description: "Program a robot to navigate through mazes! Learn computational thinking and logic.",
    icon: Bot,
    difficulty: "Hard",
    grade: 9,
    color: "coral",
    route: "/games/robot-maze",
    features: ["Programming Logic", "Path Planning", "Command Queue"],
  },
  // Civil (yellow)
  {
    id: 4,
    name: "Bridge Builder",
    description: "Design and test bridges using real physics. Learn structural engineering principles!",
    icon: Puzzle,
    difficulty: "Hard",
    grade: 12,
    color: "yellow",
    route: "/games/bridge-builder",
    features: ["Physics Simulation", "Multiple Levels", "Score System"],
  },
  {
    id: 5,
    name: "Structure Stack",
    description: "Stack blocks precisely to build the tallest tower. Test your timing and precision!",
    icon: Layers,
    difficulty: "Medium",
    grade: 7,
    color: "yellow",
    route: "/games/structure-stack",
    features: ["Timing Challenge", "Height Score", "Progressive Difficulty"],
  },
  {
    id: 6,
    name: "Load Balancer",
    description: "Balance weights on beams to learn structural equilibrium and load distribution!",
    icon: Scale,
    difficulty: "Easy",
    grade: 4,
    color: "yellow",
    route: "/games/load-balancer",
    features: ["Weight Physics", "Balance Puzzles", "Level System"],
  },
  // Electrical (purple)
  {
    id: 7,
    name: "Circuit Quest",
    description: "Match electronic components to complete circuits. Test your memory while learning!",
    icon: Sparkles,
    difficulty: "Easy",
    grade: 3,
    color: "purple",
    route: "/games/circuit-quest",
    features: ["Memory Training", "Timer Challenge", "Best Score Tracking"],
  },
  {
    id: 8,
    name: "Wire Connect",
    description: "Connect matching colored wires to complete electrical circuits!",
    icon: Zap,
    difficulty: "Easy",
    grade: 1,
    color: "purple",
    route: "/games/wire-connect",
    features: ["Pattern Matching", "Color Coding", "Level Progression"],
  },
  {
    id: 9,
    name: "Power Grid",
    description: "Build power lines to connect buildings to the power source efficiently!",
    icon: Grid3X3,
    difficulty: "Medium",
    grade: 6,
    color: "purple",
    route: "/games/power-grid",
    features: ["Grid Planning", "Resource Management", "Efficiency Score"],
  },
  // Energy (teal)
  {
    id: 10,
    name: "Energy Race",
    description: "Build renewable energy sources to power cities! Manage resources and reach power goals.",
    icon: Target,
    difficulty: "Hard",
    grade: 11,
    color: "teal",
    route: "/games/energy-race",
    features: ["Resource Management", "Timer Mode", "Eco Challenges"],
  },
  {
    id: 11,
    name: "Solar Collector",
    description: "Angle solar panels to collect maximum sunlight. Learn about solar energy harvesting!",
    icon: Sun,
    difficulty: "Hard",
    grade: 10,
    color: "teal",
    route: "/games/solar-collector",
    features: ["Angle Physics", "Energy Tracking", "Time Challenge"],
  },
  {
    id: 12,
    name: "Rocket Launch",
    description: "Master physics trajectories! Adjust angle and power to hit targets across obstacles.",
    icon: Rocket,
    difficulty: "Medium",
    grade: 8,
    color: "teal",
    route: "/games/rocket-launch",
    features: ["Physics Simulation", "Wind Effects", "Trajectory Preview"],
  },
];

const GamesSection = () => {
  const location = useLocation();
  const [showAll, setShowAll] = useState(false);

  // Auto-expand when navigating to /#games
  useEffect(() => {
    if (location.hash === "#games") {
      setShowAll(true);
    }
  }, [location.hash]);

  const displayedGames = showAll ? games : games.slice(0, 6);

  const handleExploreGames = () => {
    setShowAll(true);
  };

  const handleShowLess = () => {
    setShowAll(false);
    // Scroll back to games section header
    const gamesSection = document.querySelector('#games');
    if (gamesSection) {
      gamesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="games" className="py-20 lg:py-32 bg-muted relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-20 right-10 w-40 h-40 bg-stem-teal/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-10 w-60 h-60 bg-stem-yellow/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-flex items-center gap-2 px-4 py-2 bg-stem-teal/10 text-stem-teal rounded-full text-sm font-medium mb-4">
            <Gamepad2 className="w-4 h-4" />
            Interactive Learning
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Learn Through <span className="text-stem-teal">Play</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover engineering concepts through our collection of interactive games. 
            Challenge yourself, compete with friends, and learn while having fun!
          </p>
        </div>

        {/* Games Grid */}
        <div id="games-grid" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-12">
          {displayedGames.map((game, index) => (
            <GameCard key={game.id} game={game} index={index} />
          ))}
        </div>

        {/* CTA */}
        <div className="text-center">
          {!showAll ? (
            <Button 
              size="lg" 
              className="bg-stem-teal hover:bg-stem-teal/90 text-primary-foreground gap-2 group"
              onClick={handleExploreGames}
            >
              <Play className="w-5 h-5" />
              Explore All Games
              <span className="px-2 py-0.5 bg-primary-foreground/20 rounded text-xs font-bold">12</span>
            </Button>
          ) : (
            <Button 
              size="lg" 
              variant="outline"
              className="border-stem-teal text-stem-teal hover:bg-stem-teal hover:text-primary-foreground gap-2"
              onClick={handleShowLess}
            >
              <ChevronUp className="w-5 h-5" />
              Show Less
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};

interface GameCardProps {
  game: typeof games[0];
  index: number;
}

const GameCard = ({ game, index }: GameCardProps) => {
  const navigate = useNavigate();
  const Icon = game.icon;

  const colorClasses = {
    teal: {
      bg: "bg-stem-teal",
      light: "bg-stem-teal/10",
      text: "text-stem-teal",
      border: "border-stem-teal/20",
    },
    purple: {
      bg: "bg-stem-purple",
      light: "bg-stem-purple/10",
      text: "text-stem-purple",
      border: "border-stem-purple/20",
    },
    coral: {
      bg: "bg-stem-coral",
      light: "bg-stem-coral/10",
      text: "text-stem-coral",
      border: "border-stem-coral/20",
    },
    yellow: {
      bg: "bg-stem-yellow",
      light: "bg-stem-yellow/10",
      text: "text-stem-yellow",
      border: "border-stem-yellow/20",
    },
  };

  const colors = colorClasses[game.color as keyof typeof colorClasses];

  const handlePlay = () => {
    if (game.route) {
      navigate(game.route);
    }
  };

  return (
    <div 
      className={`group relative p-6 rounded-2xl bg-card border ${colors.border} card-hover overflow-hidden`}
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      {/* Hover Effect */}
      <div className={`absolute inset-0 ${colors.light} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />

      {/* Content */}
      <div className="relative">
        {/* Icon & Badge */}
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
            <Icon className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="flex items-center gap-1">
            <Star className={`w-4 h-4 ${colors.text} fill-current`} />
            <Star className={`w-4 h-4 ${colors.text} fill-current`} />
            <Star className={`w-4 h-4 ${colors.text} fill-current`} />
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="text-xl font-bold text-foreground mb-2">
          {game.name}
        </h3>
        <p className="text-muted-foreground text-sm mb-4">
          {game.description}
        </p>

        {/* Meta */}
        <div className="flex items-center gap-3 mb-4">
          <span className={`px-2 py-1 rounded-md text-xs font-medium ${colors.light} ${colors.text}`}>
            {game.difficulty}
          </span>
          <span className="text-xs text-muted-foreground">
            Grade {game.grade}
          </span>
        </div>

        {/* Play Button */}
        <Button 
          onClick={handlePlay}
          disabled={!game.route}
          className={`w-full ${colors.bg} hover:opacity-90 text-primary-foreground gap-2 group/btn disabled:opacity-50`}
        >
          <Play className="w-4 h-4 group-hover/btn:scale-125 transition-transform" />
          {game.route ? "Play Now" : "Coming Soon"}
        </Button>
      </div>
    </div>
  );
};

export default GamesSection;

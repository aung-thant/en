import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Home, RotateCcw, Play, Trophy, Puzzle, Trash2, Star, ChevronRight, Car, Gamepad2, Award, Lock, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useGameProgress } from "@/hooks/useGameProgress";
import { useGameAudio } from "@/hooks/useGameAudio";
import GameCertificate from "./GameCertificate";

interface Node {
  id: string;
  x: number;
  y: number;
  fixed: boolean;
}

interface Beam {
  id: string;
  startNode: string;
  endNode: string;
  stress: number;
  material: MaterialType;
}

type MaterialType = "wood" | "steel" | "cable";

interface Material {
  name: string;
  color: string;
  strength: number;
  cost: number;
  weight: number;
}

const MATERIALS: Record<MaterialType, Material> = {
  wood: { name: "Wood", color: "#8B4513", strength: 0.6, cost: 30, weight: 1.0 },
  steel: { name: "Steel", color: "#4A5568", strength: 1.0, cost: 80, weight: 1.5 },
  cable: { name: "Cable", color: "#1E3A8A", strength: 0.8, cost: 50, weight: 0.3 },
};

interface Level {
  id: number;
  name: string;
  description: string;
  budget: number;
  gap: number;
  height: number;
  vehicleWeight: "light" | "medium" | "heavy";
  windStrength: number;
  starThresholds: [number, number, number];
  requiredMaterials?: MaterialType[]; // Materials that must be used
  hint?: string;
}

const LEVELS: Level[] = [
  { id: 1, name: "Simple Span", description: "Connect with wood beams", budget: 400, gap: 150, height: 0, vehicleWeight: "light", windStrength: 0, starThresholds: [250, 150, 0], requiredMaterials: ["wood"], hint: "Wood is cheap and works for light loads" },
  { id: 2, name: "Wooden Bridge", description: "Build a wider wooden bridge", budget: 450, gap: 200, height: 0, vehicleWeight: "light", windStrength: 0, starThresholds: [250, 150, 0], requiredMaterials: ["wood"], hint: "Add support beams for stability" },
  { id: 3, name: "Steel Introduction", description: "Try using steel for strength", budget: 600, gap: 180, height: 0, vehicleWeight: "medium", windStrength: 0, starThresholds: [300, 180, 0], requiredMaterials: ["steel"], hint: "Steel is stronger but costs more" },
  { id: 4, name: "Mixed Materials", description: "Combine wood and steel", budget: 700, gap: 250, height: 0, vehicleWeight: "medium", windStrength: 0, starThresholds: [350, 200, 0], hint: "Use steel where stress is highest" },
  { id: 5, name: "Cable Basics", description: "Learn to use suspension cables", budget: 650, gap: 220, height: 0, vehicleWeight: "light", windStrength: 0, starThresholds: [300, 180, 0], requiredMaterials: ["cable"], hint: "Cables work great for suspension" },
  { id: 6, name: "Valley Crossing", description: "Build over a valley using cables", budget: 800, gap: 280, height: 50, vehicleWeight: "medium", windStrength: 0, starThresholds: [350, 200, 0], requiredMaterials: ["cable", "steel"], hint: "Use Steel beams for the main deck, then add Cables from the top anchors for suspension support" },
  { id: 7, name: "Windy Wood", description: "Light wind - wood or cables?", budget: 900, gap: 200, height: 0, vehicleWeight: "light", windStrength: 0.15, starThresholds: [400, 280, 0], requiredMaterials: ["wood", "cable"], hint: "Cables resist wind better than wood" },
  { id: 8, name: "Heavy Duty", description: "Steel required for heavy trucks", budget: 1000, gap: 300, height: 0, vehicleWeight: "heavy", windStrength: 0, starThresholds: [400, 250, 0], requiredMaterials: ["steel"], hint: "Heavy loads need steel strength" },
  { id: 9, name: "Suspension Bridge", description: "Build a cable suspension bridge", budget: 1100, gap: 350, height: 60, vehicleWeight: "medium", windStrength: 0.2, starThresholds: [450, 280, 0], requiredMaterials: ["cable", "steel"], hint: "Suspend the deck from cables above" },
  { id: 10, name: "Truss Master", description: "Build triangular truss patterns", budget: 1200, gap: 280, height: 0, vehicleWeight: "heavy", windStrength: 0.15, starThresholds: [400, 250, 0], hint: "TRIANGULAR TRUSS PATTERN: Create a series of triangles along the bridge. Connect bottom anchors with steel, add nodes above the deck, then connect diagonally to form triangles. Triangles distribute load evenly!" },
  { id: 11, name: "Warren Truss", description: "Alternating diagonal pattern", budget: 1300, gap: 320, height: 0, vehicleWeight: "heavy", windStrength: 0.18, starThresholds: [420, 280, 0], hint: "WARREN TRUSS: Add nodes along the top AND bottom. Connect with alternating diagonals forming a zigzag pattern. Each triangle shares sides with neighbors - this is how real bridges work!" },
  { id: 12, name: "Howe Truss", description: "Vertical + diagonal supports", budget: 1400, gap: 350, height: 30, vehicleWeight: "heavy", windStrength: 0.22, starThresholds: [450, 300, 0], hint: "HOWE TRUSS: Create vertical members between top and bottom chords, then add diagonals sloping toward the center. Verticals handle compression, diagonals handle tension!" },
  { id: 13, name: "Pratt Truss", description: "Optimized for heavy loads", budget: 1500, gap: 380, height: 40, vehicleWeight: "heavy", windStrength: 0.25, starThresholds: [480, 320, 0], hint: "PRATT TRUSS: Opposite of Howe - diagonals slope AWAY from center. Use STEEL for the bottom chord and verticals, CABLES for the diagonals. This design excels under heavy moving loads!" },
  { id: 14, name: "Suspension Master", description: "Cable suspension with truss deck", budget: 1800, gap: 400, height: 60, vehicleWeight: "heavy", windStrength: 0.30, starThresholds: [550, 380, 0], hint: "SUSPENSION + TRUSS: Main cables from top anchors to deck center, then build a triangular truss deck below using steel. The cables carry the load while the truss keeps the deck rigid!" },
  { id: 15, name: "Ultimate Engineer", description: "Combine all techniques", budget: 2200, gap: 450, height: 80, vehicleWeight: "heavy", windStrength: 0.35, starThresholds: [650, 450, 0], hint: "HYBRID DESIGN: Use suspension cables from top anchors, then build a full Warren or Pratt truss deck. Add extra triangular supports near the anchors. Every beam must serve a structural purpose - no wasted material!" },
];

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 450;
const GROUND_Y = 320;

const BridgeBuilder = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  const { progress, completeLevel } = useGameProgress("bridge-builder");
  const { playSound } = useGameAudio();
  
  const [currentLevel, setCurrentLevel] = useState(0);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [beams, setBeams] = useState<Beam[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialType>("wood");
  const [budget, setBudget] = useState(LEVELS[0].budget);
  const [isSimulating, setIsSimulating] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "fail" | null>(null);
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);
  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [vehiclePos, setVehiclePos] = useState(-50);
  const [vehicleY, setVehicleY] = useState(0);
  const [failReason, setFailReason] = useState("");
  const [showCertificate, setShowCertificate] = useState(false);
  const [bridgeBroken, setBridgeBroken] = useState(false);

  const level = LEVELS[currentLevel];

  const initializeLevel = useCallback(() => {
    const levelData = LEVELS[currentLevel];
    const leftBankX = (CANVAS_WIDTH - levelData.gap) / 2;
    const rightBankX = (CANVAS_WIDTH + levelData.gap) / 2;
    const baseY = GROUND_Y - levelData.height;

    const initialNodes: Node[] = [
      { id: "left-top", x: leftBankX, y: baseY - 60, fixed: true },
      { id: "left-bottom", x: leftBankX, y: baseY - 10, fixed: true },
      { id: "right-top", x: rightBankX, y: baseY - 60, fixed: true },
      { id: "right-bottom", x: rightBankX, y: baseY - 10, fixed: true },
    ];

    setNodes(initialNodes);
    setBeams([]);
    setBudget(levelData.budget);
    setIsSimulating(false);
    setTestResult(null);
    setSelectedNode(null);
    setStars(0);
    setVehiclePos(-50);
    setVehicleY(0);
    setFailReason("");
    setBridgeBroken(false);
    // Set default material based on level requirements
    if (levelData.requiredMaterials?.length === 1) {
      setSelectedMaterial(levelData.requiredMaterials[0]);
    } else {
      setSelectedMaterial("wood");
    }
  }, [currentLevel]);

  useEffect(() => {
    initializeLevel();
  }, [initializeLevel]);

  // Draw on canvas - runs immediately and on every state change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || showLevelSelect) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const levelData = LEVELS[currentLevel];
    const leftBankX = (CANVAS_WIDTH - levelData.gap) / 2;
    const rightBankX = (CANVAS_WIDTH + levelData.gap) / 2;
    const baseY = GROUND_Y - levelData.height;

    // Sky gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGradient.addColorStop(0, "#87CEEB");
    skyGradient.addColorStop(1, "#E0F2FE");
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Mountains/hills in background
    ctx.fillStyle = "#6B8E23";
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.quadraticCurveTo(100, 100, 200, 180);
    ctx.quadraticCurveTo(300, 80, 400, 150);
    ctx.quadraticCurveTo(500, 60, 600, 140);
    ctx.quadraticCurveTo(650, 100, 700, 180);
    ctx.lineTo(700, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Banks/cliffs
    ctx.fillStyle = "#92400E";
    ctx.fillRect(0, baseY, leftBankX, CANVAS_HEIGHT - baseY);
    ctx.fillRect(rightBankX, baseY, CANVAS_WIDTH - rightBankX, CANVAS_HEIGHT - baseY);

    // Grass on banks
    ctx.fillStyle = "#22C55E";
    ctx.fillRect(0, baseY - 10, leftBankX, 15);
    ctx.fillRect(rightBankX, baseY - 10, CANVAS_WIDTH - rightBankX, 15);

    // Water/valley floor
    if (levelData.height > 0) {
      ctx.fillStyle = "#3B82F6";
      ctx.fillRect(leftBankX, GROUND_Y, levelData.gap, CANVAS_HEIGHT - GROUND_Y);
    } else {
      ctx.fillStyle = "#0EA5E9";
      ctx.fillRect(leftBankX, baseY, levelData.gap, 100);
    }

    // Wind indicator
    if (levelData.windStrength > 0) {
      ctx.fillStyle = "#64748B";
      ctx.font = "14px sans-serif";
      const windArrow = "💨".repeat(Math.ceil(levelData.windStrength * 3));
      ctx.fillText(`Wind: ${windArrow}`, 20, 25);
    }

    // Draw beams
    beams.forEach((beam) => {
      const startNode = nodes.find((n) => n.id === beam.startNode);
      const endNode = nodes.find((n) => n.id === beam.endNode);
      if (startNode && endNode) {
        ctx.beginPath();
        ctx.moveTo(startNode.x, startNode.y);
        ctx.lineTo(endNode.x, endNode.y);
        
        const material = MATERIALS[beam.material];
        if (isSimulating) {
          const stressColor = beam.stress > 0.9 ? "#EF4444" : beam.stress > 0.7 ? "#F59E0B" : "#22C55E";
          ctx.strokeStyle = stressColor;
          ctx.lineWidth = beam.material === "cable" ? 3 : 6;
        } else {
          ctx.strokeStyle = material.color;
          ctx.lineWidth = beam.material === "cable" ? 3 : 6;
        }
        
        if (beam.material === "cable") {
          ctx.setLineDash([5, 3]);
        } else {
          ctx.setLineDash([]);
        }
        
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Draw nodes
    nodes.forEach((node) => {
      if (selectedNode === node.id) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(245, 158, 11, 0.3)";
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, 12, 0, Math.PI * 2);
      
      if (node.fixed) {
        ctx.fillStyle = "#6366F1";
      } else if (selectedNode === node.id) {
        ctx.fillStyle = "#F59E0B";
      } else {
        ctx.fillStyle = "#10B981";
      }
      
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Draw vehicle during simulation
    if (isSimulating && vehiclePos > -50) {
      const carBaseY = baseY - 35 + vehicleY;
      ctx.fillStyle = levelData.vehicleWeight === "heavy" ? "#DC2626" : levelData.vehicleWeight === "medium" ? "#F59E0B" : "#22C55E";
      
      // Simple car shape - rotates slightly when falling
      if (bridgeBroken && vehicleY > 0) {
        ctx.save();
        ctx.translate(vehiclePos, carBaseY);
        ctx.rotate(Math.min(vehicleY / 100, 0.5));
        ctx.fillRect(-25, 0, 50, 20);
        ctx.fillRect(-15, -15, 30, 15);
        ctx.fillStyle = "#1F2937";
        ctx.beginPath();
        ctx.arc(-15, 20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(15, 20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillRect(vehiclePos - 25, carBaseY, 50, 20);
        ctx.fillRect(vehiclePos - 15, carBaseY - 15, 30, 15);
        ctx.fillStyle = "#1F2937";
        ctx.beginPath();
        ctx.arc(vehiclePos - 15, carBaseY + 20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(vehiclePos + 15, carBaseY + 20, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw broken beams indicator
    if (bridgeBroken) {
      ctx.fillStyle = "rgba(220, 38, 38, 0.3)";
      ctx.fillRect(leftBankX, baseY - 70, levelData.gap, 80);
    }

    // Instructions
    ctx.fillStyle = "#64748B";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Click to add nodes • Click nodes to connect with beams", CANVAS_WIDTH / 2, CANVAS_HEIGHT - 10);

  }, [nodes, beams, selectedNode, isSimulating, currentLevel, vehiclePos, vehicleY, bridgeBroken, showLevelSelect]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isSimulating) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const clickedNode = nodes.find(
      (node) => Math.sqrt((node.x - x) ** 2 + (node.y - y) ** 2) < 20
    );

    if (clickedNode) {
      playSound('click');
      if (selectedNode && selectedNode !== clickedNode.id) {
        const beamExists = beams.some(
          (b) =>
            (b.startNode === selectedNode && b.endNode === clickedNode.id) ||
            (b.startNode === clickedNode.id && b.endNode === selectedNode)
        );

        const materialCost = MATERIALS[selectedMaterial].cost;
        if (!beamExists && budget >= materialCost) {
          const newBeam: Beam = {
            id: `beam-${Date.now()}`,
            startNode: selectedNode,
            endNode: clickedNode.id,
            stress: 0,
            material: selectedMaterial,
          };
          setBeams((prev) => [...prev, newBeam]);
          setBudget((b) => b - materialCost);
          playSound('connect');
        }
        setSelectedNode(null);
      } else if (selectedNode === clickedNode.id) {
        setSelectedNode(null);
      } else {
        setSelectedNode(clickedNode.id);
      }
    } else {
      const levelData = LEVELS[currentLevel];
      const baseY = GROUND_Y - levelData.height;
      const isInBuildArea = y > 50 && y < baseY - 5;

      if (isInBuildArea && budget >= 20) {
        const newNode: Node = {
          id: `node-${Date.now()}`,
          x,
          y,
          fixed: false,
        };
        setNodes((prev) => [...prev, newNode]);
        setBudget((b) => b - 20);
        setSelectedNode(newNode.id);
        playSound('click');
      }
    }
  }, [nodes, beams, selectedNode, budget, isSimulating, currentLevel, selectedMaterial]);

  const simulateBridge = async () => {
    setIsSimulating(true);
    setTestResult(null);
    setVehiclePos(-50);
    setVehicleY(0);
    setFailReason("");
    setBridgeBroken(false);

    const levelData = LEVELS[currentLevel];
    const leftBankX = (CANVAS_WIDTH - levelData.gap) / 2;
    const rightBankX = (CANVAS_WIDTH + levelData.gap) / 2;
    const baseY = GROUND_Y - levelData.height;

    // Check connectivity
    const hasLeftConnection = beams.some((b) => {
      const start = nodes.find((n) => n.id === b.startNode);
      const end = nodes.find((n) => n.id === b.endNode);
      return start?.id.startsWith("left") || end?.id.startsWith("left");
    });

    const hasRightConnection = beams.some((b) => {
      const start = nodes.find((n) => n.id === b.startNode);
      const end = nodes.find((n) => n.id === b.endNode);
      return start?.id.startsWith("right") || end?.id.startsWith("right");
    });

    if (!hasLeftConnection || !hasRightConnection || beams.length < 2) {
      setFailReason("Bridge not connected to both sides! Connect beams from the left anchor points to the right anchor points.");
      playSound('gameOver');
      setTimeout(() => {
        setTestResult("fail");
        setIsSimulating(false);
      }, 1000);
      return;
    }

    // Check required materials
    if (levelData.requiredMaterials) {
      const usedMaterials = new Set(beams.map(b => b.material));
      const missing = levelData.requiredMaterials.filter(m => !usedMaterials.has(m));
      if (missing.length > 0) {
        const materialNames = missing.map(m => MATERIALS[m].name).join(" and ");
        setFailReason(`This level requires ${materialNames}! Select the material below before adding beams.`);
        playSound('gameOver');
        setTimeout(() => {
          setTestResult("fail");
          setIsSimulating(false);
        }, 1000);
        return;
      }
    }

    // Vehicle weight multiplier - heavier for advanced levels
    const vehicleWeight = levelData.vehicleWeight === "heavy" ? 0.95 : levelData.vehicleWeight === "medium" ? 0.6 : 0.35;
    let bridgeFailed = false;
    let failPos = 0;
    
    // Check for triangular support structures (levels 10+)
    const isAdvancedLevel = currentLevel >= 9;
    let triangleCount = 0;
    
    if (isAdvancedLevel) {
      // Count triangular patterns in the bridge
      const nodePositions = nodes.map(n => ({ id: n.id, x: n.x, y: n.y }));
      for (let i = 0; i < beams.length; i++) {
        for (let j = i + 1; j < beams.length; j++) {
          for (let k = j + 1; k < beams.length; k++) {
            const b1 = beams[i], b2 = beams[j], b3 = beams[k];
            const nodesInvolved = new Set([b1.startNode, b1.endNode, b2.startNode, b2.endNode, b3.startNode, b3.endNode]);
            if (nodesInvolved.size === 3) {
              // These 3 beams form a triangle
              triangleCount++;
            }
          }
        }
      }
      
      // Require minimum triangles for advanced levels
      const minTriangles = Math.max(2, Math.floor((currentLevel - 8) * 1.5));
      if (triangleCount < minTriangles) {
        setFailReason(`Bridge needs more triangular support structures! You have ${triangleCount} triangle(s), but need at least ${minTriangles}. Triangles are the strongest shape in engineering - they distribute load evenly and prevent collapse.`);
        playSound('gameOver');
        setTimeout(() => {
          setTestResult("fail");
          setIsSimulating(false);
        }, 1000);
        return;
      }
    }
    
    // Simulate vehicle crossing
    for (let pos = leftBankX - 30; pos <= rightBankX + 30; pos += 4) {
      if (bridgeFailed) break;
      
      setVehiclePos(pos);
      
      // Calculate stress on beams
      const simulatedBeams = beams.map((beam) => {
        const startNode = nodes.find((n) => n.id === beam.startNode);
        const endNode = nodes.find((n) => n.id === beam.endNode);
        
        if (!startNode || !endNode) return beam;
        
        // Distance from vehicle
        const beamCenterX = (startNode.x + endNode.x) / 2;
        const distFromVehicle = Math.abs(beamCenterX - pos);
        const vehicleStress = distFromVehicle < 120 ? (1 - distFromVehicle / 120) * vehicleWeight : 0;
        
        // Wind stress - cables resist wind better
        const windResistance = beam.material === "cable" ? 0.7 : (beam.material === "steel" ? 0.5 : 0.3);
        const windStress = levelData.windStrength * 0.4 * (1 - windResistance);
        
        // Beam length affects stress - longer beams are weaker
        const beamLength = Math.sqrt(Math.pow(endNode.x - startNode.x, 2) + Math.pow(endNode.y - startNode.y, 2));
        const lengthPenalty = Math.max(0, (beamLength - 80) / 300) * 0.25;
        
        // Material strength
        const materialStrength = MATERIALS[beam.material].strength;
        
        // Triangle bonus - beams that are part of triangles get stress reduction
        const triangleBonus = isAdvancedLevel && triangleCount > 0 ? 0.85 : 1.0;
        
        // Calculate stress - harder for advanced levels
        const difficultyMultiplier = isAdvancedLevel ? 0.9 : 0.7;
        const baseStress = (vehicleStress + windStress + lengthPenalty) * difficultyMultiplier * triangleBonus;
        const totalStress = Math.min(1, baseStress / materialStrength);
        
        return { ...beam, stress: totalStress + Math.random() * 0.05 };
      });
      
      setBeams(simulatedBeams);
      
      // Check for failure when vehicle is on bridge
      if (pos > leftBankX && pos < rightBankX) {
        const maxStress = Math.max(...simulatedBeams.map((b) => b.stress));
        if (maxStress > 0.95) {
          bridgeFailed = true;
          failPos = pos;
          setBridgeBroken(true);
          playSound('gameOver');
        }
      }
      
      await new Promise((r) => setTimeout(r, 40));
    }

    // If bridge failed, animate car sinking
    if (bridgeFailed) {
      for (let sinkY = 0; sinkY <= 150; sinkY += 8) {
        setVehicleY(sinkY);
        await new Promise((r) => setTimeout(r, 50));
      }
      const advancedHint = currentLevel >= 9 
        ? " For advanced levels, use TRIANGULAR TRUSS patterns - they're the strongest structural shape! Each triangle distributes load across all three sides."
        : "";
      setFailReason(`Bridge collapsed under the vehicle's weight!${advancedHint}`);
      setTestResult("fail");
      setIsSimulating(false);
      return;
    }

    // Success!
    setTestResult("success");
    setIsSimulating(false);
    playSound('levelComplete');
    
    let earnedStars = 1;
    if (budget >= levelData.starThresholds[0]) earnedStars = 3;
    else if (budget >= levelData.starThresholds[1]) earnedStars = 2;
    
    setStars(earnedStars);
    if (earnedStars >= 2) playSound('star');
    const levelScore = Math.max(100, budget * 2);
    setScore((s) => s + levelScore);
    
    completeLevel(currentLevel, earnedStars);
  };

  const nextLevel = () => {
    playSound('click');
    if (currentLevel < LEVELS.length - 1) {
      setCurrentLevel((l) => l + 1);
    }
  };

  const handleRetry = () => {
    playSound('click');
    initializeLevel();
  };

  if (showCertificate) {
    return (
      <GameCertificate
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
        gameId="bridge-builder"
        totalStars={progress.totalStars}
        maxStars={LEVELS.length * 3}
      />
    );
  }

  if (showLevelSelect) {
    return (
      <div className="min-h-screen bg-background pt-20 pb-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div className="flex gap-2">
              <Link to="/"><Button className="bg-stem-teal hover:bg-stem-teal/90 text-white"><Home className="w-5 h-5 mr-2" />Home</Button></Link>
              <Button onClick={() => { navigate("/#games"); setTimeout(() => document.getElementById("games")?.scrollIntoView({ behavior: "smooth" }), 100); }} className="bg-stem-teal hover:bg-stem-teal/90 text-white"><Gamepad2 className="w-5 h-5 mr-2" />All Games</Button>
            </div>
            <div className="flex items-center gap-2 text-stem-yellow"><Trophy className="w-5 h-5" /><span className="font-bold">{progress.totalStars}</span><Star className="w-4 h-4 fill-stem-yellow" /></div>
          </div>
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-civil/10 text-civil rounded-full text-sm font-medium mb-4"><Puzzle className="w-4 h-4" />Bridge Builder</div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">Select Level</h1>
            <p className="text-muted-foreground">Build bridges to support vehicles crossing gaps!</p>
            {progress.completedLevels.length >= LEVELS.length && (
              <Button onClick={() => setShowCertificate(true)} className="mt-4 gap-2 bg-civil hover:bg-civil/90 text-white"><Award className="w-5 h-5" />View Certificate</Button>
            )}
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {LEVELS.map((lvl, i) => (
                <button key={lvl.id} onClick={() => { setCurrentLevel(i); setShowLevelSelect(false); }} disabled={!progress.unlockedLevels.includes(i)}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${progress.unlockedLevels.includes(i) ? "border-civil hover:border-civil bg-card hover:bg-civil/10" : "border-border bg-muted/50 opacity-50"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-lg text-foreground">{lvl.id}</span>
                    <div className="flex gap-1">
                      {!progress.unlockedLevels.includes(i) && <Lock className="w-5 h-5 text-muted-foreground" />}
                      {lvl.vehicleWeight === "heavy" && <span>🚛</span>}
                      {lvl.windStrength > 0 && <span>💨</span>}
                    </div>
                  </div>
                  <p className="font-medium text-foreground text-sm">{lvl.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{lvl.description}</p>
                  {lvl.requiredMaterials && <p className="text-xs text-stem-purple mt-1">Materials: {lvl.requiredMaterials.join(", ")}</p>}
                  {progress.completedLevels.includes(i) && (
                    <div className="flex gap-0.5 mt-2">{[1,2,3].map(s => <Star key={s} className={`w-3 h-3 ${s <= (progress.starsPerLevel[i] || 0) ? "text-stem-yellow fill-stem-yellow" : "text-muted-foreground/30"}`} />)}</div>
                  )}
                </button>
              ))}
            </div>
            
            {/* Progress Summary */}
            <div className="p-4 bg-muted rounded-xl border border-border">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Levels Completed</span>
                <span className="font-bold text-foreground">
                  {progress.completedLevels.length} / {LEVELS.length}
                </span>
              </div>
              <div className="w-full h-2 bg-border rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full bg-civil transition-all duration-500"
                  style={{ width: `${(progress.completedLevels.length / LEVELS.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-civil/10 text-civil rounded-full text-sm font-medium mb-2">
            <Puzzle className="w-4 h-4" />
            Level {level.id}: {level.name}
          </div>
          <p className="text-muted-foreground text-sm">{level.description}</p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-4">
          <Button 
            onClick={() => setShowLevelSelect(true)} 
            className="gap-1 sm:gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Levels</span>
          </Button>
          <div className="flex items-center gap-2 px-3 py-2 bg-card rounded-xl border border-border">
            <span className="font-semibold text-foreground text-sm">💰 ${budget}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-stem-purple/10 rounded-xl border border-stem-purple/20">
            <Trophy className="w-4 h-4 text-stem-purple" />
            <span className="font-semibold text-stem-purple text-sm">{score}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-card rounded-xl border border-border">
            <Car className="w-4 h-4" />
            <span className="text-sm text-foreground">{level.vehicleWeight}</span>
          </div>
          <Button 
            variant="outline" 
            onClick={initializeLevel} 
            className="gap-1 sm:gap-2 border-civil text-civil hover:bg-civil hover:text-white text-xs sm:text-sm px-2 sm:px-4"
            size="sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
          <Button onClick={simulateBridge} disabled={isSimulating || beams.length === 0} className="gap-2 bg-stem-teal hover:bg-stem-teal/90 text-white">
            <Play className="w-4 h-4" />
            Test
          </Button>
        </div>

        {/* Material Selector */}
        <div className="flex justify-center gap-2 mb-4">
          {(Object.entries(MATERIALS) as [MaterialType, Material][]).map(([type, mat]) => (
            <button
              key={type}
              onClick={() => setSelectedMaterial(type)}
              disabled={isSimulating || budget < mat.cost}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all ${
                selectedMaterial === type
                  ? "border-stem-purple bg-stem-purple/10"
                  : "border-border bg-card hover:border-stem-purple/50"
              } ${budget < mat.cost ? "opacity-50" : ""}`}
            >
              <div className="w-4 h-4 rounded" style={{ backgroundColor: mat.color }} />
              <div className="text-left">
                <p className="font-semibold text-xs text-foreground">{mat.name}</p>
                <p className="text-xs text-muted-foreground">${mat.cost} • {Math.round(mat.strength * 100)}% str</p>
              </div>
            </button>
          ))}
        </div>

        <div className="text-center mb-2 text-sm text-muted-foreground">
          <p>🟣 Purple = Fixed anchors • 🟢 Green = Your nodes ($20) • Beams cost varies by material</p>
        </div>

        <div className="flex justify-center mb-4">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onClick={handleCanvasClick}
            className="border-2 border-border rounded-xl shadow-lg cursor-crosshair"
            style={{ maxWidth: "100%", height: "auto" }}
          />
        </div>

        {testResult && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-card border border-border rounded-2xl p-8 max-w-md text-center animate-scale-in shadow-xl">
              <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${
                testResult === "success" ? "bg-gradient-to-br from-stem-teal to-stem-purple" : "bg-gradient-to-br from-stem-coral to-stem-yellow"
              }`}>
                {testResult === "success" ? <Trophy className="w-10 h-10 text-white" /> : <Trash2 className="w-10 h-10 text-white" />}
              </div>
              
              {testResult === "success" && (
                <div className="flex justify-center gap-1 mb-4">
                  {[1, 2, 3].map((s) => (
                    <Star key={s} className={`w-8 h-8 ${s <= stars ? "text-stem-yellow fill-stem-yellow" : "text-muted-foreground"}`} />
                  ))}
                </div>
              )}
              
              <h2 className="text-2xl font-bold text-foreground mb-2">
                {testResult === "success" ? "🎉 Bridge Holds!" : "💥 Bridge Failed!"}
              </h2>
              <p className="text-muted-foreground mb-2">
                {testResult === "success" ? `Great engineering! You saved $${budget}.` : failReason || "Try a different design!"}
              </p>
              {testResult === "fail" && level.hint && (
                <div className="mb-4 p-3 bg-stem-teal/10 border border-stem-teal/30 rounded-lg">
                  <p className="text-sm text-stem-teal font-medium">💡 Hint: {level.hint}</p>
                </div>
              )}
              <div className="flex gap-3 justify-center flex-wrap">
                {testResult === "success" && currentLevel < LEVELS.length - 1 ? (
                  <Button onClick={nextLevel} className="bg-stem-purple hover:bg-stem-purple/90 text-white gap-2">
                    Next Level
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                ) : null}
                <Button onClick={handleRetry} className="bg-stem-teal hover:bg-stem-teal/90 text-white gap-2">
                  <RotateCcw className="w-4 h-4" />
                  {testResult === "success" ? "Play Again" : "Try Again"}
                </Button>
                <Button variant="outline" onClick={() => setTestResult(null)}>Close</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BridgeBuilder;

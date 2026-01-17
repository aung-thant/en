import { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, Award, Trophy, Loader2, Copy, CheckCircle } from "lucide-react";
import { GAME_NAMES, GAME_COLORS } from "@/hooks/useGameProgress";
import stemsphereLogo from "@/assets/stemsphere-logo-upload.png";
import munichSignature from "@/assets/munich-signature.png";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { getBrowserSessionId, getCertificateIdForGame, storeCertificateIdForGame } from "@/hooks/useBrowserSession";

interface GameCertificateProps {
  isOpen: boolean;
  onClose: () => void;
  gameId: string;
  playerName?: string;
  totalStars: number;
  maxStars: number;
  isMaster?: boolean;
}

type Discipline = "Mechanical" | "Civil" | "Electrical" | "Green";
type CentreName =
  | "Mechanical & Manufacturing Engineering Centre"
  | "Civil & Structural Engineering Centre"
  | "Electrical & Electronics Engineering Centre"
  | "Energy & Green Engineering Centre";

// Game-to-Centre mapping with theme colors:
// Mechanical (Coral/Pink #FB597A): Factory Assembly, Pipeline Puzzle, Robot Maze
// Civil (Yellow #F6DD69): Bridge Builder, Structure Stack, Load Balancer
// Electrical (Purple #8568F8): Circuit Quest, Wire Connect, Power Grid
// Green/Teal (#04D5B8): Energy Race, Solar Collector, Rocket Launch
const DISCIPLINE_MAP: Record<string, { discipline: Discipline; centre: CentreName }> = {
  // Mechanical - Coral/Pink
  "factory-assembly": { discipline: "Mechanical", centre: "Mechanical & Manufacturing Engineering Centre" },
  "pipeline-puzzle": { discipline: "Mechanical", centre: "Mechanical & Manufacturing Engineering Centre" },
  "robot-maze": { discipline: "Mechanical", centre: "Mechanical & Manufacturing Engineering Centre" },
  // Civil - Yellow
  "bridge-builder": { discipline: "Civil", centre: "Civil & Structural Engineering Centre" },
  "structure-stack": { discipline: "Civil", centre: "Civil & Structural Engineering Centre" },
  "load-balancer": { discipline: "Civil", centre: "Civil & Structural Engineering Centre" },
  // Electrical - Purple
  "circuit-quest": { discipline: "Electrical", centre: "Electrical & Electronics Engineering Centre" },
  "wire-connect": { discipline: "Electrical", centre: "Electrical & Electronics Engineering Centre" },
  "power-grid": { discipline: "Electrical", centre: "Electrical & Electronics Engineering Centre" },
  // Green - Teal
  "energy-race": { discipline: "Green", centre: "Energy & Green Engineering Centre" },
  "solar-collector": { discipline: "Green", centre: "Energy & Green Engineering Centre" },
  "rocket-launch": { discipline: "Green", centre: "Energy & Green Engineering Centre" },
};


const GameCertificate = ({
  isOpen,
  onClose,
  gameId,
  playerName,
  totalStars,
  maxStars,
  isMaster = false,
}: GameCertificateProps) => {
  const [name, setName] = useState(playerName || "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const gameName = useMemo(() => isMaster ? "STEMSphere Master Engineer" : GAME_NAMES[gameId] || gameId, [gameId, isMaster]);
  const colorClass = useMemo(() => isMaster ? "stem-teal" : GAME_COLORS[gameId] || "stem-purple", [gameId, isMaster]);
  const { discipline, centre } = useMemo(() => DISCIPLINE_MAP[gameId] || { discipline: "Mechanical" as Discipline, centre: "Mechanical & Manufacturing Engineering Centre" as CentreName }, [gameId]);
  const date = useMemo(() => new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), []);

  // Load existing certificate ID for this game
  useEffect(() => {
    const existingId = getCertificateIdForGame(gameId);
    if (existingId) {
      setCertificateId(existingId);
    }
  }, [gameId]);

  const copyToClipboard = async () => {
    if (certificateId) {
      await navigator.clipboard.writeText(certificateId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Convert image to base64
  const imageToBase64 = async (imageSrc: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } else {
          reject(new Error("Could not get canvas context"));
        }
      };
      img.onerror = (e) => {
        console.error("Image load error:", e);
        reject(new Error("Failed to load image"));
      };
      img.src = imageSrc;
    });
  };

  const generateAndDownload = async () => {
    if (!name.trim()) return;
    setIsGenerating(true);

    try {
      const [logoBase64, signatureBase64] = await Promise.all([
        imageToBase64(stemsphereLogo),
        imageToBase64(munichSignature),
      ]);

      const browserSessionId = getBrowserSessionId();

      const response = await supabase.functions.invoke("generate-certificate", {
        body: {
          name: name.trim(),
          gameName,
          discipline,
          centre,
          date,
          gameId,
          logoBase64,
          signatureBase64,
          isMaster,
          browserSessionId,
          existingCertificateId: certificateId,
          starsEarned: totalStars,
          maxStars: maxStars,
        },
      });

      if (response.error) throw new Error(response.error.message || "Failed to generate certificate");

      // Get certificate ID from response header
      const newCertId = response.data instanceof Blob 
        ? null // Will be parsed from response
        : response.data?.certificateId;
      
      // For blob response, we need to check the X-Certificate-Id header
      // Since we can't access headers directly from invoke, the ID is embedded in the response
      // The edge function returns the ID in the X-Certificate-Id header which we store locally
      
      const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      // Extract certificate ID from the filename or use existing
      // The edge function sets Content-Disposition with the certificate ID
      // For now, we'll make another check to get the ID from the database
      
      // Fetch the certificate ID for this browser+game combo
      const { data: certData } = await supabase
        .from("certificates" as never)
        .select("id")
        .eq("browser_session_id", browserSessionId)
        .eq("game_id", gameId)
        .single() as { data: { id: string } | null; error: Error | null };
      
      if (certData?.id) {
        setCertificateId(certData.id);
        storeCertificateIdForGame(gameId, certData.id);
      }
      
      // Download immediately
      const downloadFilename = certData?.id 
        ? `STEMSphere-Certificate-${certData.id}.pdf`
        : `STEMSphere-Certificate-${gameId}-${Date.now()}.pdf`;
      
      const a = document.createElement("a");
      a.href = url;
      a.download = downloadFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Cleanup
      URL.revokeObjectURL(url);

      toast({ 
        title: "Certificate Downloaded!", 
        description: certData?.id ? `Certificate ID: ${certData.id}` : "Your certificate has been saved." 
      });
    } catch (err) {
      console.error("Certificate generation failed:", err);
      toast({ title: "Generation Failed", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[min(900px,calc(100vw-1rem))] max-h-[92vh] overflow-y-auto bg-background border border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-3 text-xl sm:text-2xl">
            {isMaster ? <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-stem-teal" /> : <Award className={`w-7 h-7 sm:w-8 sm:h-8 text-${colorClass}`} />}
            <span>{isMaster ? "Master Engineer Certificate" : "Certificate"}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Visual preview matching PDF layout - landscape A4 ratio */}
          <div
            className="bg-white relative overflow-hidden mx-auto w-full"
            style={{
              aspectRatio: "297 / 210", // A4 landscape
              border: "0.5px solid #044DAB",
              borderRadius: "4px",
              maxWidth: "min(800px, 100%)",
              containerType: "inline-size",
            }}
          >
              {/* Left accent bar */}
              <div
                className="absolute"
                style={{
                  top: "4%",
                  bottom: "4%",
                  left: "2.7%",
                  width: "1.3%",
                  backgroundColor:
                    discipline === "Civil"
                      ? "#F6DD69"
                      : discipline === "Electrical"
                        ? "#8568F8"
                        : discipline === "Mechanical"
                          ? "#FB597A"
                          : "#04D5B8",
                }}
              />

              {/* Outer border frame */}
              <div
                className="absolute"
                style={{
                  left: "4%",
                  top: "4%",
                  right: "2.7%",
                  bottom: "4%",
                  border: "0.5px solid #044DAB",
                  borderRadius: "4px",
                }}
              />

              {/* Inner border frame */}
              <div
                className="absolute"
                style={{
                  left: "5.4%",
                  top: "5.7%",
                  right: "4%",
                  bottom: "5.7%",
                  border: "0.3px solid #044DAB",
                  borderRadius: "3px",
                }}
              />

              {/* Header */}
              <div className="absolute flex items-start justify-between" style={{ left: "8%", right: "8%", top: "9.5%" }}>
                <div className="flex items-center gap-[2%]">
                  <img
                    src={stemsphereLogo}
                    alt="STEMSphere logo"
                    className="object-contain"
                    style={{ height: "4.5%", width: "auto", minHeight: "18px", maxHeight: "32px" }}
                  />
                  <div>
                    <div className="font-bold text-black" style={{ fontSize: "min(1.8cqw, 14px)" }}>STEMSphere</div>
                    <div className="font-bold text-stem-teal mt-[0.3cqw]" style={{ fontSize: "min(0.9cqw, 7px)" }}>Faculty of Engineering</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="tracking-[0.15em] text-gray-500 font-bold" style={{ fontSize: "min(1cqw, 8px)" }}>OFFICIAL ACHIEVEMENT</div>
                  <div
                    className="font-bold text-black"
                    style={{ fontFamily: "Times New Roman, Times, serif", fontSize: "min(2cqw, 16px)" }}
                  >
                    Certificate of Recognition
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="absolute text-center" style={{ left: "8%", right: "8%", top: "30%" }}>
                <div className="text-gray-600" style={{ fontSize: "min(1.3cqw, 10px)" }}>This is to certify that</div>
                <div
                  className="mt-[2%] font-bold text-black"
                  style={{ fontFamily: "Times New Roman, Times, serif", fontSize: "min(3.5cqw, 24px)" }}
                >
                  {name.trim() || "Your Name"}
                </div>
                <div
                  className="mx-auto mt-[1%] h-[2px]"
                  style={{
                    width: "60%",
                    maxWidth: "280px",
                    backgroundColor:
                      discipline === "Civil"
                        ? "#F6DD69"
                        : discipline === "Electrical"
                          ? "#8568F8"
                          : discipline === "Mechanical"
                            ? "#FB597A"
                            : "#04D5B8",
                  }}
                />

                <div className="mt-[3%] text-gray-600" style={{ fontSize: "min(1.4cqw, 10px)" }}>
                  is a Master {discipline} Engineer and has successfully completed 15 levels of
                </div>
                <div className="mt-[1%] font-bold text-black" style={{ fontSize: "min(1.6cqw, 12px)" }}>{gameName}</div>
                <div className="mt-[1%] text-gray-600" style={{ fontSize: "min(1.4cqw, 10px)" }}>at the {centre}.</div>

                <div 
                  className="mt-[3%] inline-flex items-center justify-center rounded-full border border-gray-300 bg-gray-100 font-bold text-gray-700"
                  style={{
                    fontSize: "min(1.3cqw, 10px)",
                    padding: "min(0.8cqw, 6px) min(2cqw, 16px)",
                  }}
                >
                  Awarded on {date}
                </div>
              </div>

              {/* Footer */}
              <div className="absolute flex items-end justify-between" style={{ left: "8%", right: "8%", bottom: "10%" }}>
                <div className="text-gray-500" style={{ fontSize: "min(1cqw, 7px)" }}>
                  <div>This certificate is issued by STEMSphere Faculty of Engineering.</div>
                  {certificateId && (
                    <div className="font-mono mt-[0.5%]">Certificate ID: {certificateId}</div>
                  )}
                  <div>Verify at: engineering.stemspheremm.com/verify-certificate</div>
                </div>
                <div className="text-right">
                  <img
                    src={munichSignature}
                    alt="Signature"
                    className="mb-[4%] ml-auto"
                    style={{ height: "min(3cqw, 24px)" }}
                  />
                  <div className="border-t border-gray-400 pt-[2%]" style={{ width: "min(15cqw, 100px)" }}>
                    <div className="font-bold text-black" style={{ fontSize: "min(1.4cqw, 9px)" }}>Munich Isaac Tanawat</div>
                    <div className="text-gray-600" style={{ fontSize: "min(1cqw, 7px)" }}>Dean of Engineering</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Certificate ID Display */}
            {certificateId && (
              <div className="flex items-center justify-center gap-2 p-3 bg-muted rounded-lg border border-border">
                <span className="text-sm text-muted-foreground">Certificate ID:</span>
                <code className="font-mono font-bold text-foreground">{certificateId}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyToClipboard}
                  className="h-8 px-2"
                >
                  {copied ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            )}

            {/* Name Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Enter your name for the certificate</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Download Button */}
          <Button
            onClick={generateAndDownload}
            disabled={!name.trim() || isGenerating}
            className={`w-full gap-2 ${isMaster ? "bg-stem-teal hover:bg-stem-teal/90" : "bg-primary hover:bg-primary/90"} text-white`}
            size="lg"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                Download Certificate
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default GameCertificate;

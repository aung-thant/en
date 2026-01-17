import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, CheckCircle, XCircle, ArrowLeft, Award, Calendar, User, Gamepad2, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GAME_NAMES } from "@/hooks/useGameProgress";

interface CertificateData {
  id: string;
  player_name: string;
  game_id: string;
  game_name: string;
  discipline: string;
  centre: string;
  issued_at: string;
  is_master: boolean;
  stars_earned: number;
  max_stars: number;
}

interface CertificateRow {
  id: string;
  player_name: string;
  game_id: string;
  game_name: string | null;
  discipline: string;
  centre: string;
  issued_at: string;
  is_master: boolean | null;
  stars_earned: number | null;
  max_stars: number | null;
}

const VerifyCertificate = () => {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get("id") || "";
  
  const [certificateId, setCertificateId] = useState(initialId);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ valid: boolean; data?: CertificateData } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async () => {
    if (!certificateId.trim()) {
      setError("Please enter a certificate ID");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("certificates" as never)
        .select("*")
        .eq("id", certificateId.trim().toUpperCase())
        .single() as { data: CertificateRow | null; error: Error | null };

      if (fetchError || !data) {
        setResult({ valid: false });
      } else {
        setResult({
          valid: true,
          data: {
            id: data.id,
            player_name: data.player_name,
            game_id: data.game_id,
            game_name: data.game_name || GAME_NAMES[data.game_id] || data.game_id,
            discipline: data.discipline,
            centre: data.centre,
            issued_at: data.issued_at,
            is_master: data.is_master || false,
            stars_earned: data.stars_earned || 45,
            max_stars: data.max_stars || 45,
          },
        });
      }
    } catch (err) {
      console.error("Verification error:", err);
      setError("Failed to verify certificate. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-xl mx-auto space-y-8">
          {/* Title */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-stem-teal/10 mb-4">
              <Award className="w-8 h-8 text-stem-teal" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">Verify Certificate</h1>
            <p className="text-muted-foreground">
              Enter the certificate ID to verify its authenticity
            </p>
          </div>

          {/* Search Form */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <Input
                  type="text"
                  placeholder="Enter Certificate ID (e.g., STEM-XXXX-XXXX)"
                  value={certificateId}
                  onChange={(e) => setCertificateId(e.target.value.toUpperCase())}
                  className="flex-1 font-mono"
                  onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                />
                <Button
                  onClick={handleVerify}
                  disabled={isLoading}
                  className="bg-stem-teal hover:bg-stem-teal/90 text-white gap-2"
                >
                  <Search className="w-4 h-4" />
                  {isLoading ? "Verifying..." : "Verify"}
                </Button>
              </div>
              {error && (
                <p className="mt-3 text-sm text-destructive">{error}</p>
              )}
            </CardContent>
          </Card>

          {/* Result */}
          {result && (
            <Card className={result.valid ? "border-green-500/50" : "border-destructive/50"}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-3">
                  {result.valid ? (
                    <>
                      <CheckCircle className="w-6 h-6 text-green-500" />
                      <span className="text-green-500">Valid Certificate</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-6 h-6 text-destructive" />
                      <span className="text-destructive">Invalid Certificate</span>
                    </>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.valid && result.data ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                      <p className="text-sm text-muted-foreground mb-1">Certificate ID</p>
                      <p className="font-mono font-bold text-foreground">{result.data.id}</p>
                    </div>
                    
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="flex items-start gap-3">
                        <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="text-sm text-muted-foreground">Awarded To</p>
                          <p className="font-medium text-foreground">{result.data.player_name}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Gamepad2 className="w-5 h-5 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="text-sm text-muted-foreground">
                            {result.data.is_master ? "Achievement" : "Game Completed"}
                          </p>
                          <p className="font-medium text-foreground">{result.data.game_name}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Star className="w-5 h-5 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="text-sm text-muted-foreground">Stars</p>
                          <p className="font-medium text-foreground">
                            {result.data.stars_earned} / {result.data.max_stars}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="text-sm text-muted-foreground">Issue Date</p>
                          <p className="font-medium text-foreground">{formatDate(result.data.issued_at)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <p className="text-sm text-muted-foreground">Centre</p>
                      <p className="font-medium text-foreground">{result.data.centre}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    The certificate ID you entered could not be found in our records. Please check the ID and try again.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Help Text */}
          <p className="text-center text-sm text-muted-foreground">
            The certificate ID can be found at the bottom of your STEMSphere certificate.
          </p>
        </div>
      </main>
    </div>
  );
};

export default VerifyCertificate;

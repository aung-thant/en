import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// Bump this string any time we want to confirm the deployed version is actually running.
const DEPLOY_VERSION = "2026-01-16c";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CertificateRequest {
  name: string;
  gameName: string;
  discipline: string;
  centre: string;
  date: string;
  gameId: string;
  logoBase64?: string;
  signatureBase64?: string;
  isMaster?: boolean;
  browserSessionId: string; // Required for unique ID per browser+game
  existingCertificateId?: string; // If updating name on existing cert
  starsEarned?: number; // Stars earned by player
  maxStars?: number; // Maximum possible stars
}

// Valid game IDs whitelist
const VALID_GAME_IDS = [
  'robot-maze', 'factory-assembly', 'pipeline-puzzle',
  'bridge-builder', 'structure-stack', 'load-balancer',
  'wire-connect', 'circuit-quest', 'power-grid',
  'solar-collector', 'energy-race', 'rocket-launch',
  'master' // For master certificate
];

// Valid disciplines
const VALID_DISCIPLINES = ['Mechanical', 'Civil', 'Electrical', 'Green', 'Master'];

// Input validation functions
const sanitizeName = (name: string): string => {
  // Remove any characters that could cause issues, keep letters, spaces, hyphens, apostrophes
  return name.replace(/[^a-zA-Z\s\-'\.]/g, '').trim();
};

const validateInput = (body: CertificateRequest): { valid: boolean; error?: string } => {
  const { name, gameName, discipline, gameId, browserSessionId } = body;

  // Check required fields
  if (!name || !gameName) {
    return { valid: false, error: 'Name and game name are required' };
  }

  // Check browser session ID
  if (!browserSessionId || browserSessionId.length < 10) {
    return { valid: false, error: 'Valid browser session ID is required' };
  }

  // Validate name length (max 100 chars)
  if (name.length > 100) {
    return { valid: false, error: 'Name is too long' };
  }

  // Validate name format (letters, spaces, hyphens, apostrophes only)
  if (!/^[a-zA-Z\s\-'\.]+$/.test(name)) {
    return { valid: false, error: 'Name contains invalid characters' };
  }

  // Validate gameId against whitelist
  if (gameId && !VALID_GAME_IDS.includes(gameId)) {
    return { valid: false, error: 'Invalid game' };
  }

  // Validate discipline
  if (discipline && !VALID_DISCIPLINES.includes(discipline)) {
    return { valid: false, error: 'Invalid discipline' };
  }

  // Validate gameName length
  if (gameName.length > 100) {
    return { valid: false, error: 'Game name is too long' };
  }

  return { valid: true };
};

// Generate a unique certificate ID with only digits: STEM-XXXX-XXXX
const generateCertificateId = (): string => {
  const digits = '0123456789';
  const part1 = Array.from({ length: 4 }, () => digits[Math.floor(Math.random() * digits.length)]).join('');
  const part2 = Array.from({ length: 4 }, () => digits[Math.floor(Math.random() * digits.length)]).join('');
  return `STEM-${part1}-${part2}`;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const body: CertificateRequest = await req.json()
    
    // Validate all inputs
    const validation = validateInput(body);
    if (!validation.valid) {
      console.log('Validation failed:', validation.error);
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Sanitize the name
    const sanitizedName = sanitizeName(body.name);
    const { gameName, discipline, centre, date, gameId, logoBase64, signatureBase64, isMaster, browserSessionId, existingCertificateId, starsEarned = 45, maxStars = 45 } = body

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let certificateId: string = '';
    let isNewCertificate = true;

    // Check if this browser+game already has a certificate
    const { data: existingCert, error: lookupError } = await supabase
      .from('certificates')
      .select('id, player_name')
      .eq('browser_session_id', browserSessionId)
      .eq('game_id', gameId)
      .single();

    if (existingCert && !lookupError) {
      // Certificate already exists for this browser+game combo
      certificateId = existingCert.id;
      isNewCertificate = false;
      
      // Update the name if it changed
      if (existingCert.player_name !== sanitizedName) {
        const { error: updateError } = await supabase
          .from('certificates')
          .update({ 
            player_name: sanitizedName,
            game_name: gameName,
          })
          .eq('id', certificateId);
        
        if (updateError) {
          console.log('Failed to update certificate name:', updateError);
        } else {
          console.log('Certificate name updated:', certificateId);
        }
      }
    } else {
      // Generate new unique certificate ID
      // Keep generating until we get a unique one
      let attempts = 0;
      const maxAttempts = 10;
      let newCertId = '';
      
      while (attempts < maxAttempts) {
        newCertId = generateCertificateId();
        
        // Check if this ID already exists
        const { data: existingId } = await supabase
          .from('certificates')
          .select('id')
          .eq('id', newCertId)
          .single();
        
        if (!existingId) {
          // ID is unique, proceed with insert
          const { error: insertError } = await supabase
            .from('certificates')
            .insert({
              id: newCertId,
              browser_session_id: browserSessionId,
              player_name: sanitizedName,
              game_id: gameId,
              game_name: gameName,
              discipline: discipline,
              centre: centre,
              is_master: isMaster || false,
              stars_earned: starsEarned,
              max_stars: maxStars,
            });

          if (insertError) {
            // Might be a race condition, retry
            console.log('Insert failed, retrying:', insertError);
            attempts++;
            continue;
          }
          
          certificateId = newCertId;
          console.log('New certificate created:', certificateId);
          break;
        }
        
        attempts++;
      }
      
      if (!certificateId) {
        throw new Error('Failed to generate unique certificate ID');
      }
    }

    console.log(`[generate-certificate] version=${DEPLOY_VERSION} gameId=${gameId} gameName=${gameName} certId=${certificateId} images={logo:${!!logoBase64},sig:${!!signatureBase64}}`) 

    const { jsPDF } = await import("https://esm.sh/jspdf@2.5.2")

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    })

    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Background
    doc.setFillColor(255, 255, 255)
    doc.rect(0, 0, pageWidth, pageHeight, 'F')

    // Accent bar (left side)
    const accentColors: Record<string, [number, number, number]> = {
      Mechanical: [251, 89, 122],
      Civil: [246, 221, 105],
      Electrical: [133, 104, 248],
      Green: [4, 213, 184],
      Master: [4, 213, 184],
    }
    const accentColor = accentColors[discipline] || accentColors.Green
    doc.setFillColor(...accentColor)
    doc.rect(8, 8, 4, pageHeight - 16, 'F')

    // Border frame
    doc.setDrawColor(4, 77, 171)
    doc.setLineWidth(0.5)
    doc.roundedRect(12, 8, pageWidth - 20, pageHeight - 16, 4, 4, 'S')

    // Inner frame
    doc.setDrawColor(4, 77, 171)
    doc.setLineWidth(0.2)
    doc.roundedRect(16, 12, pageWidth - 28, pageHeight - 24, 3, 3, 'S')

    // Add logo image if provided
    if (logoBase64) {
      try {
        doc.addImage(logoBase64, 'PNG', 24, 20, 16, 16)
        console.log('Logo added successfully')
      } catch (e) {
        console.log('Could not add logo image:', e)
      }
    }

    // Header - STEMSphere branding
    doc.setFontSize(18)
    doc.setTextColor(0, 0, 0) // Black color
    doc.setFont('helvetica', 'bold')
    doc.text('STEMSphere', 44, 28)

    doc.setFontSize(9)
    doc.setTextColor(4, 213, 184) // Teal color
    doc.setFont('helvetica', 'bold')
    doc.text('Faculty of Engineering', 44, 34)

    // Title block - "OFFICIAL ACHIEVEMENT" above main title (matching preview layout)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(120, 120, 120)
    // Use letter spacing simulation for "OFFICIAL ACHIEVEMENT"
    doc.text('OFFICIAL ACHIEVEMENT', pageWidth - 28, 22, { align: 'right' })

    // Main title - "Certificate of Recognition" directly below
    doc.setFont('times', 'bold')
    doc.setFontSize(24)
    doc.setTextColor(17, 17, 17)
    doc.text('Certificate of Recognition', pageWidth - 28, 32, { align: 'right' })

    // Content
    const centerX = pageWidth / 2
    doc.setFontSize(12)
    doc.setTextColor(80, 80, 80)
    doc.setFont('helvetica', 'normal')
    doc.text('This is to certify that', centerX, 65, { align: 'center' })

    // Name (use sanitized name)
    doc.setFontSize(36)
    doc.setTextColor(17, 17, 17)
    doc.setFont('times', 'bold')
    doc.text(sanitizedName, centerX, 85, { align: 'center' })

    // Underline for name (use sanitized name)
    const nameWidth = doc.getTextWidth(sanitizedName)
    const underlineStart = centerX - nameWidth / 2 - 20
    const underlineEnd = centerX + nameWidth / 2 + 20
    doc.setDrawColor(...accentColor)
    doc.setLineWidth(0.8)
    doc.line(underlineStart, 90, underlineEnd, 90)

    // Body text
    doc.setFontSize(14)
    doc.setTextColor(50, 50, 50)
    doc.setFont('helvetica', 'normal')
    const bodyText = isMaster 
      ? `is a Master Engineer and has successfully completed all 12 games at`
      : `is a Master ${discipline} Engineer and has successfully completed 15 levels of`
    doc.text(bodyText, centerX, 105, { align: 'center' })

    // Game name
    doc.setFontSize(16)
    doc.setTextColor(17, 17, 17)
    doc.setFont('helvetica', 'bold')
    doc.text(gameName, centerX, 118, { align: 'center' })

    // Centre name
    doc.setFontSize(12)
    doc.setTextColor(50, 50, 50)
    doc.setFont('helvetica', 'normal')
    if (!isMaster) {
      doc.text(`at the ${centre}.`, centerX, 130, { align: 'center' })
    }

    // Badge - centered date (vertically centered in box)
    const dateText = `Awarded on ${date}`
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    const dateWidth = doc.getTextWidth(dateText)
    const badgePadding = 16
    const badgeWidth = dateWidth + badgePadding * 2
    const badgeHeight = 12
    const badgeY = isMaster ? 128 : 138
    const badgeX = centerX - badgeWidth / 2
    doc.setFillColor(245, 245, 245)
    doc.setDrawColor(200, 200, 200)
    doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 6, 6, 'FD')
    doc.setTextColor(60, 60, 60)
    // Use jsPDF baseline=middle for true vertical centering
    doc.text(dateText, centerX, badgeY + badgeHeight / 2, { align: 'center', baseline: 'middle' as any })

    // Footer left - Certificate ID and verification info
    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)
    doc.setFont('helvetica', 'normal')
    doc.text('This certificate is issued by STEMSphere Faculty of Engineering.', 28, pageHeight - 32)
    doc.text(`Certificate ID: ${certificateId}`, 28, pageHeight - 26)
    doc.text(`Verify at: engineering.stemspheremm.com/verify-certificate?id=${certificateId}`, 28, pageHeight - 20)

    // Add signature image if provided
    if (signatureBase64) {
      try {
        doc.addImage(signatureBase64, 'PNG', pageWidth - 100, pageHeight - 50, 60, 18)
        console.log('Signature added successfully')
      } catch (e) {
        console.log('Could not add signature image:', e)
      }
    }

    // Signature line
    doc.setDrawColor(100, 100, 100)
    doc.setLineWidth(0.3)
    doc.line(pageWidth - 100, pageHeight - 30, pageWidth - 28, pageHeight - 30)

    doc.setFontSize(11)
    doc.setTextColor(17, 17, 17)
    doc.setFont('helvetica', 'bold')
    doc.text('Munich Isaac Tanawat', pageWidth - 28, pageHeight - 22, { align: 'right' })

    doc.setFontSize(9)
    doc.setTextColor(80, 80, 80)
    doc.setFont('helvetica', 'normal')
    doc.text('Dean of Engineering', pageWidth - 28, pageHeight - 16, { align: 'right' })

    const pdfOutput = doc.output('arraybuffer')
    console.log('Certificate generated successfully, size:', pdfOutput.byteLength)

    return new Response(pdfOutput, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/pdf',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Certificate-Version': DEPLOY_VERSION,
        'X-Certificate-Id': certificateId,
        'Content-Disposition': `attachment; filename="STEMSphere-Certificate-${certificateId}.pdf"`,
      },
    })
  } catch (err) {
    // Log detailed error server-side only
    console.error('Error generating certificate:', err)
    // Return generic error to client
    return new Response(
      JSON.stringify({ error: 'Failed to generate certificate. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
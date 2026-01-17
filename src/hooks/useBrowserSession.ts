import { useState, useEffect } from 'react';

const BROWSER_SESSION_KEY = 'stemsphere_browser_session_id';

// Generate a random session ID
const generateSessionId = (): string => {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  const randomPart2 = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${randomPart}-${randomPart2}`;
};

// Get or create browser session ID
export const getBrowserSessionId = (): string => {
  let sessionId = localStorage.getItem(BROWSER_SESSION_KEY);
  
  if (!sessionId) {
    sessionId = generateSessionId();
    localStorage.setItem(BROWSER_SESSION_KEY, sessionId);
  }
  
  return sessionId;
};

// Hook for components that need reactive access
export const useBrowserSession = () => {
  const [sessionId, setSessionId] = useState<string>('');

  useEffect(() => {
    setSessionId(getBrowserSessionId());
  }, []);

  return sessionId;
};

// Certificate ID storage per game
const CERTIFICATE_IDS_KEY = 'stemsphere_certificate_ids';

interface CertificateIds {
  [gameId: string]: string;
}

export const getCertificateIdForGame = (gameId: string): string | null => {
  try {
    const stored = localStorage.getItem(CERTIFICATE_IDS_KEY);
    if (stored) {
      const ids: CertificateIds = JSON.parse(stored);
      return ids[gameId] || null;
    }
  } catch (e) {
    console.error('Error reading certificate IDs:', e);
  }
  return null;
};

export const storeCertificateIdForGame = (gameId: string, certificateId: string): void => {
  try {
    const stored = localStorage.getItem(CERTIFICATE_IDS_KEY);
    const ids: CertificateIds = stored ? JSON.parse(stored) : {};
    ids[gameId] = certificateId;
    localStorage.setItem(CERTIFICATE_IDS_KEY, JSON.stringify(ids));
  } catch (e) {
    console.error('Error storing certificate ID:', e);
  }
};

import { useCallback, useRef } from 'react';

type SoundType = 
  | 'click'
  | 'move'
  | 'collect'
  | 'success'
  | 'levelComplete'
  | 'gameOver'
  | 'error'
  | 'star'
  | 'unlock'
  | 'drop'
  | 'connect'
  | 'power'
  | 'targetReached';

export const useGameAudio = () => {
  const audioContextRef = useRef<AudioContext | null>(null);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  const playTone = useCallback((
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.3,
    delay: number = 0
  ) => {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
    
    gainNode.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + duration);

    oscillator.start(ctx.currentTime + delay);
    oscillator.stop(ctx.currentTime + delay + duration);
  }, [getAudioContext]);

  const playSound = useCallback((sound: SoundType) => {
    try {
      switch (sound) {
        case 'click':
          // Short click sound
          playTone(800, 0.05, 'square', 0.15);
          break;

        case 'move':
          // Soft movement sound
          playTone(400, 0.1, 'sine', 0.2);
          break;

        case 'collect':
          // Coin collect - ascending notes
          playTone(523, 0.1, 'sine', 0.3, 0);
          playTone(659, 0.1, 'sine', 0.3, 0.08);
          playTone(784, 0.15, 'sine', 0.3, 0.16);
          break;

        case 'success':
          // Success chime
          playTone(523, 0.15, 'sine', 0.25, 0);
          playTone(659, 0.15, 'sine', 0.25, 0.1);
          playTone(784, 0.2, 'sine', 0.25, 0.2);
          break;

        case 'levelComplete':
          // Victory fanfare - major chord arpeggio
          playTone(523, 0.2, 'sine', 0.3, 0);      // C
          playTone(659, 0.2, 'sine', 0.3, 0.15);   // E
          playTone(784, 0.2, 'sine', 0.3, 0.3);    // G
          playTone(1047, 0.4, 'sine', 0.35, 0.45); // High C
          break;

        case 'gameOver':
          // Sad descending tones
          playTone(400, 0.2, 'sawtooth', 0.2, 0);
          playTone(350, 0.2, 'sawtooth', 0.2, 0.15);
          playTone(300, 0.3, 'sawtooth', 0.2, 0.3);
          break;

        case 'error':
          // Error buzz
          playTone(200, 0.15, 'square', 0.2, 0);
          playTone(180, 0.15, 'square', 0.2, 0.1);
          break;

        case 'star':
          // Star earned - sparkle sound
          playTone(880, 0.1, 'sine', 0.25, 0);
          playTone(1100, 0.1, 'sine', 0.25, 0.05);
          playTone(1320, 0.15, 'sine', 0.25, 0.1);
          playTone(1760, 0.2, 'sine', 0.3, 0.15);
          break;

        case 'unlock':
          // Unlock/door open sound
          playTone(350, 0.1, 'triangle', 0.25, 0);
          playTone(500, 0.1, 'triangle', 0.25, 0.08);
          playTone(700, 0.15, 'triangle', 0.3, 0.16);
          break;

        case 'drop':
          // Block drop sound
          playTone(150, 0.15, 'sine', 0.3, 0);
          playTone(100, 0.1, 'sine', 0.25, 0.1);
          break;

        case 'connect':
          // Wire/circuit connect
          playTone(600, 0.08, 'sine', 0.2, 0);
          playTone(800, 0.12, 'sine', 0.25, 0.06);
          break;

        case 'power':
          // Power up sound
          playTone(200, 0.1, 'sawtooth', 0.15, 0);
          playTone(400, 0.1, 'sawtooth', 0.2, 0.08);
          playTone(600, 0.1, 'sawtooth', 0.25, 0.16);
          playTone(800, 0.15, 'sawtooth', 0.3, 0.24);
          break;

        case 'targetReached':
          // Exciting "goal reached" sound - ascending triumphant tones
          playTone(440, 0.12, 'sine', 0.3, 0);      // A
          playTone(554, 0.12, 'sine', 0.3, 0.1);    // C#
          playTone(659, 0.12, 'sine', 0.3, 0.2);    // E
          playTone(880, 0.25, 'triangle', 0.35, 0.3); // High A
          break;

        default:
          break;
      }
    } catch (error) {
      console.log('Audio playback failed:', error);
    }
  }, [playTone]);

  return { playSound };
};

import { Audio, AVPlaybackStatus } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let startHoldSound: Audio.Sound | null = null;
let releaseSound: Audio.Sound | null = null;

const START_HOLD_FREQUENCY = 880; // A5 - higher pitch for "start hold"
const RELEASE_FREQUENCY = 440; // A4 - lower pitch for "release"

async function generateToneDataUri(frequency: number, duration: number = 0.3): Promise<string> {
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * duration);
  const samples = new Float32Array(numSamples);
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, Math.min(t * 20, (duration - t) * 20));
    samples[i] = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.5;
  }
  
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, sample * 32767, true);
  }
  
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  
  if (Platform.OS === 'web') {
    return `data:audio/wav;base64,${btoa(binary)}`;
  }
  
  const base64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let base64 = '';
  for (let i = 0; i < binary.length; i += 3) {
    const b1 = binary.charCodeAt(i);
    const b2 = i + 1 < binary.length ? binary.charCodeAt(i + 1) : 0;
    const b3 = i + 2 < binary.length ? binary.charCodeAt(i + 2) : 0;
    
    base64 += base64Chars[b1 >> 2];
    base64 += base64Chars[((b1 & 3) << 4) | (b2 >> 4)];
    base64 += i + 1 < binary.length ? base64Chars[((b2 & 15) << 2) | (b3 >> 6)] : '=';
    base64 += i + 2 < binary.length ? base64Chars[b3 & 63] : '=';
  }
  
  return `data:audio/wav;base64,${base64}`;
}

export async function initializeSounds(): Promise<void> {
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
    console.log('[TimerFeedback] Audio mode configured');
  } catch (error) {
    console.log('[TimerFeedback] Error setting audio mode:', error);
  }
}

export async function playStartHoldTone(audioEnabled: boolean, vibrationEnabled: boolean): Promise<void> {
  console.log('[TimerFeedback] Playing start hold tone - audio:', audioEnabled, 'vibration:', vibrationEnabled);
  
  if (vibrationEnabled) {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch (error) {
      console.log('[TimerFeedback] Vibration error:', error);
    }
  }
  
  if (audioEnabled) {
    try {
      if (startHoldSound) {
        await startHoldSound.unloadAsync();
      }
      
      const uri = await generateToneDataUri(START_HOLD_FREQUENCY, 0.2);
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, volume: 1.0 }
      );
      startHoldSound = sound;
      
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (error) {
      console.log('[TimerFeedback] Start hold tone error:', error);
    }
  }
}

export async function playReleaseTone(audioEnabled: boolean, vibrationEnabled: boolean): Promise<void> {
  console.log('[TimerFeedback] Playing release tone - audio:', audioEnabled, 'vibration:', vibrationEnabled);
  
  if (vibrationEnabled) {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.log('[TimerFeedback] Vibration error:', error);
    }
  }
  
  if (audioEnabled) {
    try {
      if (releaseSound) {
        await releaseSound.unloadAsync();
      }
      
      const uri = await generateToneDataUri(RELEASE_FREQUENCY, 0.4);
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, volume: 1.0 }
      );
      releaseSound = sound;
      
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (error) {
      console.log('[TimerFeedback] Release tone error:', error);
    }
  }
}

export async function cleanupSounds(): Promise<void> {
  try {
    if (startHoldSound) {
      await startHoldSound.unloadAsync();
      startHoldSound = null;
    }
    if (releaseSound) {
      await releaseSound.unloadAsync();
      releaseSound = null;
    }
    console.log('[TimerFeedback] Sounds cleaned up');
  } catch (error) {
    console.log('[TimerFeedback] Cleanup error:', error);
  }
}

export async function playTestTone(toneType: 'beep' | 'chime' | 'whistle', volume: number = 0.7): Promise<void> {
  try {
    const frequencyMap = {
      beep: 1000,      // 1000 Hz beep
      chime: 880,      // A5 - higher pitch
      whistle: 1200,   // 1200 Hz whistle
    };
    
    const frequency = frequencyMap[toneType];
    const uri = await generateToneDataUri(frequency, 0.3);
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true, volume: Math.max(0, Math.min(1, volume)) }
    );
    
    sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync();
      }
    });
    
    console.log(`[TimerFeedback] Playing test tone: ${toneType} at volume ${volume}`);
  } catch (error) {
    console.log('[TimerFeedback] Test tone error:', error);
  }
}

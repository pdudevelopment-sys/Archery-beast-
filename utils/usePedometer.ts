import { useState, useEffect } from 'react';
import { Pedometer } from 'expo-sensors';
import { Platform } from 'react-native';

export function usePedometer() {
  const [isAvailable, setIsAvailable] = useState(false);
  const [currentStepCount, setCurrentStepCount] = useState(0);
  const [initialStepCount, setInitialStepCount] = useState(0);
  const [isTracking, setIsTracking] = useState(false);

  useEffect(() => {
    // Check if pedometer is available
    const checkAvailability = async () => {
      if (Platform.OS === 'web') {
        setIsAvailable(false);
        return;
      }
      
      const available = await Pedometer.isAvailableAsync();
      setIsAvailable(available);
    };
    
    checkAvailability();
  }, []);

  const startTracking = () => {
    if (!isAvailable || isTracking) return;
    
    setIsTracking(true);
    
    // Get current step count as baseline
    const subscription = Pedometer.watchStepCount(result => {
      if (initialStepCount === 0) {
        setInitialStepCount(result.steps);
      }
      setCurrentStepCount(result.steps);
    });

    return () => {
      setIsTracking(false);
      subscription.remove();
    };
  };

  const stopTracking = () => {
    setIsTracking(false);
    return currentStepCount - initialStepCount;
  };

  const getStepCount = () => {
    return Math.max(0, currentStepCount - initialStepCount);
  };

  const reset = () => {
    setInitialStepCount(currentStepCount);
  };

  return {
    isAvailable,
    isTracking,
    stepCount: getStepCount(),
    startTracking,
    stopTracking,
    reset,
  };
}

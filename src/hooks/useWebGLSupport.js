import { useState, useEffect } from 'react';

/**
 * Hook to detect WebGL hardware support on the user's device
 * Used for graceful fallback of 3D Canvas scenes to luxury 2.5D CSS graphics on low-spec hardware
 */
export const useWebGLSupport = () => {
  const [hasWebGL, setHasWebGL] = useState(true);
  const [isLowPower, setIsLowPower] = useState(false);

  useEffect(() => {
    try {
      // Check for mobile or low hardware concurrency
      if (typeof window !== 'undefined' && window.navigator) {
        if (window.navigator.hardwareConcurrency && window.navigator.hardwareConcurrency <= 2) {
          setIsLowPower(true);
        }
      }

      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (!gl) {
        setHasWebGL(false);
      } else {
        setHasWebGL(true);
      }
    } catch (e) {
      setHasWebGL(false);
    }
  }, []);

  return { hasWebGL, isLowPower, canRender3D: hasWebGL && !isLowPower };
};

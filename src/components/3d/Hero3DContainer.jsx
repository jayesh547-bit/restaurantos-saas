import React, { useState } from 'react';
import { useWebGLSupport } from '../../hooks/useWebGLSupport';
import { RestaurantHeroScene } from './RestaurantHeroScene';
import { FallbackHero2D } from './FallbackHero2D';
import { Sparkles, Eye } from 'lucide-react';

export const Hero3DContainer = () => {
  const { canRender3D } = useWebGLSupport();
  const [force2DFallback, setForce2DFallback] = useState(!canRender3D);

  return (
    <div className="w-full h-full relative min-h-[380px] lg:min-h-[500px] flex items-center justify-center">
      {!force2DFallback && canRender3D ? (
        <RestaurantHeroScene />
      ) : (
        <FallbackHero2D />
      )}

      {/* Mode switcher badge */}
      {canRender3D && (
        <div className="absolute bottom-4 right-4 z-20">
          <button
            type="button"
            onClick={() => setForce2DFallback(!force2DFallback)}
            className="px-2.5 py-1 rounded-xl bg-white/70 hover:bg-white/90 backdrop-blur-md text-[10px] font-bold text-brand-textSecondary border border-lavender-200 shadow-sm transition-all flex items-center space-x-1"
            title="Toggle between 3D Canvas and lightweight 2D rendering"
          >
            <Sparkles className="w-3 h-3 text-magenta-600" />
            <span>{force2DFallback ? 'Enable 3D Scene' : 'Lite Mode'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

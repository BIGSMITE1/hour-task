import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';
import type { ThemeAtmosphereKind, ThemeDefinition } from '@/types/theme';

const CROSSFADE_DURATION_MS = 1000;

interface StarSpec {
  readonly id: string;
  readonly left: string;
  readonly top: string;
  readonly size: number;
  readonly delay: string;
  readonly duration: string;
}

const NIGHT_STARS: readonly StarSpec[] = [
  { id: 'n1', left: '8%', top: '12%', size: 2.5, delay: '0s', duration: '4.6s' },
  { id: 'n2', left: '16%', top: '28%', size: 2, delay: '1.2s', duration: '5.4s' },
  { id: 'n3', left: '24%', top: '10%', size: 3, delay: '0.6s', duration: '4.2s' },
  { id: 'n4', left: '33%', top: '22%', size: 2, delay: '2.1s', duration: '6.0s' },
  { id: 'n5', left: '42%', top: '8%', size: 2.5, delay: '1.6s', duration: '4.8s' },
  { id: 'n6', left: '51%', top: '18%', size: 2, delay: '0.4s', duration: '5.2s' },
  { id: 'n7', left: '61%', top: '11%', size: 3, delay: '2.6s', duration: '4.5s' },
  { id: 'n8', left: '70%', top: '26%', size: 2, delay: '1.1s', duration: '5.8s' },
  { id: 'n9', left: '79%', top: '14%', size: 2.5, delay: '0.9s', duration: '4.9s' },
  { id: 'n10', left: '88%', top: '20%', size: 2, delay: '2.4s', duration: '5.1s' },
  { id: 'n11', left: '93%', top: '34%', size: 2.5, delay: '1.7s', duration: '5.5s' },
  { id: 'n12', left: '12%', top: '44%', size: 2, delay: '2.8s', duration: '6.2s' },
  { id: 'n13', left: '27%', top: '38%', size: 2, delay: '0.3s', duration: '5.0s' },
  { id: 'n14', left: '66%', top: '40%', size: 2, delay: '1.9s', duration: '5.6s' },
  { id: 'n15', left: '84%', top: '46%', size: 2.5, delay: '0.7s', duration: '4.7s' },
  { id: 'n16', left: '47%', top: '32%', size: 1.8, delay: '3.0s', duration: '6.4s' },
];

const MIDNIGHT_STARS: readonly StarSpec[] = [
  { id: 'm1', left: '11%', top: '16%', size: 2, delay: '0.5s', duration: '7.2s' },
  { id: 'm2', left: '26%', top: '11%', size: 2, delay: '2.0s', duration: '8.0s' },
  { id: 'm3', left: '40%', top: '20%', size: 1.8, delay: '1.2s', duration: '7.6s' },
  { id: 'm4', left: '58%', top: '13%', size: 2, delay: '3.1s', duration: '8.4s' },
  { id: 'm5', left: '74%', top: '24%', size: 1.8, delay: '1.8s', duration: '7.0s' },
  { id: 'm6', left: '89%', top: '15%', size: 2, delay: '2.7s', duration: '8.2s' },
  { id: 'm7', left: '19%', top: '35%', size: 1.5, delay: '0.9s', duration: '7.8s' },
  { id: 'm8', left: '82%', top: '38%', size: 1.5, delay: '2.3s', duration: '8.6s' },
];

function buildThemeGradient(theme: ThemeDefinition): string {
  const { bgStart, bgMid, bgEnd } = theme.tokens;
  return `linear-gradient(160deg, ${bgStart} 0%, ${bgMid} 52%, ${bgEnd} 100%)`;
}

interface AtmosphereLayerProps {
  atmosphere: ThemeAtmosphereKind;
  glowPrimary: string;
  glowSecondary: string;
  reducedMotion: boolean;
}

function AtmosphereLayer({
  atmosphere,
  glowPrimary,
  glowSecondary,
  reducedMotion,
}: AtmosphereLayerProps) {
  const glowAnimClass = reducedMotion ? '' : 'ht-animate-glow';
  const horizonAnimClass = reducedMotion ? '' : 'ht-animate-horizon';
  const twinkleAnimClass = reducedMotion ? '' : 'ht-animate-twinkle';

  switch (atmosphere) {
    case 'sunrise':
      return (
        <div data-atmosphere="sunrise" className="absolute inset-0">
          <div
            className={`absolute -bottom-24 left-1/2 h-[52vh] w-[92vw] -translate-x-1/2 rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(ellipse at center, ${glowPrimary} 0%, transparent 72%)`,
            }}
          />
          <div
            className={`absolute top-12 right-[14%] h-72 w-72 rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowSecondary} 0%, transparent 70%)`,
            }}
          />
        </div>
      );

    case 'morning-sun':
      return (
        <div data-atmosphere="morning-sun" className="absolute inset-0">
          <div
            className={`absolute -top-24 right-[10%] h-[46vh] w-[46vh] rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowPrimary} 0%, transparent 68%)`,
            }}
          />
          <div
            className={`absolute bottom-0 left-[8%] h-80 w-96 rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowSecondary} 0%, transparent 72%)`,
            }}
          />
        </div>
      );

    case 'noon-sun':
      return (
        <div data-atmosphere="noon-sun" className="absolute inset-0">
          <div
            className={`absolute -top-28 left-1/2 h-[48vh] w-[62vw] -translate-x-1/2 rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(ellipse at center, ${glowPrimary} 0%, transparent 68%)`,
            }}
          />
          <div
            className={`absolute top-1/4 right-[16%] h-72 w-72 rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowSecondary} 0%, transparent 72%)`,
            }}
          />
        </div>
      );

    case 'afternoon-glow':
      return (
        <div data-atmosphere="afternoon-glow" className="absolute inset-0">
          <div
            className={`absolute top-[10%] left-[8%] h-[48vh] w-[48vh] rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowPrimary} 0%, transparent 68%)`,
            }}
          />
          <div
            className={`absolute -bottom-20 right-[6%] h-[44vh] w-[65vw] rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(ellipse at center, ${glowSecondary} 0%, transparent 72%)`,
            }}
          />
        </div>
      );

    case 'sunset-horizon':
      return (
        <div data-atmosphere="sunset-horizon" className="absolute inset-0">
          <div
            className={`absolute -bottom-28 left-1/2 h-[54vh] w-[96vw] -translate-x-1/2 rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(ellipse at center, ${glowPrimary} 0%, transparent 70%)`,
            }}
          />
          <div
            className={`absolute top-[16%] left-[18%] h-80 w-80 rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowSecondary} 0%, transparent 72%)`,
            }}
          />
        </div>
      );

    case 'starry-night':
      return (
        <div data-atmosphere="starry-night" className="absolute inset-0">
          <div
            className={`absolute top-[10%] right-[12%] h-80 w-80 rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowPrimary} 0%, transparent 70%)`,
            }}
          />
          <div
            className={`absolute bottom-[8%] left-[12%] h-72 w-72 rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowSecondary} 0%, transparent 72%)`,
            }}
          />
          {NIGHT_STARS.map((star) => (
            <span
              key={star.id}
              data-star="night"
              className={`absolute rounded-full bg-indigo-100/90 ${twinkleAnimClass}`}
              style={{
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: reducedMotion ? undefined : star.delay,
                animationDuration: reducedMotion ? undefined : star.duration,
              }}
            />
          ))}
        </div>
      );

    case 'moonlit-midnight':
      return (
        <div data-atmosphere="moonlit-midnight" className="absolute inset-0">
          <div
            data-moonlight="true"
            className={`absolute top-[8%] right-[14%] h-72 w-72 rounded-full blur-3xl ${glowAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowPrimary} 0%, transparent 70%)`,
            }}
          />
          <div
            className="absolute top-[13%] right-[19%] h-14 w-14 rounded-full opacity-25 blur-md"
            style={{
              background:
                'radial-gradient(circle, rgba(241, 245, 249, 0.85) 0%, transparent 72%)',
            }}
          />
          <div
            className={`absolute bottom-[10%] left-[15%] h-64 w-64 rounded-full blur-3xl ${horizonAnimClass}`}
            style={{
              background: `radial-gradient(circle, ${glowSecondary} 0%, transparent 75%)`,
            }}
          />
          {MIDNIGHT_STARS.map((star) => (
            <span
              key={star.id}
              data-star="midnight"
              className={`absolute rounded-full bg-slate-200/70 ${twinkleAnimClass}`}
              style={{
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: reducedMotion ? undefined : star.delay,
                animationDuration: reducedMotion ? undefined : star.duration,
              }}
            />
          ))}
        </div>
      );
  }
}

/**
 * Full-viewport dynamic background that smoothly cross-fades between the 7
 * time-of-day gradient themes and renders lightweight, deterministic ambient
 * lighting and atmospheric accents.
 */
export function AtmosphericBackground() {
  const { theme, reducedMotion } = useTheme();
  const lastThemeRef = useRef<ThemeDefinition>(theme);
  const [previousTheme, setPreviousTheme] = useState<ThemeDefinition | null>(
    null,
  );
  const [activeLayerOpacity, setActiveLayerOpacity] = useState<number>(1);

  useEffect(() => {
    const previous = lastThemeRef.current;
    if (previous.id === theme.id) {
      return;
    }

    lastThemeRef.current = theme;

    if (reducedMotion) {
      setPreviousTheme(null);
      setActiveLayerOpacity(1);
      return;
    }

    setPreviousTheme(previous);
    setActiveLayerOpacity(0);

    let rafId: number | null = null;
    let fallbackFrameTimer: ReturnType<typeof setTimeout> | null = null;

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(() => {
        setActiveLayerOpacity(1);
      });
    } else {
      fallbackFrameTimer = setTimeout(() => {
        setActiveLayerOpacity(1);
      }, 16);
    }

    const cleanupTimer = setTimeout(() => {
      setPreviousTheme(null);
    }, CROSSFADE_DURATION_MS + 50);

    return () => {
      if (rafId !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafId);
      }
      if (fallbackFrameTimer !== null) {
        clearTimeout(fallbackFrameTimer);
      }
      clearTimeout(cleanupTimer);
    };
  }, [theme, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      data-testid="atmospheric-background"
      data-active-theme={theme.id}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {previousTheme ? (
        <div
          data-testid="background-previous-layer"
          data-theme-layer={previousTheme.id}
          className="absolute inset-0"
          style={{ backgroundImage: buildThemeGradient(previousTheme) }}
        />
      ) : null}

      <div
        data-testid="background-active-layer"
        data-theme-layer={theme.id}
        className="absolute inset-0"
        style={{
          backgroundImage: buildThemeGradient(theme),
          opacity: activeLayerOpacity,
          transition: reducedMotion
            ? 'none'
            : `opacity ${CROSSFADE_DURATION_MS}ms ease-in-out`,
        }}
      >
        <AtmosphereLayer
          atmosphere={theme.atmosphere}
          glowPrimary={theme.tokens.glowPrimary}
          glowSecondary={theme.tokens.glowSecondary}
          reducedMotion={reducedMotion}
        />
      </div>
    </div>
  );
}

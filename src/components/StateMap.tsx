import { memo, useCallback, useEffect, useState } from 'react';
import type { Activity, SportFilter } from '../types';
import { useLocale } from '../hooks/useLocale';
import { countStates, getActivityIndex } from '../core/activityIndex';
import type { SimplifiedStatePath } from 'virtual:us-states-paths';

interface StateMapProps {
  activities: Activity[];
  filter: SportFilter;
  onSelectState?: (state: string | null) => void;
  selectedState?: string | null;
}

const SVG_W = 260;
const SVG_H = 190;

let cachedPaths: SimplifiedStatePath[] | null = null;

interface StateMapSvgProps {
  paths: SimplifiedStatePath[];
  filter: SportFilter;
  stateCount: Map<string, number>;
  selectedState?: string | null;
  locale: 'zh' | 'en';
  onSelectState?: (state: string | null) => void;
  onHoverState: (name: string | null) => void;
}

// Isolated SVG layer: hovering a state does NOT re-render any <path> elements.
const StateMapSvg = memo(function StateMapSvg({
  paths,
  filter,
  stateCount,
  selectedState,
  locale,
  onSelectState,
  onHoverState,
}: StateMapSvgProps) {
  return (
    <svg
      key={filter}
      role="group"
      aria-label={locale === 'zh' ? '按州筛选路线' : 'Filter routes by state'}
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      preserveAspectRatio="xMidYMid meet"
      width="100%"
      height="100%"
      style={{ display: 'block', position: 'absolute', inset: 0 }}
      onMouseLeave={() => onHoverState(null)}
    >
      {paths.map((feature) => {
        const name = feature.name;
        const count = stateCount.get(name) ?? 0;
        const visited = count > 0;
        const isSelected = selectedState === name;

        let fill: string;
        if (visited) {
          if (isSelected) {
            fill = 'var(--color-accent)';
          } else if (selectedState) {
            fill = 'color-mix(in srgb, var(--color-accent) 25%, transparent)';
          } else {
            fill = 'color-mix(in srgb, var(--color-accent) 55%, transparent)';
          }
        } else {
          fill = 'var(--color-border)';
        }

        return (
          <path
            key={feature.name}
            d={feature.path}
            fill={fill}
            data-visited={visited ? 'true' : undefined}
            data-selected={isSelected ? 'true' : undefined}
            stroke={feature.tiny ? fill : 'var(--color-bg)'}
            strokeWidth={feature.tiny && visited ? 2 : 0.5}
            strokeLinejoin={feature.tiny ? 'round' : undefined}
            className={`state-path transition-[fill] duration-150 ${visited ? 'cursor-pointer' : 'cursor-default'}`}
            onMouseEnter={() => onHoverState(name)}
            role={visited && onSelectState ? 'button' : undefined}
            tabIndex={visited && onSelectState ? 0 : undefined}
            aria-label={`${name} · ${count} ${locale === 'zh' ? '次活动' : 'activities'}`}
            aria-pressed={visited && onSelectState ? isSelected : undefined}
            onFocus={() => onHoverState(name)}
            onBlur={() => onHoverState(null)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (visited && onSelectState) {
                  onSelectState(selectedState === name ? null : name);
                }
              }
            }}
            onClick={() => {
              if (visited && onSelectState) {
                onSelectState(selectedState === name ? null : name);
              }
            }}
          />
        );
      })}
    </svg>
  );
});

export const StateMap = memo(function StateMap({
  activities,
  filter,
  onSelectState,
  selectedState,
}: StateMapProps) {
  const { locale } = useLocale();
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [paths, setPaths] = useState<SimplifiedStatePath[]>(
    () => cachedPaths ?? []
  );

  // Lazy-load pre-projected & Douglas-Peucker simplified paths (~20KB vs 576KB raw GeoJSON)
  useEffect(() => {
    if (cachedPaths) return;
    let active = true;
    import('virtual:us-states-paths').then((mod) => {
      cachedPaths = mod.default;
      if (active) setPaths(mod.default);
    });
    return () => {
      active = false;
    };
  }, []);

  const stateCount = getActivityIndex(activities).stateCounts;
  const visitedCount = countStates(stateCount);
  const displayState = hoveredState ?? selectedState;
  const displayCount = displayState ? (stateCount.get(displayState) ?? 0) : 0;

  const handleHover = useCallback((name: string | null) => {
    setHoveredState(name);
  }, []);

  return (
    <div
      role="region"
      aria-label={locale === 'zh' ? '足迹地图' : 'Footprint map'}
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">
          {locale === 'zh' ? '足迹地图' : 'Footprint Map'}
        </h2>
        <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
          {selectedState ? (
            <button
              type="button"
              onClick={() => onSelectState?.(null)}
              className="flex items-center gap-1 text-[var(--color-accent)] transition-opacity hover:opacity-70"
            >
              <svg
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              {locale === 'zh' ? '清除筛选' : 'Clear'}
            </button>
          ) : (
            <>
              <span className="font-mono font-bold text-[var(--color-accent)]">
                {visitedCount}
              </span>
              <span>/ 50 {locale === 'zh' ? '州' : 'states'}</span>
            </>
          )}
        </div>
      </div>

      {/* SVG Map — aspect-ratio wrapper prevents stretching */}
      <div className="relative" style={{ aspectRatio: `${SVG_W} / ${SVG_H}` }}>
        <StateMapSvg
          paths={paths}
          filter={filter}
          stateCount={stateCount}
          selectedState={selectedState}
          locale={locale}
          onSelectState={onSelectState}
          onHoverState={handleHover}
        />
      </div>

      {/* Tooltip */}
      <div className="mt-1.5 h-4 text-xs text-[var(--color-muted)]">
        {displayState && (
          <>
            <span className="font-medium text-[var(--color-text)]">
              {displayState}
            </span>
            {displayCount > 0 && (
              <span className="ml-1.5">
                {displayCount} {locale === 'zh' ? '次' : 'activities'}
              </span>
            )}
            {selectedState === displayState && !hoveredState && (
              <span className="ml-1.5 text-[var(--color-accent)]">
                {locale === 'zh' ? '（已筛选）' : '(filtered)'}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
});

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Marker, useMap, type MapRef } from 'react-map-gl/maplibre';
import { LngLatBounds } from 'maplibre-gl';
import { IS_CHINESE } from '../../utils/const';
import { formatKm, projectTour, type Tour } from './tourLayout';
import styles from './tour.module.css';

function stopsCamera(map: MapRef, stops: Tour['stops'], maxZoom: number) {
  const bounds = new LngLatBounds();
  for (const stop of stops) bounds.extend(stop.center);
  const compact = map.getContainer().clientWidth < 540;
  return map.cameraForBounds(bounds, {
    padding: compact
      ? { left: 40, right: 60, top: 78, bottom: 86 }
      : { left: 75, right: 90, top: 95, bottom: 106 },
    maxZoom,
  });
}

function useTourFrame(
  tour: Tour,
  cities: { city: string; distance: string }[]
) {
  const { current: map } = useMap();
  const [frame, setFrame] = useState<{
    tour: Tour;
    points: ReturnType<typeof projectTour>;
    play: boolean;
  } | null>(null);

  useEffect(() => {
    if (!map) return;
    const { stops, trips, selectedIndex, selectedTrip } = tour;
    const view =
      selectedTrip !== null
        ? trips[selectedTrip].group.view
        : selectedIndex === null
          ? null
          : stops[selectedIndex].view;
    const target = view
      ? {
          center: [view.longitude!, view.latitude!] as [number, number],
          zoom: view.zoom!,
        }
      : stopsCamera(map, stops, 10.5);
    if (target?.zoom == null) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let play = tour.play && !motion.matches;
    let raf = 0;
    const project = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setFrame({ tour, points: projectTour(map, tour, cities), play });
      });
    };
    const interrupt = () => {
      play = false;
      project();
    };
    const ready = () => {
      map.off('moveend', ready);
      if (view) return;
      // Wait for react-map-gl to apply the controlled camera's final move.
      raf = requestAnimationFrame(() => {
        raf = 0;
        setFrame({ tour, points: projectTour(map, tour, cities), play });
        map.on('move', project);
        map.on('dragstart', interrupt);
        map.on('zoomstart', interrupt);
        map.on('resize', interrupt);
        motion.addEventListener('change', interrupt);
      });
    };

    map.stop();
    map.on('moveend', ready);
    const zoomDiff = Math.abs(map.getZoom() - target.zoom);
    const camera = { ...target, bearing: 0, pitch: 0 };
    const sameCamera =
      target.center &&
      zoomDiff < 0.001 &&
      map.project(target.center).dist(map.project(map.getCenter())) < 1;
    if (motion.matches || sameCamera) map.jumpTo(camera);
    else if (zoomDiff > 2) map.flyTo({ ...camera, duration: 960 });
    else map.easeTo({ ...camera, duration: 580 });
    return () => {
      cancelAnimationFrame(raf);
      map.off('moveend', ready);
      map.off('move', project);
      map.off('dragstart', interrupt);
      map.off('zoomstart', interrupt);
      map.off('resize', interrupt);
      motion.removeEventListener('change', interrupt);
      map.stop();
    };
  }, [map, tour, cities]);
  return frame?.tour === tour ? frame : null;
}

interface Props {
  tour: Tour;
  onSelect: (_index: number, _trip?: number | null) => void;
  onOverview: () => void;
}

// Nested dashes taper the moving highlight along the curve, including
// short hops where a fixed-length tail would cover both numbered stops.
const tailLengths = [0.145, 0.108, 0.076, 0.049, 0.027];

const CityTour = ({ tour, onSelect, onOverview }: Props) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const [arrived, setArrived] = useState(-1);
  const dockRef = useRef<HTMLDivElement>(null);
  const { current: map } = useMap();
  const { stops, trips, selectedIndex, selectedTrip } = tour;
  const hasReturns = trips.length > stops.length;
  const summarize = useMemo(
    () => (groups: Tour['stops']) =>
      groups.map((stop) => {
        const km =
          stop.runs.reduce((sum, r) => sum + (r.distance || 0), 0) / 1000;
        return {
          city: stop.city,
          distance: formatKm(km),
          count: stop.runs.length,
        };
      }),
    []
  );
  const cities = useMemo(() => summarize(stops), [summarize, stops]);
  const visits = useMemo(
    () => summarize(trips.map((trip) => trip.group)),
    [summarize, trips]
  );
  const frame = useTourFrame(tour, cities);
  const current = frame?.play ? (trips[arrived]?.place ?? -1) : selectedIndex;
  const currentTrip = frame?.play ? arrived : selectedTrip;
  const selected =
    selectedTrip !== null
      ? trips[selectedTrip].group
      : selectedIndex === null
        ? null
        : stops[selectedIndex];

  const highlight = (i: number) => {
    setArrived(i);
    const strip = dockRef.current;
    const item = strip?.children[i] as HTMLElement | undefined;
    if (
      strip &&
      item &&
      (item.offsetLeft < strip.scrollLeft ||
        item.offsetLeft + item.offsetWidth >
          strip.scrollLeft + strip.clientWidth)
    ) {
      strip.scrollTo({
        left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2,
        behavior: 'smooth',
      });
    }
  };

  const itemProps = (
    number: number,
    { city, distance, count }: (typeof cities)[number],
    firstVisit: string,
    place: number,
    trip: number | null
  ) => {
    const date = tour.isTotal
      ? ` · ${IS_CHINESE ? '首次' : 'First visit'} ${firstVisit.slice(0, 10)}`
      : hasReturns
        ? ` · ${firstVisit.slice(0, 10)}`
        : '';
    const description = `${number} · ${city} · ${distance} km · ${count}${IS_CHINESE ? '次' : ' runs'}${date}`;
    return {
      'aria-label': description,
      onMouseEnter: () => setHovered(place),
      onMouseLeave: () => setHovered(null),
      onFocus: () => setHovered(place),
      onBlur: () => setHovered(null),
      onClick: () => {
        const strip = dockRef.current;
        const item = strip?.children[trip ?? place] as HTMLElement | undefined;
        if (strip && item)
          strip.scrollLeft =
            item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2;
        setHovered(null);
        onSelect(place, trip);
      },
    };
  };

  return (
    <div
      className={styles.tour}
      data-play={!!frame?.play}
      data-dense={stops.length > 10}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {selected && !selected.trackRuns.length && (
        <Marker longitude={selected.center[0]} latitude={selected.center[1]}>
          <span className={styles.cityOnly}>
            <strong>{selected.city}</strong>
            {IS_CHINESE
              ? '无本地轨迹，显示城市位置'
              : 'City location · No local GPS route'}
          </span>
        </Marker>
      )}
      {frame && (
        <>
          <svg
            className={styles.paths}
            width="100%"
            height="100%"
            aria-hidden="true"
          >
            {frame.points.legs.map(
              ({ leg }, i) =>
                leg && (
                  <g
                    key={trips[i].group.runs[0].run_id}
                    style={
                      {
                        '--start': `${leg.departure}ms`,
                        '--duration': `${leg.duration}ms`,
                      } as CSSProperties
                    }
                  >
                    <path
                      className={styles.track}
                      pathLength="1"
                      d={leg.path}
                    />
                    <path className={styles.line} pathLength="1" d={leg.path} />
                    {frame.play && (
                      <g className={styles.comet}>
                        {tailLengths.map((length) => (
                          <path
                            key={length}
                            className={styles.tail}
                            style={
                              {
                                '--from': length,
                                '--to': length - 1,
                              } as CSSProperties
                            }
                            pathLength="1"
                            d={leg.path}
                          />
                        ))}
                        <path
                          className={styles.head}
                          pathLength="1"
                          d={leg.path}
                        />
                      </g>
                    )}
                  </g>
                )
            )}
          </svg>
          {frame.points.stops.map(
            ({ x, y, arrival, label, first, members, caption }) => {
              const i = members[0];
              const merged = members.length > 1;
              const has = (place: number | null) =>
                place !== null && members.includes(place);
              const active = hovered === null ? has(current) : has(hovered);
              const props = merged
                ? {
                    'aria-label': IS_CHINESE
                      ? `${stops[i].city} 附近 ${members.length} 个地点 · ${caption.distance} km · 放大查看`
                      : `${members.length} places around ${stops[i].city} · ${caption.distance} km · Zoom in`,
                    onClick: () => {
                      if (!map) return;
                      const camera = stopsCamera(
                        map,
                        members.map((m) => stops[m]),
                        14
                      );
                      if (camera) map.flyTo({ ...camera, duration: 960 });
                    },
                  }
                : itemProps(first + 1, cities[i], stops[i].firstVisit, i, null);
              return (
                <button
                  key={stops[i].runs[0].run_id}
                  type="button"
                  {...props}
                  className={styles.stop}
                  style={
                    {
                      left: x,
                      top: y,
                      '--arrival': `${arrival}ms`,
                    } as CSSProperties
                  }
                  data-highlight={active}
                  data-muted={hovered !== null && !has(hovered)}
                >
                  {label?.leader && (
                    <span
                      className={styles.leader}
                      style={{
                        width: Math.hypot(label.x, label.y),
                        transform: `rotate(${Math.atan2(label.y, label.x)}rad)`,
                      }}
                    />
                  )}
                  <span className={styles.number} data-merged={merged}>
                    {merged ? members.length : first + 1}
                  </span>
                  {(label || active) && (
                    <span
                      className={styles.label}
                      style={
                        label
                          ? {
                              left: `calc(50% + ${label.x}px)`,
                              top: `calc(50% + ${label.y}px)`,
                            }
                          : { top: -16, pointerEvents: 'none' }
                      }
                    >
                      {caption.city}
                      <span className={styles.distance}>
                        {caption.distance} km
                      </span>
                    </span>
                  )}
                </button>
              );
            }
          )}
          {/* Marks each arrival, including returns to an earlier place */}
          {frame.play &&
            frame.points.legs.map(({ arrival }, i) => (
              <span
                key={trips[i].group.runs[0].run_id}
                className={styles.tick}
                style={{ animationDelay: `${arrival}ms` }}
                onAnimationStart={() => highlight(i)}
              />
            ))}
        </>
      )}
      {stops.length > 1 && (
        <div className={styles.dock}>
          {frame?.play && (
            <span
              className={styles.progress}
              style={{
                animationDuration: `${frame.points.legs[frame.points.legs.length - 1].arrival + 680}ms`,
              }}
              onAnimationEnd={() => {
                setArrived(-1);
                if (hovered === null)
                  dockRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
              }}
            />
          )}

          <button
            type="button"
            className={styles.all}
            aria-pressed={selectedIndex === null}
            onClick={() => {
              setHovered(null);
              onOverview();
            }}
          >
            {IS_CHINESE ? '全部' : 'All'} ({cities.length})
          </button>
          <div className={styles.strip} ref={dockRef}>
            {visits.map((visit, i) => {
              const { place, group } = trips[i];
              const date = group.firstVisit.slice(0, 10);
              return (
                <button
                  type="button"
                  key={group.runs[0].run_id}
                  {...itemProps(
                    i + 1,
                    visit,
                    group.firstVisit,
                    place,
                    hasReturns ? i : null
                  )}
                  aria-pressed={
                    hasReturns ? selectedTrip === i : selectedIndex === i
                  }
                  data-highlight={
                    hovered === null
                      ? currentTrip === i
                      : !hasReturns && hovered === i
                  }
                  className={styles.item}
                >
                  <span className={styles.index}>{i + 1}</span>
                  <span className={styles.details}>
                    {visit.city}{' '}
                    <span className={styles.km}>{visit.distance} km</span>
                    {(tour.isTotal || hasReturns) && (
                      <time dateTime={date}>{date}</time>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
export default CityTour;

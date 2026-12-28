import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import {
  sortDateFunc,
  sortDateFuncReverse,
  convertMovingTime2Sec,
  Activity,
  RunIds,
} from '../../utils/utils';
import { IS_CHINESE, SHOW_ELEVATION_GAIN } from '../../utils/const';
import { DIST_UNIT } from '../../utils/utils';

import { useIsNarrow } from '@core/hooks/useIsNarrow';
import RunRow from './RunRow';
import styles from './style.module.css';

interface IRunTableProperties {
  runs: Activity[];
  locateActivity: (_runIds: RunIds) => void;
  runIndex: number;
  setRunIndex: (_index: number) => void;
}

type SortFunc = (_a: Activity, _b: Activity) => number;
type SortDirection = 'ascending' | 'descending';

interface SortState {
  direction: SortDirection;
  key: string;
}

// Narrow screens list only the first rows, so the stats below stay reachable
const NARROW_ROW_LIMIT = 7;

const RunTable = ({
  runs,
  locateActivity,
  runIndex,
  setRunIndex,
}: IRunTableProperties) => {
  const [sortState, setSortState] = useState<SortState | null>(null);
  // Remembers which list was expanded, so a new filter starts collapsed
  const [expandedRuns, setExpandedRuns] = useState<Activity[] | null>(null);
  const isNarrow = useIsNarrow();
  const runIndexRef = useRef(runIndex);
  useEffect(() => {
    runIndexRef.current = runIndex;
  }, [runIndex]);

  const sortKeys = useMemo(() => {
    const keys = [DIST_UNIT, 'Elev', 'Pace', 'BPM', 'Time', 'Date'];
    return SHOW_ELEVATION_GAIN ? keys : keys.filter((key) => key !== 'Elev');
  }, []);

  const getSortFunction = useCallback(
    (key: string, direction: SortDirection): SortFunc | undefined => {
      const multiplier = direction === 'ascending' ? 1 : -1;

      if (key === DIST_UNIT) {
        return (a, b) => (a.distance - b.distance) * multiplier;
      }
      if (key === 'Elev') {
        return (a, b) =>
          ((a.elevation_gain ?? 0) - (b.elevation_gain ?? 0)) * multiplier;
      }
      if (key === 'Pace') {
        return (a, b) => (a.average_speed - b.average_speed) * multiplier;
      }
      if (key === 'BPM') {
        return (a, b) =>
          ((a.average_heartrate ?? 0) - (b.average_heartrate ?? 0)) *
          multiplier;
      }
      if (key === 'Time') {
        return (a, b) =>
          (convertMovingTime2Sec(a.moving_time) -
            convertMovingTime2Sec(b.moving_time)) *
          multiplier;
      }
      if (key === 'Date') {
        return direction === 'ascending' ? sortDateFuncReverse : sortDateFunc;
      }

      return undefined;
    },
    []
  );

  const displayedRuns = useMemo(() => {
    if (!sortState) return runs;

    const sortFunction = getSortFunction(sortState.key, sortState.direction);
    if (!sortFunction) return runs;

    return runs.slice().sort(sortFunction);
  }, [getSortFunction, runs, sortState]);

  const canCollapse = isNarrow && displayedRuns.length > NARROW_ROW_LIMIT;
  const isExpanded = expandedRuns === runs;
  const visibleRuns =
    canCollapse && !isExpanded
      ? displayedRuns.slice(0, NARROW_ROW_LIMIT)
      : displayedRuns;

  const runIndexById = useMemo(
    () => new Map(runs.map((run, index) => [run.run_id, index])),
    [runs]
  );

  const handleClick = useCallback((key: string) => {
    setSortState((currentState) => {
      const initialDirection = key === 'Date' ? 'ascending' : 'descending';
      const nextDirection =
        currentState?.key === key
          ? currentState.direction === 'descending'
            ? 'ascending'
            : 'descending'
          : initialDirection;

      return { key, direction: nextDirection };
    });
  }, []);

  const handleSelectRow = useCallback(
    (elementIndex: number, runId: number) => {
      if (runIndexRef.current === elementIndex) {
        setRunIndex(-1);
        locateActivity([]);
        return;
      }
      setRunIndex(elementIndex);
      locateActivity([runId]);
    },
    [locateActivity, setRunIndex]
  );

  return (
    <div className={styles.tableContainer}>
      <table className={styles.runTable} cellSpacing="0" cellPadding="0">
        <thead>
          <tr>
            <th>Name</th>
            {sortKeys.map((k) => {
              const active = sortState?.key === k;
              return (
                <th
                  key={k}
                  aria-sort={active ? sortState.direction : undefined}
                  className={`${styles.sortableHeader} ${active ? styles.sortableHeaderActive : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => handleClick(k)}
                    className={styles.sortButton}
                  >
                    <span>{k}</span>
                    <span aria-hidden="true" className={styles.sortArrow}>
                      {active
                        ? sortState.direction === 'ascending'
                          ? '↑'
                          : '↓'
                        : ''}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visibleRuns.map((run) => {
            const sourceIndex = runIndexById.get(run.run_id) ?? -1;
            return (
              <RunRow
                key={run.run_id}
                elementIndex={sourceIndex}
                run={run}
                isSelected={runIndex === sourceIndex}
                onSelect={handleSelectRow}
              />
            );
          })}
        </tbody>
      </table>
      {canCollapse && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setExpandedRuns(isExpanded ? null : runs)}
          className={styles.expandButton}
        >
          {isExpanded
            ? IS_CHINESE
              ? '收起'
              : 'Show less'
            : IS_CHINESE
              ? `显示全部 ${displayedRuns.length} 次活动`
              : `Show all ${displayedRuns.length} activities`}
        </button>
      )}
    </div>
  );
};

export default React.memo(RunTable);

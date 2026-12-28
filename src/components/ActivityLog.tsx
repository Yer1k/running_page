import { memo, useMemo, useState } from 'react';
import type { Activity, SportFilter } from '../types';
import { formatDuration, formatPace } from '../hooks/useActivities';
import {
  getActivityIndex,
  getActivityMovingSeconds,
} from '../core/activityIndex';
import { useLocale } from '../hooks/useLocale';
import { useIsNarrow } from '../core/hooks/useIsNarrow';

interface ActivityLogProps {
  activities: Activity[];
  years: number[];
  year: number | null;
  setYear: (y: number | null) => void;
  selectedActivity?: Activity | null;
  onSelectActivity?: (a: Activity | null) => void;
  filter?: SportFilter;
}

const PAGE_SIZE = 16;
const NARROW_PAGE_SIZE = 7;

type DistanceFilter = 'all' | '10' | '20' | '40';

// Types with a button of their own; the rest are grouped under "other"
const MAIN_TYPES = ['Run', 'Workout', 'Ride', 'Walk', 'Hike'];
const TYPE_FILTERS = ['all', ...MAIN_TYPES, 'other'];

const matchesType = (type: string, filter: string) =>
  filter === 'all' ||
  (filter === 'other' ? !MAIN_TYPES.includes(type) : type === filter);

const TYPE_ICONS: Record<string, string> = {
  Run: '🏃',
  Walk: '🚶',
  Workout: '🏋️',
  Ride: '🚴',
  Hike: '🥾',
  Soccer: '⚽',
  Swim: '🏊',
  AlpineSki: '⛷️',
  StandUpPaddleboarding: '🏄',
};

const TYPE_LABELS: Record<string, { zh: string; en: string }> = {
  Run: { zh: '跑步', en: 'Run' },
  Walk: { zh: '步行', en: 'Walk' },
  Workout: { zh: '训练', en: 'Workout' },
  Ride: { zh: '骑行', en: 'Ride' },
  Hike: { zh: '徒步', en: 'Hike' },
  Soccer: { zh: '足球', en: 'Soccer' },
  Swim: { zh: '游泳', en: 'Swim' },
  AlpineSki: { zh: '滑雪', en: 'Ski' },
  StandUpPaddleboarding: { zh: '桨板', en: 'Paddleboard' },
};

const MIN_DISTANCE_METERS: Record<DistanceFilter, number> = {
  all: 0,
  '10': 10000,
  '20': 20000,
  '40': 40000,
};

export const ActivityLog = memo(function ActivityLog({
  activities,
  years,
  year,
  setYear,
  selectedActivity,
  onSelectActivity,
}: ActivityLogProps) {
  const { t, locale } = useLocale();
  const pageSize = useIsNarrow() ? NARROW_PAGE_SIZE : PAGE_SIZE;
  const [page, setPage] = useState(0);
  const [distFilter, setDistFilter] = useState<DistanceFilter>('all');

  const [typeFilter, setTypeFilter] = useState('all');

  const byDistance = useMemo(() => {
    const base = getActivityIndex(activities).sortedDesc;
    const minMeters = MIN_DISTANCE_METERS[distFilter];
    if (minMeters === 0) return base;
    return base.filter((a) => a.distance >= minMeters);
  }, [activities, distFilter]);

  const sorted = useMemo(
    () =>
      typeFilter === 'all'
        ? byDistance
        : byDistance.filter((a) => matchesType(a.type, typeFilter)),
    [byDistance, typeFilter]
  );

  // Buttons for the types recorded in this year; counts follow the distance
  const recordedTypes = getActivityIndex(activities).sortedTypes;
  const typeOptions = TYPE_FILTERS.filter(
    (value) =>
      value === 'all' ||
      value === typeFilter ||
      recordedTypes.some((type) => matchesType(type, value))
  ).map((value) => ({
    value,
    count: byDistance.filter((a) => matchesType(a.type, value)).length,
  }));

  const typeLabel = (value: string) => {
    if (value === 'all') return locale === 'zh' ? '全部类型' : 'All types';
    if (value === 'other') return `📌 ${locale === 'zh' ? '其他' : 'Other'}`;
    return `${TYPE_ICONS[value]} ${TYPE_LABELS[value][locale]}`;
  };

  const selectedId = selectedActivity?.run_id;
  const [previousSelection, setPreviousSelection] = useState(selectedId);
  const [previousSorted, setPreviousSorted] = useState(sorted);
  const [previousPageSize, setPreviousPageSize] = useState(pageSize);
  if (
    previousSelection !== selectedId ||
    previousSorted !== sorted ||
    previousPageSize !== pageSize
  ) {
    setPreviousPageSize(pageSize);
    setPreviousSelection(selectedId);
    setPreviousSorted(sorted);
    const idx =
      selectedId != null
        ? sorted.findIndex((a) => a.run_id === selectedId)
        : -1;
    if (idx >= 0) {
      setPage(Math.floor(idx / pageSize));
    } else if (
      selectedId != null &&
      (distFilter !== 'all' || typeFilter !== 'all')
    ) {
      setDistFilter('all');
      setTypeFilter('all');
    } else {
      setPage(
        Math.min(page, Math.max(0, Math.ceil(sorted.length / pageSize) - 1))
      );
    }
  }

  const totalPages = Math.ceil(sorted.length / pageSize);
  const pageData = sorted.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div
      aria-label={t('activityLog')}
      role="region"
      className="activity-log-card rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 sm:p-6"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{t('activityLog')}</h2>
        <span className="text-sm text-[var(--color-muted)]">
          {t('showing')} {sorted.length ? page * pageSize + 1 : 0}-
          {Math.min((page + 1) * pageSize, sorted.length)} {t('of')}{' '}
          {sorted.length}
        </span>
      </div>

      {/* Type pills */}
      <div
        role="group"
        aria-label={locale === 'zh' ? '类型筛选' : 'Type filter'}
        className="mb-3 grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2"
      >
        {typeOptions.map(({ value, count }) => (
          <button
            type="button"
            key={value}
            aria-pressed={typeFilter === value}
            onClick={() => {
              onSelectActivity?.(null);
              setTypeFilter(value);
              setPage(0);
            }}
            className={`rounded-xl px-0.5 py-1 text-xs leading-tight font-medium sm:rounded-full sm:px-3 ${typeFilter === value ? 'bg-[var(--color-accent)] text-[var(--color-on-accent)]' : 'bg-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]'}`}
          >
            {typeLabel(value)}{' '}
            <span className="block font-mono sm:inline">{count}</span>
          </button>
        ))}
      </div>

      {/* Filters: distance pills + year dropdown on one row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={locale === 'zh' ? '距离筛选' : 'Distance filter'}
          className="flex flex-wrap items-center gap-2"
        >
          {(
            [
              ['all', locale === 'zh' ? '不限距离' : 'Any distance'],
              ['10', '10km+'],
              ['20', '20km+'],
              ['40', '40km+'],
            ] as [DistanceFilter, string][]
          ).map(([val, label]) => (
            <button
              type="button"
              key={val}
              aria-pressed={distFilter === val}
              onClick={() => {
                onSelectActivity?.(null);
                setDistFilter(val);
                setPage(0);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium ${distFilter === val ? 'bg-[var(--color-accent)] text-[var(--color-on-accent)]' : 'bg-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
          {locale === 'zh' ? '年份' : 'Year'}
          <select
            aria-label={locale === 'zh' ? '活动年份' : 'Activity year'}
            value={year === null ? 'all' : String(year)}
            onChange={(event) => {
              onSelectActivity?.(null);
              setYear(
                event.target.value === 'all' ? null : Number(event.target.value)
              );
              setPage(0);
            }}
            className={`h-8 cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors ${
              year === null
                ? 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text)] hover:border-[var(--color-muted)]'
                : 'border-[var(--color-accent)]/60 bg-[var(--color-accent)]/10 text-[var(--color-accent)]'
            }`}
          >
            <option value="all">{t('all')}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="table-scroll-hint mb-2 text-xs text-[var(--color-muted)]">
        {locale === 'zh'
          ? '左右滑动查看更多数据，点击记录查看路线'
          : 'Swipe for more details; select a run to view its route'}
      </p>
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-muted)]">
              <th className="pb-3 font-medium">{t('date')}</th>
              <th className="activity-type-column pb-3 font-medium">
                {t('type')}
              </th>
              <th className="pb-3 font-medium">{t('name')}</th>
              <th className="pb-3 font-medium">{t('distance')}</th>
              <th className="pb-3 font-medium">{t('duration')}</th>
              <th className="pb-3 font-medium">{t('pace')}</th>
              <th className="pb-3 font-medium">{t('hr')}</th>
            </tr>
          </thead>
          <tbody>
            {!pageData.length && (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-[var(--color-muted)]"
                >
                  {locale === 'zh'
                    ? '没有符合筛选条件的活动'
                    : 'No activities match these filters'}
                </td>
              </tr>
            )}
            {pageData.map((a) => {
              const isSelected = selectedId === a.run_id;
              return (
                <tr
                  key={a.run_id}
                  tabIndex={onSelectActivity ? 0 : undefined}
                  aria-selected={isSelected}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectActivity?.(isSelected ? null : a);
                    }
                  }}
                  onClick={() => onSelectActivity?.(isSelected ? null : a)}
                  className={`cursor-pointer border-b border-[var(--color-border)]/30 transition-colors ${
                    isSelected
                      ? 'bg-[var(--color-accent)]/8'
                      : 'hover:bg-[var(--color-bg)]'
                  }`}
                >
                  <td className="py-3 text-[var(--color-muted)]">
                    {a.start_date_local.slice(0, 10)}
                    <span className="activity-time">
                      {' '}
                      {a.start_date_local.slice(11, 16)}
                    </span>
                  </td>
                  <td className="activity-type-column py-3">
                    <span className="text-[var(--color-muted)]">
                      {TYPE_ICONS[a.type] ?? '📌'}{' '}
                      {TYPE_LABELS[a.type]?.[locale] ?? a.type}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className="activity-type-icon mr-1"
                      role="img"
                      aria-label={TYPE_LABELS[a.type]?.[locale] ?? a.type}
                    >
                      {TYPE_ICONS[a.type] ?? '📌'}
                    </span>
                    <span className="activity-name">
                      {a.name || (TYPE_LABELS[a.type]?.[locale] ?? a.type)}
                    </span>
                  </td>
                  <td
                    className={`py-3 font-mono font-medium ${
                      isSelected ? 'text-[var(--color-accent)]' : ''
                    }`}
                  >
                    {a.distance > 0 ? (
                      <>
                        {(a.distance / 1000).toFixed(1)}
                        <span className="ml-1 text-xs font-normal text-[var(--color-muted)]">
                          km
                        </span>
                      </>
                    ) : (
                      '--'
                    )}
                  </td>
                  <td className="py-3 text-[var(--color-muted)]">
                    {formatDuration(getActivityMovingSeconds(a))}
                  </td>
                  <td className="py-3 text-[var(--color-muted)]">
                    {a.distance > 0 ? formatPace(a.average_speed) : '--'}
                  </td>
                  <td className="py-3 text-[var(--color-muted)]">
                    {a.average_heartrate
                      ? Math.round(a.average_heartrate)
                      : '--'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-4">
        <button
          type="button"
          aria-label={
            locale === 'zh' ? '上一页活动' : 'Previous activities page'
          }
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          className="text-[var(--color-muted)] transition-colors hover:text-[var(--color-text)] disabled:opacity-30"
        >
          ←
        </button>
        <span className="text-sm text-[var(--color-muted)]">
          {t('page')} {totalPages ? page + 1 : 0} {t('pageOf')} {totalPages}{' '}
          {t('pages')}
        </span>
        <button
          type="button"
          aria-label={locale === 'zh' ? '下一页活动' : 'Next activities page'}
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={page >= totalPages - 1}
          className="text-[var(--color-muted)] transition-colors hover:text-[var(--color-text)] disabled:opacity-30"
        >
          →
        </button>
      </div>
    </div>
  );
});

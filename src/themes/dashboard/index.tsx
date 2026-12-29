import './index.css';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Analytics } from '@vercel/analytics/react';
import type { Activity } from '@/types';
import {
  useFilteredActivities,
  getAvailableYears,
  getActivityData,
} from '@/hooks/useActivities';
import { getActivityIndex, parseYear } from '@/core/activityIndex';
import { useTheme } from '@/hooks/useTheme';
import { useLocale } from '@/hooks/useLocale';
import { Header } from '@/components/Header';
import { StatsCards } from '@/components/StatsCards';
import { ContributionHeatmap } from '@/components/ContributionHeatmap';
import { ActivityLog } from '@/components/ActivityLog';
import { RouteMap } from '@/components/RouteMap';
import { CalendarWidget } from '@/components/CalendarWidget';
import { ProfileCard } from '@/components/ProfileCard';
import { PersonalBest } from '@/components/PersonalBest';
import { StateMap } from '@/components/StateMap';
import { sendGooglePageView } from '@/themes/classic/utils/analytics';

const TracksPage = lazy(() =>
  import('@/components/TracksPage').then((module) => ({
    default: module.TracksPage,
  }))
);
const SummaryPage = lazy(() =>
  import('@/components/SummaryPage').then((module) => ({
    default: module.SummaryPage,
  }))
);

type Page = 'home' | 'tracks' | 'summary';
const pageFromPath = (): Page => {
  const rel = window.location.pathname
    .slice(import.meta.env.BASE_URL.length)
    .replace(/\/$/, '');
  return rel === 'summary' ? 'summary' : rel === 'tracks' ? 'tracks' : 'home';
};

const EMPTY_ACTIVITIES: Activity[] = [];

function Dashboard() {
  const routeSectionRef = useRef<HTMLDivElement>(null);
  const activities = getActivityData() as Activity[];
  const { dark, toggle } = useTheme();
  const { t } = useLocale();
  const [filter] = useState('all' as const);
  // undefined until a year is picked; null means all years
  const [pickedYear, setPickedYear] = useState<number | null>();
  // Until then the heatmap and activity log show the latest year, and the rest
  // of the page shows every year
  const [defaultYear, setDefaultYear] = useState(
    () => getAvailableYears(activities)[0] ?? new Date().getFullYear()
  );
  const year = pickedYear ?? null;
  const shownYear = pickedYear === undefined ? defaultYear : pickedYear;
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(
    null
  );
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [page, setPage] = useState<Page>(pageFromPath);

  useEffect(() => {
    const onPopState = () => setPage(pageFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: Page) => {
    window.history.pushState(
      null,
      '',
      `${import.meta.env.BASE_URL}${next === 'home' ? '' : next}`
    );
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Path relative to the base URL, as the classic theme reports it.
  useEffect(() => {
    const { pathname, search } = window.location;
    sendGooglePageView(
      `/${pathname.slice(import.meta.env.BASE_URL.length)}${search}`
    );
  }, [page]);

  const selectState = useCallback((state: string | null) => {
    setSelectedState(state);
    setSelectedActivity(null);
  }, []);

  const handleSetYear = useCallback((value: number | null) => {
    setPickedYear(value);
    setSelectedActivity(null);
    setSelectedState(null);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedActivity(null);
  }, []);

  const [currentYear] = useState(() => new Date().getFullYear());
  const years = useMemo(() => getAvailableYears(activities), [activities]);
  const filtered = useFilteredActivities(activities, filter, year);
  const logActivities = useFilteredActivities(activities, filter, shownYear);

  const stateFiltered = useMemo(() => {
    if (!selectedState) return filtered;
    return (
      getActivityIndex(filtered).byState.get(selectedState) ?? EMPTY_ACTIVITIES
    );
  }, [filtered, selectedState]);

  const selectActivity = useCallback(
    (activity: Activity | null) => {
      setSelectedActivity(activity);
      if (activity) {
        setSelectedState(null);
        if (window.matchMedia('(max-width: 1023px)').matches) {
          requestAnimationFrame(() =>
            routeSectionRef.current?.scrollIntoView({
              block: 'start',
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                .matches
                ? 'instant'
                : 'smooth',
            })
          );
        }
        const actYear = parseYear(activity.start_date_local);
        // Keep the selection in the activity log
        if (pickedYear === undefined) {
          setDefaultYear(actYear);
        } else if (pickedYear !== null && actYear !== pickedYear) {
          setPickedYear(actYear);
        }
      }
    },
    [pickedYear]
  );

  const handleSummarySelectActivity = useCallback(
    (activity: Activity) => {
      navigate('home');
      setPickedYear(null);
      selectActivity(activity);
    },
    [navigate, selectActivity]
  );

  const handleTracksBack = useCallback(() => {
    navigate('home');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [navigate]);

  return (
    <div
      className="dashboard min-h-screen bg-[var(--color-bg)]"
      data-filter={filter}
    >
      <Header
        dark={dark}
        toggleTheme={toggle}
        activities={activities}
        page={page}
        onNavigate={navigate}
      />

      <Suspense
        fallback={
          <main
            className="mx-auto flex min-h-[60vh] max-w-[1400px] items-center justify-center p-6 text-sm text-[var(--color-muted)]"
            role="status"
          >
            {t('loading')}
          </main>
        }
      >
        {page === 'summary' ? (
          <SummaryPage
            activities={activities}
            onSelectActivity={handleSummarySelectActivity}
          />
        ) : page === 'tracks' ? (
          <TracksPage
            activities={activities}
            dark={dark}
            filter={filter}
            onSelectActivity={selectActivity}
            onBack={handleTracksBack}
          />
        ) : (
          <main className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 sm:py-6">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px]">
              {/* Left column */}
              <div className="min-w-0 space-y-6 overflow-hidden">
                <StatsCards
                  activities={filtered}
                  allActivities={activities}
                  year={year}
                  filter={filter}
                  onSelectActivity={selectActivity}
                />
                <ContributionHeatmap
                  activities={activities}
                  year={shownYear}
                  setYear={handleSetYear}
                  filter={filter}
                  onSelectActivity={selectActivity}
                />
                <ActivityLog
                  activities={logActivities}
                  years={years}
                  year={shownYear}
                  setYear={handleSetYear}
                  selectedActivity={selectedActivity}
                  onSelectActivity={selectActivity}
                  filter={filter}
                />
              </div>

              {/* Right column */}
              <div className="flex min-w-0 flex-col gap-6 overflow-hidden">
                <ProfileCard activities={activities} filter={filter} />
                <StateMap
                  activities={filtered}
                  filter={filter}
                  selectedState={selectedState}
                  onSelectState={selectState}
                />
                <div ref={routeSectionRef} className="scroll-mt-28">
                  <RouteMap
                    activities={stateFiltered}
                    allActivities={activities}
                    selectedActivity={selectedActivity}
                    dark={dark}
                    onClearSelection={handleClearSelection}
                  />
                </div>
                <PersonalBest
                  activities={activities}
                  onSelectActivity={selectActivity}
                />
                <CalendarWidget
                  key={year ?? 'all'}
                  selectedActivity={selectedActivity}
                  activities={filtered}
                  onSelectActivity={selectActivity}
                />
              </div>
            </div>
          </main>
        )}
      </Suspense>

      <footer className="border-t border-[var(--color-border)] py-6 text-center text-sm text-[var(--color-muted)]">
        &copy; {currentYear} Running Page 3.0
      </footer>
      {import.meta.env.VERCEL && <Analytics />}
    </div>
  );
}

export default Dashboard;

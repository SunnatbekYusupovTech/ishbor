'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Plus,
  Search,
  Users,
  Building2,
  Briefcase,
  SlidersHorizontal,
  X,
  EyeOff,
  ShieldCheck,
  Bookmark,
  LogIn,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { api, ApiError, tokenStore } from '@/lib/api';
import type { Job, Level, Stack, ListingType, Me } from '@/types/domain';
import { JobCard } from '@/components/JobCard';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useFavorites } from '@/lib/favorites';
import { hiddenJobs, useHiddenJobs } from '@/lib/hidden';
import { useBlacklistedCompanies } from '@/lib/companyBlacklist';
import { RegionSelect } from '@/components/region-select';
import { useSidebarSlot } from '@/components/dashboard/SidebarSlotContext';
import { cn } from '@/lib/utils';

const LEVELS: Level[] = ['junior', 'middle', 'senior'];
const STACKS: Stack[] = ['frontend', 'backend', 'fullstack', 'mobile'];

/** Quick "saved search" presets shown in the sidebar. */
const PRESETS: { stack: Stack; level: Level }[] = [
  { stack: 'frontend', level: 'junior' },
  { stack: 'backend', level: 'middle' },
  { stack: 'fullstack', level: 'senior' },
];

/**
 * Feed tab. Guests and seekers get 'all' (employers + seekers side by side),
 * 'vacancy' and 'resume'. Employers look for workers, not jobs, so they get
 * 'resume' (workers, their default) and 'mine' (the vacancies they posted).
 */
type RoleFilter = 'all' | ListingType | 'mine';

/** Server-side sort options (mirrors the backend `sort` query param). */
type SortOption = 'newest' | 'oldest' | 'salary_asc' | 'salary_desc';
const SORT_OPTIONS: SortOption[] = ['newest', 'oldest', 'salary_asc', 'salary_desc'];

export default function JobsPage() {
  const t = useTranslations('jobs');
  const tl = useTranslations('levels');
  const ts = useTranslations('stacks');

  const [role, setRole] = useState<RoleFilter>('all');
  const [level, setLevel] = useState<Level | null>(null);
  const [selectedStacks, setSelectedStacks] = useState<Stack[]>([]);
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [authed, setAuthed] = useState(false);
  // Who is looking: `undefined` until known. An employer's feed is a
  // different list, so the first fetch waits for this.
  const [viewer, setViewer] = useState<Me | null | undefined>(undefined);
  const setSidebarContent = useSidebarSlot();

  const favIds = useFavorites();
  const hiddenIds = useHiddenJobs();
  const blacklistedCompanies = useBlacklistedCompanies();

  // Read the "saved" view intent (from the sidebar heart) + a `?q=` deep link
  // (from the header's global search) + `?stack=` (multi-select stack filter)
  // + auth state, all on mount.
  useEffect(() => {
    setAuthed(!!tokenStore.get());
    const params = new URLSearchParams(window.location.search);
    setSavedOnly(params.get('saved') === '1');
    setHiddenOnly(params.get('hidden') === '1');
    const q = params.get('q');
    if (q) setQuery(q);
    const stackParam = params.get('stack');
    if (stackParam) {
      const valid = (STACKS as string[]).includes.bind(STACKS);
      const parsed = stackParam.split(',').map((s) => s.trim()).filter(valid);
      if (parsed.length) setSelectedStacks(parsed as Stack[]);
    }
    // `?mine=1` — "My vacancies" (e.g. right after posting one). Ignored for non-employers.
    if (params.get('mine') === '1') setRole('mine');
  }, []);

  // The viewer's role picks the tabs. Also follows a live role switch
  // (`RoleSelectDialog` → `ishzone:me-updated`) without a reload.
  useEffect(() => {
    let cancelled = false;
    const onMeUpdated = (e: Event) => setViewer((e as CustomEvent<Me>).detail);
    window.addEventListener('ishzone:me-updated', onMeUpdated);
    if (tokenStore.get()) {
      api
        .me()
        .then((me) => !cancelled && setViewer(me))
        .catch(() => !cancelled && setViewer(null));
    } else {
      setViewer(null);
    }
    return () => {
      cancelled = true;
      window.removeEventListener('ishzone:me-updated', onMeUpdated);
    };
  }, []);

  const viewerKnown = viewer !== undefined;
  const viewerId = viewer?.id;
  const viewerRole = viewer?.role;
  const isEmployer = viewerRole === 'employer';
  // The tab actually shown: a tab the viewer's role doesn't have falls back
  // to that role's default.
  const activeRole: RoleFilter = isEmployer
    ? role === 'mine' || role === 'resume'
      ? role
      : 'resume'
    : role === 'mine'
      ? 'all'
      : role;

  /** Tab change — `?mine=1` stays in the URL while "My vacancies" is open. */
  const selectRole = (value: RoleFilter) => {
    setRole(value);
    const url = new URL(window.location.href);
    if (value === 'mine') url.searchParams.set('mine', '1');
    else url.searchParams.delete('mine');
    window.history.replaceState(null, '', url.toString());
  };

  // A role switch starts the feed over on the new role's default tab.
  const prevViewerRole = useRef(viewerRole);
  useEffect(() => {
    if (prevViewerRole.current && viewerRole && prevViewerRole.current !== viewerRole) selectRole('all');
    prevViewerRole.current = viewerRole;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a role change should reset the tab.
  }, [viewerRole]);

  const toggleSaved = (val: boolean) => {
    setSavedOnly(val);
    const url = new URL(window.location.href);
    if (val) url.searchParams.set('saved', '1');
    else url.searchParams.delete('saved');
    window.history.replaceState(null, '', url.toString());
  };

  const toggleHidden = (val: boolean) => {
    setHiddenOnly(val);
    const url = new URL(window.location.href);
    if (val) url.searchParams.set('hidden', '1');
    else url.searchParams.delete('hidden');
    window.history.replaceState(null, '', url.toString());
  };

  /** Multi-select stack filter — state + the `?stack=` URL param stay in sync. */
  const applyStacks = (next: Stack[]) => {
    setSelectedStacks(next);
    const url = new URL(window.location.href);
    if (next.length) url.searchParams.set('stack', next.join(','));
    else url.searchParams.delete('stack');
    window.history.replaceState(null, '', url.toString());
  };

  useEffect(() => {
    if (!viewerKnown) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getJobs({
        type: activeRole === 'all' ? undefined : activeRole === 'mine' ? 'vacancy' : activeRole,
        postedBy: activeRole === 'mine' ? viewerId : undefined,
        level: level ?? undefined,
        stack: selectedStacks.length ? selectedStacks.join(',') : undefined,
        location: location.trim() || undefined,
        salaryMin: salaryMin.trim() ? Number(salaryMin) : undefined,
        salaryMax: salaryMax.trim() ? Number(salaryMax) : undefined,
        sort,
      })
      .then((data) => !cancelled && setJobs(data))
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : t('loadError')))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [viewerKnown, viewerId, activeRole, level, selectedStacks, location, salaryMin, salaryMax, sort, t]);

  // Client-side pipeline: drop hidden + blacklisted-company → saved-only → text search.
  // `hiddenOnly` inverts it — show exactly the hidden set (so you can manage them).
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const favSet = new Set(favIds);
    const hiddenSet = new Set(hiddenIds);
    const companySet = new Set(blacklistedCompanies);
    return jobs.filter((j) => {
      if (hiddenOnly) return hiddenSet.has(j.id);
      if (hiddenSet.has(j.id)) return false;
      if (j.company && companySet.has(j.company.trim().toLowerCase())) return false;
      if (savedOnly && !favSet.has(j.id)) return false;
      if (!q) return true;
      return [j.title, j.company, j.description, j.postedByName]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [jobs, query, hiddenIds, blacklistedCompanies, savedOnly, hiddenOnly, favIds]);

  const hasFilters =
    level !== null ||
    selectedStacks.length > 0 ||
    query.trim() !== '' ||
    location.trim() !== '' ||
    salaryMin.trim() !== '' ||
    salaryMax.trim() !== '' ||
    sort !== 'newest';
  const resetFilters = () => {
    setLevel(null);
    applyStacks([]);
    setQuery('');
    setLocation('');
    setSalaryMin('');
    setSalaryMax('');
    setSort('newest');
  };
  const hideJob = (id: string) => hiddenJobs.hide(id);

  // Push this page's sidebar widgets (activity/filters/saved-searches/promo)
  // into the persistent `LeftSidebar` — same JSX, same state/handlers as
  // before, just rendered through the shared slot instead of a local
  // `<aside>` (see `SidebarSlotContext`). Cleared on unmount so navigating
  // away doesn't leave stale filters showing in the sidebar.
  useEffect(() => {
    setSidebarContent(
      <>
        {/* Filters */}
        <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <SlidersHorizontal className="h-4 w-4" />
              {t('filters')}
            </span>
            {hasFilters && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                {t('reset')}
              </button>
            )}
          </div>
          <MultiFilterGroup
            label={t('filterStack')}
            values={selectedStacks}
            options={STACKS}
            onChange={applyStacks}
            render={(v) => ts(v)}
            allLabel={t('all')}
          />
          <FilterGroup
            label={t('filterLevel')}
            value={level}
            options={LEVELS}
            onChange={setLevel}
            render={(v) => tl(v)}
            allLabel={t('all')}
          />

          {/* Location */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('filterLocation')}
            </span>
            <RegionSelect
              value={location}
              onChange={setLocation}
              className="mt-2"
              triggerClassName="h-9 rounded-lg focus-visible:ring-2 focus-visible:ring-ring/25"
            />
          </div>

          {/* Salary range */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('filterSalary')}
            </span>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder={t('salaryMinPlaceholder')}
                className="h-9 w-full rounded-lg border bg-background px-3 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25"
              />
              <span className="text-muted-foreground">–</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder={t('salaryMaxPlaceholder')}
                className="h-9 w-full rounded-lg border bg-background px-3 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25"
              />
            </div>
          </div>

          {/* Sort */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('sortBy')}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="mt-2 h-9 w-full rounded-lg border bg-background px-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {t(`sort_${o}`)}
                </option>
              ))}
            </select>
          </div>

          {/* Hidden listings — view the hidden set (with count) */}
          {hiddenIds.length > 0 && (
            <button
              onClick={() => toggleHidden(!hiddenOnly)}
              aria-pressed={hiddenOnly}
              className={cn(
                'flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                hiddenOnly
                  ? 'border-primary bg-primary/5 text-foreground'
                  : 'border-border text-muted-foreground hover:bg-accent',
              )}
            >
              <span className="flex items-center gap-2">
                <EyeOff className={cn('h-4 w-4', hiddenOnly ? 'text-primary' : 'text-muted-foreground')} />
                {t('sidebarHidden', { count: hiddenIds.length })}
              </span>
              {hiddenOnly ? <X className="h-4 w-4 text-muted-foreground" /> : null}
            </button>
          )}
        </div>

        {/* Saved searches (presets) */}
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <Bookmark className="h-4 w-4" />
            {t('sidebarSearches')}
          </h2>
          <div className="mt-3 flex flex-col gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={`${p.stack}-${p.level}`}
                onClick={() => {
                  applyStacks([p.stack]);
                  setLevel(p.level);
                }}
                className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <span className="font-medium text-foreground">{ts(p.stack)}</span>
                <span className="text-xs">{tl(p.level)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Verify-skills promo */}
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 to-primary/5 p-4 shadow-sm">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="mt-2 text-sm font-bold">{t('promoTitle')}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('promoBody')}</p>
          <Button asChild size="sm" className="mt-3 w-full">
            <Link href="/test">{t('promoCta')}</Link>
          </Button>
        </div>

        {/* Guest sign-in nudge */}
        {!authed && (
          <div className="rounded-2xl border border-dashed p-4 text-center">
            <p className="text-xs text-muted-foreground">{t('guestPrompt')}</p>
            <Button asChild variant="outline" size="sm" className="mt-2.5 w-full">
              <Link href="/login">
                <LogIn className="h-4 w-4" />
                {t('signIn')}
              </Link>
            </Button>
          </div>
        )}
      </>,
    );
    return () => setSidebarContent(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `setSidebarContent` (useState setter) and the `t`/`ts`/`tl` translators are stable references; only the filter values below should retrigger this.
  }, [
    selectedStacks,
    level,
    location,
    salaryMin,
    salaryMax,
    sort,
    authed,
    hasFilters,
    hiddenOnly,
    hiddenIds.length,
  ]);

  const roleTabs: { value: RoleFilter; label: string; icon: React.ReactNode }[] = isEmployer
    ? [
        { value: 'resume', label: t('tabWorkers'), icon: <Users className="h-4 w-4" /> },
        { value: 'mine', label: t('tabMyVacancies'), icon: <Briefcase className="h-4 w-4" /> },
      ]
    : [
        { value: 'all', label: t('tabAll'), icon: <Users className="h-4 w-4" /> },
        { value: 'vacancy', label: t('tabEmployers'), icon: <Building2 className="h-4 w-4" /> },
        { value: 'resume', label: t('tabSeekers'), icon: <Users className="h-4 w-4" /> },
      ];

  // Sliding-pill indicator for the role tabs — measures the active button's
  // own position/width and animates a single background block to it, instead
  // of each button abruptly swapping its own background colour.
  const tabsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const recompute = () => {
      const btn = tabsRef.current[activeRole];
      if (btn) setPill({ left: btn.offsetLeft, width: btn.offsetWidth });
    };
    recompute();
    window.addEventListener('resize', recompute);
    return () => window.removeEventListener('resize', recompute);
  }, [activeRole, isEmployer, viewerKnown]);

  // Employers see "Workers" / "My vacancies" headings instead of the job-board ones.
  const heading = isEmployer
    ? activeRole === 'mine'
      ? { title: t('myVacanciesTitle'), subtitle: t('myVacanciesSubtitle') }
      : { title: t('workersTitle'), subtitle: t('workersSubtitle') }
    : { title: t('title'), subtitle: t('subtitle') };

  return (
    <div className="space-y-5">
      {/* ── Search band ─────────────────────────────────────────── */}
      {/* Heading and tabs stay invisible (space kept) until the viewer's role
          is known, so an employer never sees the job-board version flash. */}
      <section>
        <h1 className={cn('text-2xl font-extrabold tracking-tight md:text-3xl', !viewerKnown && 'invisible')}>
          {heading.title}
        </h1>
        <p className={cn('mt-1 max-w-2xl text-sm text-muted-foreground', !viewerKnown && 'invisible')}>
          {heading.subtitle}
        </p>

        <div className="mt-4 flex flex-col gap-2.5 md:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="h-12 w-full rounded-xl border bg-card pl-11 pr-4 text-sm shadow-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25"
            />
          </div>
          <Button asChild size="lg" className="h-12 shrink-0 px-6 text-sm font-semibold">
            <Link href="/jobs/new">
              <Plus className="h-4 w-4" />
              {t('post')}
            </Link>
          </Button>
        </div>

        {/* Role segmented control — a single pill slides between tabs
            (measured off the active button) instead of each tab's own
            background abruptly swapping colour. */}
        <div className={cn('mt-3 flex items-center justify-between gap-2', !viewerKnown && 'invisible')}>
          <div className="relative inline-flex rounded-xl border bg-card p-1 text-sm font-medium shadow-sm">
            {pill && (
              <span
                className="absolute inset-y-1 rounded-lg bg-primary shadow-sm transition-all duration-300 ease-out"
                style={{ left: pill.left, width: pill.width }}
              />
            )}
            {roleTabs.map((tab) => (
              <button
                key={tab.value}
                ref={(el) => {
                  tabsRef.current[tab.value] = el;
                }}
                onClick={() => selectRole(tab.value)}
                className={cn(
                  'relative z-10 flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors duration-300',
                  activeRole === tab.value ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.icon}
                <span className="hidden md:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Feed — filters/saved-searches now render in the persistent
          left sidebar (see the `setSidebarContent` effect above), so this
          column has the full content width to itself. ────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          {hiddenOnly ? (
            <p className="text-sm font-medium text-muted-foreground">
              {t('hiddenViewTitle')} · {filtered.length}
            </p>
          ) : (
            !loading &&
            !error && (
              <p className="text-sm font-medium text-muted-foreground">
                {t('resultsCount', { count: filtered.length })}
              </p>
            )
          )}
          <div className="flex items-center gap-3">
            {hiddenOnly ? (
              <>
                {hiddenIds.length > 0 && (
                  <button
                    onClick={() => hiddenJobs.clear()}
                    className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {t('restoreAll')}
                  </button>
                )}
                <button
                  onClick={() => toggleHidden(false)}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  {t('backToAll')}
                </button>
              </>
            ) : (
              <>
                {hiddenIds.length > 0 && (
                  <button
                    onClick={() => hiddenJobs.clear()}
                    className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {t('restoreHidden', { count: hiddenIds.length })}
                  </button>
                )}
                {savedOnly && (
                  <button
                    onClick={() => toggleSaved(false)}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <X className="h-3.5 w-3.5" />
                    {t('sidebarFavorites')}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {error ? null : loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border bg-muted/40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card py-20 text-center text-muted-foreground">
            <EyeOff className="h-10 w-10 opacity-40" />
            <p>{hiddenOnly ? t('hiddenEmpty') : activeRole === 'mine' ? t('myVacanciesEmpty') : t('empty')}</p>
            {(hasFilters || savedOnly || hiddenOnly) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  resetFilters();
                  toggleSaved(false);
                  toggleHidden(false);
                }}
              >
                {t('reset')}
              </Button>
            )}
          </div>
        ) : hiddenOnly ? (
          <div className="space-y-3">
            {filtered.map((job) => (
              <HiddenJobRow
                key={job.id}
                job={job}
                onUnhide={(id) => hiddenJobs.unhide(id)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((job) => (
              <JobCard key={job.id} job={job} onHide={hideJob} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** A compact row for the "hidden listings" view — title + Unhide action. */
function HiddenJobRow({ job, onUnhide }: { job: Job; onUnhide: (id: string) => void }) {
  const t = useTranslations('jobs');
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed bg-card p-4 shadow-sm">
      <div className="min-w-0">
        <p className="truncate font-semibold">{job.title}</p>
        <p className="truncate text-sm text-muted-foreground">{job.company ?? job.postedByName}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onUnhide(job.id)}
        className="shrink-0 gap-1.5"
      >
        <EyeOff className="h-4 w-4" />
        {t('unhide')}
      </Button>
    </div>
  );
}

interface FilterGroupProps<T extends string> {
  label: string;
  value: T | null;
  options: T[];
  onChange: (v: T | null) => void;
  render: (v: T) => string;
  allLabel: string;
}

function FilterGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  render,
  allLabel,
}: FilterGroupProps<T>) {
  return (
    <div>
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          onClick={() => onChange(null)}
          className={cn(
            'rounded-full border px-3 py-1 text-sm transition-colors',
            value === null
              ? 'border-primary bg-primary text-primary-foreground'
              : 'hover:bg-accent',
          )}
        >
          {allLabel}
        </button>
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(value === o ? null : o)}
            className={cn(
              'rounded-full border px-3 py-1 text-sm capitalize transition-colors',
              value === o ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {render(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Multi-select variant of `FilterGroup` — chips toggle in/out of `values`. */
function MultiFilterGroup<T extends string>({
  label,
  values,
  options,
  onChange,
  render,
  allLabel,
}: {
  label: string;
  values: T[];
  options: T[];
  onChange: (next: T[]) => void;
  render: (v: T) => string;
  allLabel: string;
}) {
  return (
    <div>
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onChange([])}
          className={cn(
            'rounded-full border px-3 py-1 text-sm transition-colors',
            values.length === 0
              ? 'border-primary bg-primary text-primary-foreground'
              : 'hover:bg-accent',
          )}
        >
          {allLabel}
        </button>
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() =>
              onChange(values.includes(o) ? values.filter((v) => v !== o) : [...values, o])
            }
            className={cn(
              'rounded-full border px-3 py-1 text-sm capitalize transition-colors',
              values.includes(o) ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {render(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ShieldCheck, Lock } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import { api, tokenStore, ApiError } from '@/lib/api';
import { TIERS, type CreateJobInput, type Level, type Stack, type Direction, type Role, type VerificationLevel, type SalaryCurrency } from '@/types/domain';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { RegionSelect } from '@/components/region-select';
import { CurrencySelect } from '@/components/currency-select';
import { formatSalaryAmount } from '@/lib/salary';
import { cn } from '@/lib/utils';

const LEVELS: Level[] = ['junior', 'middle', 'senior'];
const STACKS: Stack[] = ['frontend', 'backend', 'fullstack', 'mobile'];

/** The highest-ranked verification tier among the given ones (`'none'` when nothing is verified). */
function bestTier(tiers: VerificationLevel[]): VerificationLevel {
  let best: VerificationLevel = 'none';
  for (const tier of tiers) {
    if (TIERS.indexOf(tier) > TIERS.indexOf(best)) best = tier;
  }
  return best;
}

// Formats the part after the fixed "+998" prefix as the user types: XX-XXX-XX-XX.
function formatUzPhoneLocal(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 9);
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += `-${digits.slice(2, 5)}`;
  if (digits.length > 5) out += `-${digits.slice(5, 7)}`;
  if (digits.length > 7) out += `-${digits.slice(7, 9)}`;
  return out;
}

type Gate = 'checking' | 'unverified' | 'ready';

export default function NewJobPage() {
  const t = useTranslations('post');
  const router = useRouter();

  const [gate, setGate] = useState<Gate>('checking');
  const [role, setRole] = useState<Role>('seeker');
  const [verificationLevels, setVerificationLevels] = useState<Record<Direction, VerificationLevel>>({
    frontend: 'none',
    backend: 'none',
    fullstack: 'none',
    mobile: 'none',
  });

  useEffect(() => {
    if (!tokenStore.get()) {
      router.replace(('/login?next=/jobs/new') as '/login');
      return;
    }
    api
      .me()
      .then((profile) => {
        setRole(profile.role);
        setVerificationLevels(profile.verificationLevels);
        // Only seekers must be verified (in at least one direction); employers
        // post vacancies freely. Which SPECIFIC direction they need depends on
        // the stack they pick in the form below — checked there, not here.
        const verifiedAnywhere = Object.values(profile.verificationLevels).some((v) => v !== 'none');
        if (profile.role === 'seeker' && !verifiedAnywhere) {
          setGate('unverified');
        } else {
          setGate('ready');
        }
      })
      .catch(() => {
        tokenStore.clear();
        router.replace(('/login?next=/jobs/new') as '/login');
      });
  }, [router]);

  if (gate === 'checking') {
    return <p className="py-16 text-center text-sm text-muted-foreground">{t('checking')}</p>;
  }

  if (gate === 'unverified') {
    return (
      <div className="mx-auto max-w-md">
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Lock className="h-6 w-6 text-muted-foreground" />
            </div>
            <CardTitle>{t('lockedTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{t('lockedBody')}</p>
            <Button asChild className="w-full" size="lg">
              <Link href="/test">{t('takeTest')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <JobForm role={role} verificationLevels={verificationLevels} />;
}

type JobFieldErrors = Partial<Record<'title' | 'company' | 'description' | 'stacks' | 'salary' | 'location', string>>;

function JobForm({
  role,
  verificationLevels,
}: {
  role: Role;
  verificationLevels: Record<Direction, VerificationLevel>;
}) {
  const t = useTranslations('post');
  const tl = useTranslations('levels');
  const ts = useTranslations('stacks');
  const tr = useTranslations('regions');
  const router = useRouter();
  const isEmployer = role === 'employer';

  const [form, setForm] = useState<CreateJobInput>({
    title: '',
    company: '',
    description: '',
    level: 'junior',
    stacks: ['frontend'],
    location: tr('tashkentCity'),
    contactPhone: '',
    contactTelegram: '',
  });
  const [errors, setErrors] = useState<JobFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [phoneLocal, setPhoneLocal] = useState('');
  const [telegramLocal, setTelegramLocal] = useState('');
  const [salaryAmount, setSalaryAmount] = useState('');
  const [salaryCurrency, setSalaryCurrency] = useState<SalaryCurrency>('usd');

  // The badge shown/enforced is the BEST tier across the selected stacks —
  // passing a frontend test doesn't unlock a backend-only resume, but a
  // frontend+backend resume just needs at least one of the two verified.
  const stackTier = bestTier(form.stacks.map((s) => verificationLevels[s] ?? 'none'));
  const stackUnverified = !isEmployer && stackTier === 'none';

  const set = <K extends keyof CreateJobInput>(k: K, v: CreateJobInput[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((prev) => (prev[k as keyof JobFieldErrors] ? { ...prev, [k]: undefined } : prev));
  };

  const validate = (): JobFieldErrors => {
    const e: JobFieldErrors = {};
    if (form.title.trim().length < 2) e.title = t('errTitleRequired');
    if (isEmployer && (form.company ?? '').trim().length < 2) e.company = t('errCompanyRequired');
    if (form.description.trim().length < 10) e.description = t('errDescriptionShort');
    if (form.description.trim().length > 4000) e.description = t('errDescriptionTooLong');
    if (form.stacks.length === 0) e.stacks = t('errStackRequired');
    if (!(form.location ?? '').trim()) e.location = t('errLocationRequired');
    return e;
  };

  const onPhoneChange = (raw: string) => {
    const formatted = formatUzPhoneLocal(raw);
    setPhoneLocal(formatted);
    set('contactPhone', formatted ? `+998 ${formatted}` : '');
  };

  const onTelegramChange = (raw: string) => {
    const username = raw.replace(/^@+/, '');
    setTelegramLocal(username);
    set('contactTelegram', username ? `@${username}` : '');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const fieldErrors = validate();
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const salaryText = salaryAmount ? formatSalaryAmount(salaryAmount, salaryCurrency) : undefined;
      // Employers send company + level; seekers omit them (backend uses their badge).
      await api.createJob({
        title: form.title,
        description: form.description,
        stacks: form.stacks,
        salary: salaryText,
        salaryCurrency: salaryText ? salaryCurrency : undefined,
        location: form.location || undefined,
        contactPhone: form.contactPhone || undefined,
        contactTelegram: form.contactTelegram || undefined,
        ...(isEmployer ? { company: form.company, level: form.level } : {}),
      });
      // An employer's feed shows workers, so land on their own vacancies instead.
      router.push(isEmployer ? ('/jobs?mine=1' as '/jobs') : '/jobs');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring';

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>{isEmployer ? t('titleVacancy') : t('titleResume')}</CardTitle>
          <Alert className="mt-2" variant={stackUnverified ? 'warning' : 'default'}>
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle className="capitalize">
              {isEmployer ? t('employerNote') : tl(stackTier)}
            </AlertTitle>
            <AlertDescription>
              {isEmployer ? t('employerHint') : stackUnverified ? t('stackUnverifiedHint') : t('seekerNote')}
            </AlertDescription>
          </Alert>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} noValidate className="space-y-4">
            <Field label={isEmployer ? t('jobTitle') : t('resumeTitle')} error={errors.title}>
              <input
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder={isEmployer ? t('jobTitlePlaceholder') : t('resumeTitlePlaceholder')}
                maxLength={120}
                aria-invalid={!!errors.title}
                className={cn(inputCls, errors.title && 'border-destructive')}
              />
              <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
                {form.title.length.toLocaleString()}/120
              </p>
            </Field>

            {isEmployer && (
              <Field label={t('company')} error={errors.company}>
                <input
                  value={form.company}
                  onChange={(e) => set('company', e.target.value)}
                  placeholder={t('companyPlaceholder')}
                  maxLength={120}
                  aria-invalid={!!errors.company}
                  className={cn(inputCls, errors.company && 'border-destructive')}
                />
                <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
                  {(form.company?.length ?? 0).toLocaleString()}/120
                </p>
              </Field>
            )}

            <Field label={t('description')} error={errors.description}>
              <textarea
                rows={4}
                maxLength={4000}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder={t('descriptionPlaceholder')}
                aria-invalid={!!errors.description}
                className={cn(inputCls, 'min-h-32 max-h-96', errors.description && 'border-destructive')}
              />
              <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
                {form.description.length.toLocaleString()}/4 000
              </p>
            </Field>

            <div className={cn('grid gap-4', isEmployer ? 'grid-cols-2' : 'grid-cols-1')}>
              {isEmployer && (
                <Field label={t('level')}>
                  <Pills
                    value={form.level ?? 'junior'}
                    options={LEVELS}
                    onChange={(v) => set('level', v)}
                    render={(v) => tl(v)}
                  />
                </Field>
              )}
              <Field label={t('stack')} error={errors.stacks}>
                <MultiPills
                  values={form.stacks}
                  options={STACKS}
                  onChange={(stacks) => set('stacks', stacks)}
                  render={(v) => ts(v)}
                />
                <p className="mt-1 text-xs text-muted-foreground">{t('stackSelectHint')}</p>
              </Field>
            </div>

            <Field label={t('location')} error={errors.location}>
              <RegionSelect
                value={form.location ?? ''}
                onChange={(v) => set('location', v)}
                required
              />
            </Field>

            <Field label={t('salary')} error={errors.salary}>
              <div className="flex">
                <div className="flex items-center rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
                  <CurrencySelect value={salaryCurrency} onChange={setSalaryCurrency} />
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={salaryAmount}
                  onChange={(e) => setSalaryAmount(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="500 000"
                  maxLength={12}
                  aria-invalid={!!errors.salary}
                  className={cn(inputCls, 'rounded-l-none tabular-nums', errors.salary && 'border-destructive')}
                />
              </div>
              {salaryAmount && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatSalaryAmount(salaryAmount, salaryCurrency)}
                </p>
              )}
              <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
                {salaryAmount.length.toLocaleString()}/12
              </p>
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t('telegram')}>
                <div className="flex">
                  <div className="flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground">
                    @
                  </div>
                  <input
                    value={telegramLocal}
                    onChange={(e) => onTelegramChange(e.target.value)}
                    placeholder="username"
                    maxLength={32}
                    className={cn(inputCls, 'rounded-l-none')}
                  />
                </div>
              </Field>
              <Field label={t('phone')}>
                <div className="flex">
                  <div className="flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground">
                    +998
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phoneLocal}
                    onChange={(e) => onPhoneChange(e.target.value)}
                    placeholder="90-123-45-67"
                    maxLength={12}
                    className={cn(inputCls, 'rounded-l-none')}
                  />
                </div>
              </Field>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading || stackUnverified}>
              {loading ? t('posting') : t('publish')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

function Pills<T extends string>({
  value,
  options,
  onChange,
  render,
}: {
  value: T;
  options: T[];
  onChange: (v: T) => void;
  render: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={cn(
            'rounded-full border px-2.5 py-1 text-xs capitalize transition-colors',
            value === o ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
          )}
        >
          {render(o)}
        </button>
      ))}
    </div>
  );
}

/** Multi-select variant of `Pills` — chips toggle in/out of `values`. */
function MultiPills<T extends string>({
  values,
  options,
  onChange,
  render,
}: {
  values: T[];
  options: T[];
  onChange: (next: T[]) => void;
  render: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = values.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onChange(active ? values.filter((v) => v !== o) : [...values, o])}
            className={cn(
              'rounded-full border px-2.5 py-1 text-xs capitalize transition-colors',
              active ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {render(o)}
          </button>
        );
      })}
    </div>
  );
}

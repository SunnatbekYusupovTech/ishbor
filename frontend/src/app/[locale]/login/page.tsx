'use client';

import { useEffect, Suspense, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Field, PasswordField, inputCls, EMAIL_RE } from '@/components/form-field';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { AuthShell } from '@/components/auth/AuthShell';
import { EmailCodeStep } from '@/components/auth/EmailCodeStep';
import { cn, safeInternalPath } from '@/lib/utils';

type FieldErrors = Partial<Record<'email' | 'password', string>>;

const MIN_PASSWORD = 8;

/**
 * `/login` — sign in only. Registration has its own page, `/register`; the
 * two link to each other and carry `?next=` along. (Until 2026-12-10 this
 * one page did both, with a register/login tab defaulting to register.)
 */
function LoginForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const next = safeInternalPath(rawNext);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Set when the account exists but its email was never confirmed
  // (`EMAIL_NOT_VERIFIED`) — switches the page into the code-entry step.
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  useEffect(() => {
    // Old links asked for the register tab of this page: send them on.
    if (searchParams.get('mode') === 'register') {
      router.replace((rawNext ? `/register?next=${encodeURIComponent(rawNext)}` : '/register') as '/register');
      return;
    }
    // `GoogleSignInButton` is a plain link into the backend's OAuth redirect
    // flow (full-page navigation, not a JS call) — on failure the backend
    // bounces the browser back here with `?googleError=<reason>` instead of
    // throwing a catchable error, so it's picked up here.
    if (searchParams.get('googleError')) {
      setError(t('googleError'));
      const params = new URLSearchParams(searchParams);
      params.delete('googleError');
      router.replace(`/login${params.toString() ? `?${params}` : ''}` as '/login');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearFieldError = (field: keyof FieldErrors) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (!email.trim()) found.email = t('errEmailRequired');
    else if (!EMAIL_RE.test(email.trim())) found.email = t('errEmailInvalid');
    if (!password) found.password = t('errPasswordRequired');
    else if (password.length < MIN_PASSWORD) found.password = t('errPasswordShort');
    return found;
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
      await api.login({ email, password });
      // `next` is a locale-agnostic internal path (e.g. /jobs/new).
      router.push(next as '/');
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.details &&
        typeof err.details === 'object' &&
        'code' in err.details &&
        err.details.code === 'EMAIL_NOT_VERIFIED'
      ) {
        setPendingEmail(email.trim());
        return;
      }
      setError(err instanceof ApiError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  };

  if (pendingEmail) {
    return <EmailCodeStep email={pendingEmail} next={next} onBack={() => setPendingEmail(null)} />;
  }

  const registerHref = rawNext ? `/register?next=${encodeURIComponent(rawNext)}` : '/register';

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-[34px]">{t('loginHeading')}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{t('loginSubheading')}</p>

      <div className="mt-8">
        <GoogleSignInButton className="h-11 rounded-lg text-[15px]" />
        {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs uppercase text-muted-foreground">{t('orDivider')}</span>
            <div className="h-px flex-1 bg-border" />
          </div>
        )}
      </div>

      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label={t('email')} error={errors.email}>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError('email');
            }}
            maxLength={254}
            aria-invalid={!!errors.email}
            className={cn(inputCls, 'h-11 rounded-lg', errors.email ? 'border-destructive' : 'border-input')}
          />
        </Field>

        <Field label={t('password')} error={errors.password}>
          <PasswordField
            value={password}
            onChange={(v) => {
              setPassword(v);
              clearFieldError('password');
            }}
            visible={showPassword}
            onToggle={() => setShowPassword((v) => !v)}
            invalid={!!errors.password}
            showLabel={t('showPassword')}
            hideLabel={t('hidePassword')}
            autoComplete="current-password"
            maxLength={128}
            inputClassName="h-11 rounded-lg"
          />
          <div className="mt-1.5 text-right">
            <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
              {t('forgotPasswordLink')}
            </Link>
          </div>
        </Field>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="h-11 w-full rounded-lg text-[15px]" disabled={loading}>
          {loading ? t('pleaseWait') : t('logIn')}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t('noAccount')}{' '}
        <Link href={registerHref as '/register'} className="font-semibold text-primary hover:underline">
          {t('registerLink')}
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthShell variant="login">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}

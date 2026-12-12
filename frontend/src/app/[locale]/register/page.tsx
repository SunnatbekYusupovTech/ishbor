'use client';

import { Suspense, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Field, PasswordField, inputCls, isPasswordStrongEnough, EMAIL_RE } from '@/components/form-field';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { RolePicker } from '@/components/RolePicker';
import { AuthShell } from '@/components/auth/AuthShell';
import { EmailCodeStep } from '@/components/auth/EmailCodeStep';
import { cn, safeInternalPath } from '@/lib/utils';

type FieldErrors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>;

const MIN_PASSWORD = 8;
const NAME_MAX = 16;

/**
 * `/register` — create an account (role, name, email, password). Split out
 * of `/login` on 2026-12-10; the form logic is the one that page had for its
 * register tab. When the backend asks for email confirmation
 * (`requiresVerification`), the page switches to `EmailCodeStep`.
 */
function RegisterForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const next = safeInternalPath(rawNext);

  const [role, setRole] = useState<'seeker' | 'employer'>('seeker');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const clearFieldError = (field: keyof FieldErrors) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (!name.trim()) found.name = t('errNameRequired');
    if (!email.trim()) found.email = t('errEmailRequired');
    else if (!EMAIL_RE.test(email.trim())) found.email = t('errEmailInvalid');
    if (!password) found.password = t('errPasswordRequired');
    else if (password.length < MIN_PASSWORD) found.password = t('errPasswordShort');
    else if (!isPasswordStrongEnough(password)) found.password = t('passwordPolicyError');
    if (!confirm) found.confirm = t('errConfirmRequired');
    else if (confirm !== password) found.confirm = t('errPasswordMismatch');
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
      const data = await api.register({ name, email, password, role });
      if ('requiresVerification' in data) {
        setPendingEmail(data.email);
        return;
      }
      // `next` is a locale-agnostic internal path (e.g. /jobs/new).
      router.push(next as '/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  };

  if (pendingEmail) {
    return <EmailCodeStep email={pendingEmail} next={next} onBack={() => setPendingEmail(null)} />;
  }

  const loginHref = rawNext ? `/login?next=${encodeURIComponent(rawNext)}` : '/login';

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-[34px]">{t('registerHeading')}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{t('registerSubheading')}</p>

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
        <div>
          <p className="mb-2 text-sm font-medium">{t('role')}</p>
          <RolePicker value={role} onChange={setRole} disabled={loading} />
        </div>

        <Field label={t('name')} error={errors.name}>
          <input
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError('name');
            }}
            maxLength={NAME_MAX}
            aria-invalid={!!errors.name}
            className={cn(inputCls, 'h-11 rounded-lg', errors.name ? 'border-destructive' : 'border-input')}
          />
          <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
            {name.length.toLocaleString()}/{NAME_MAX}
          </p>
        </Field>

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
            autoComplete="new-password"
            maxLength={128}
            inputClassName="h-11 rounded-lg"
          />
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t('passwordPolicyHint')}</p>
        </Field>

        <Field label={t('confirmPassword')} error={errors.confirm}>
          <PasswordField
            value={confirm}
            onChange={(v) => {
              setConfirm(v);
              clearFieldError('confirm');
            }}
            visible={showConfirm}
            onToggle={() => setShowConfirm((v) => !v)}
            invalid={!!errors.confirm}
            showLabel={t('showPassword')}
            hideLabel={t('hidePassword')}
            autoComplete="new-password"
            maxLength={128}
            inputClassName="h-11 rounded-lg"
          />
        </Field>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="h-11 w-full rounded-lg text-[15px]" disabled={loading}>
          {loading ? t('pleaseWait') : t('createAccount')}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t('haveAccount')}{' '}
        <Link href={loginHref as '/login'} className="font-semibold text-primary hover:underline">
          {t('loginLink')}
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell variant="register">
      <Suspense fallback={null}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}

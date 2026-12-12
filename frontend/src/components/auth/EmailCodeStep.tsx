'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Field, inputCls } from '@/components/form-field';
import { cn } from '@/lib/utils';

/** Mirrors the backend's own 60s resend-cooldown (`authController.issueVerificationCode`). */
const RESEND_COOLDOWN_SECONDS = 60;

/**
 * The 6-digit email-code step. Shown by `/register` after `api.register`
 * returns `requiresVerification`, and by `/login` when the account exists
 * but its email was never confirmed (`EMAIL_NOT_VERIFIED`). On success the
 * user is signed in and sent to `next` (already sanitised by the page).
 */
export function EmailCodeStep({
  email,
  next,
  onBack,
}: {
  email: string;
  next: string;
  onBack: () => void;
}) {
  const t = useTranslations('auth');
  const router = useRouter();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // The code was just sent when this step opens, so start on cooldown.
  const [resendIn, setResendIn] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setInterval(() => setResendIn((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendIn]);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setCodeError(t(code.trim() ? 'errCodeFormat' : 'errCodeRequired'));
      return;
    }
    setCodeError(null);
    setLoading(true);
    try {
      await api.verifyEmail({ email, code: code.trim() });
      // `next` is a locale-agnostic internal path (e.g. /jobs/new).
      router.push(next as '/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (resendIn > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      await api.resendVerification(email);
      setResendIn(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">{t('verifyEmailTitle')}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{t('verifyEmailSubtitle', { email })}</p>

      <form onSubmit={verify} noValidate className="mt-8 space-y-4">
        <Field label={t('code')} error={codeError ?? undefined}>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
              setCodeError(null);
            }}
            aria-invalid={!!codeError}
            autoFocus
            className={cn(
              inputCls,
              'h-12 rounded-lg text-center font-mono text-lg tracking-[0.5em]',
              codeError ? 'border-destructive' : 'border-input',
            )}
          />
          <p className="mt-1 text-xs text-muted-foreground">{t('codeHint')}</p>
        </Field>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="h-11 w-full rounded-lg text-[15px]" disabled={loading}>
          {loading ? t('pleaseWait') : t('verifyEmailButton')}
        </Button>

        <button
          type="button"
          onClick={resend}
          disabled={resendIn > 0 || loading}
          className="w-full text-center text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        >
          {resendIn > 0 ? t('resendCodeIn', { seconds: resendIn }) : t('resendCode')}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="w-full text-center text-sm text-muted-foreground hover:underline"
        >
          {t('useAnotherEmail')}
        </button>
      </form>
    </div>
  );
}

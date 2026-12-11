import { cookies } from 'next/headers';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { AUTHED_MARKER } from '@/lib/api';
import { LandingPage } from '@/components/landing/LandingPage';

/**
 * `/` — the public landing page for guests: what Ishzone is, what a visitor
 * can do here, and the main features. The jobs feed that used to live here
 * is now `/jobs` (`jobs/page.tsx`).
 *
 * Signed-in users skip the landing and go straight to the feed. The check
 * reads the same non-httpOnly `ishzone_authed` UI marker that `tokenStore`
 * uses on the client — a hint, not a security boundary: a stale marker only
 * means one extra redirect to `/jobs`, which works for guests too.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  if (cookieStore.get(AUTHED_MARKER)?.value === '1') {
    redirect({ href: '/jobs', locale });
  }

  return <LandingPage />;
}

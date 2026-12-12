import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { LanguageSelector } from '@/components/language-selector';
import { ThemeToggle } from '@/components/theme-toggle';
import { BrandLogo } from '@/components/landing/parts';

type Variant = 'login' | 'register';

/**
 * Standalone layout for `/login` and `/register` (no dashboard shell —
 * `SiteChrome` renders these routes bare, like the landing): the form on the
 * left, a photo panel on the right from `lg:` up. Same tokens, fonts and
 * photos as the landing page (`public/landing/`).
 */
export function AuthShell({ variant, children }: { variant: Variant; children: React.ReactNode }) {
  const t = useTranslations('landing');

  return (
    <div className="grid min-h-[100svh] bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col px-5 sm:px-10 xl:px-16">
        <header className="flex h-20 shrink-0 items-center justify-between gap-4">
          <Link href="/" aria-label="Ishzone">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-1">
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>

        <footer className="flex h-14 shrink-0 items-center font-mono text-xs text-muted-foreground">
          {t('footer.rights', { year: new Date().getFullYear() })}
        </footer>
      </div>

      <AuthAside variant={variant} />
    </div>
  );
}

function AuthAside({ variant }: { variant: Variant }) {
  const t = useTranslations('auth');
  const isLogin = variant === 'login';

  return (
    <aside className="dark relative isolate hidden overflow-hidden rounded-3xl bg-background text-foreground lg:sticky lg:top-3 lg:m-3 lg:flex lg:h-[calc(100svh-1.5rem)] lg:flex-col lg:justify-end">
      {/* `next/image` with `fill` wants a relative/absolute/fixed parent; the
          aside is sticky, so the photo sits in its own absolute layer. No
          `priority`: the panel is hidden on phones, a preload would be wasted there. */}
      <div aria-hidden className="absolute inset-0 -z-20">
        <Image
          src={isLogin ? '/landing/hero.jpg' : '/landing/city.jpg'}
          alt=""
          fill
          sizes="50vw"
          className={isLogin ? 'object-cover object-[65%_55%]' : 'object-cover object-[50%_62%]'}
        />
      </div>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/60 to-background/10"
      />

      <div className="p-10 xl:p-14">
        <h2 className="max-w-lg text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.035em] xl:text-5xl">
          {t(isLogin ? 'loginAsideTitle' : 'registerAsideTitle')}
        </h2>
        {isLogin ? (
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-foreground/75">{t('loginAsideBody')}</p>
        ) : (
          <ul className="mt-6 grid max-w-md gap-3">
            {(['registerPerk1', 'registerPerk2', 'registerPerk3'] as const).map((key) => (
              <li key={key} className="flex items-start gap-3 text-[15.5px] leading-snug text-foreground/85">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

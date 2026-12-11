import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowRight, BadgeCheck } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/rating';
import { LanguageSelector } from '@/components/language-selector';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import { BrandLogo, Eyebrow, SAMPLE_CANDIDATE, pillCls, underlineLinkCls } from './parts';

/** Full-bleed photo hero with the landing's own top nav (no dashboard chrome on `/`). */
export function LandingHero() {
  const t = useTranslations('landing');

  // One screen tall, with the copy centred under the nav: the headline, lead
  // and both CTAs must be visible on first load without scrolling, even on
  // short laptop screens (~650px of viewport). The headline scales with the
  // viewport height (`vh` clamp) for the same reason.
  return (
    <section className="dark relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-background text-foreground">
      <Image
        src="/landing/hero.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-[72%_60%] md:object-[50%_36%]"
        data-intro="zoom-out"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-background/95 via-background/80 to-background/30 md:via-background/70 md:to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-background/90 via-transparent to-background/60"
      />

      <LandingNav />

      <div className="container flex flex-1 items-center justify-between gap-10 pb-10 pt-4 md:pb-14">
        <div className="max-w-5xl">
          <Eyebrow className="text-foreground/70" data-intro="fade-up" data-aos-delay="100">
            {t('hero.eyebrow')}
          </Eyebrow>
          {/* Each line is its own inline-block so it can rise in separately. */}
          <h1 className="mt-5 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[clamp(44px,7.5vh,60px)] lg:text-[clamp(48px,9.5vh,80px)]">
            <span className="inline-block" data-intro="blur-up" data-aos-delay="200">
              {t('hero.title1')}
            </span>
            <br />
            <span className="inline-block text-foreground/55" data-intro="blur-up" data-aos-delay="350">
              {t('hero.title2')}
            </span>
          </h1>
          <p
            className="mt-5 max-w-xl text-base leading-relaxed text-foreground/80 sm:text-lg"
            data-intro="fade-up"
            data-aos-delay="500"
          >
            {t('hero.lead')}
          </p>

          <div
            className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 sm:mt-[76px] lg:mt-[92px]"
            data-intro="fade-up"
            data-aos-delay="650"
          >
            <Button asChild className={pillCls}>
              <Link href="/test">
                {t('hero.ctaTest')}
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Link href="/jobs" className={underlineLinkCls}>
              {t('hero.ctaJobs')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-5 text-sm text-foreground/60" data-intro="fade-up" data-aos-delay="750">
            {t('hero.employerHint')}{' '}
            <Link
              href="/jobs/new"
              className="font-semibold text-foreground underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground"
            >
              {t('hero.employerLink')}
            </Link>{' '}
            {t('hero.employerTail')}
          </p>
        </div>

        <VerifiedCard />
      </div>
    </section>
  );
}

/*
 * Nav auth buttons: the pill's fill is a `::before` layer that wipes
 * sideways. "Login" fills in from the left on hover and leaves to the right
 * on mouse-out; "Register" starts filled and on hover its fill slides out to
 * the right, coming back in from the left. Flipping `origin` with the hover
 * state is what makes the fill travel across instead of shrinking back. The
 * two swap looks, so the pair reads as one gesture. Keyboard focus gets the
 * same treatment as hover.
 */
const navWipeCls =
  'relative isolate h-10 overflow-hidden rounded-full border bg-transparent px-5 shadow-none hover:bg-transparent ' +
  'transition-[color,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ' +
  'before:absolute before:inset-0 before:-z-10 before:bg-foreground ' +
  'before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.16,1,0.3,1)] ' +
  'motion-reduce:before:transition-none';
const navLoginCls =
  'border-foreground/30 text-foreground before:origin-right before:scale-x-0 ' +
  'hover:border-foreground hover:text-background hover:before:origin-left hover:before:scale-x-100 ' +
  'focus-visible:border-foreground focus-visible:text-background focus-visible:before:origin-left focus-visible:before:scale-x-100';
const navRegisterCls =
  'border-foreground text-background before:origin-left before:scale-x-100 ' +
  'hover:border-foreground/30 hover:text-foreground hover:before:origin-right hover:before:scale-x-0 ' +
  'focus-visible:border-foreground/30 focus-visible:text-foreground focus-visible:before:origin-right focus-visible:before:scale-x-0';

function LandingNav() {
  const t = useTranslations('landing.nav');

  return (
    <header className="container flex h-20 shrink-0 items-center gap-6" data-intro="fade-down">
      <Link href="/" aria-label="Ishzone">
        <BrandLogo />
      </Link>

      <nav className="ml-8 hidden items-center gap-8 text-[15px] font-medium text-foreground/80 lg:flex">
        <Link href="/jobs" className="transition-colors hover:text-foreground">
          {t('jobs')}
        </Link>
        <Link href="/test" className="transition-colors hover:text-foreground">
          {t('test')}
        </Link>
        <Link href="/leaderboard" className="transition-colors hover:text-foreground">
          {t('leaderboard')}
        </Link>
        <a href="#employers" className="transition-colors hover:text-foreground">
          {t('employers')}
        </a>
      </nav>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <LanguageSelector />
        <span className="hidden sm:inline-flex">
          <ThemeToggle />
        </span>
        <Button asChild variant="ghost" className={cn(navWipeCls, navLoginCls, 'hidden sm:inline-flex')}>
          <Link href="/login">{t('login')}</Link>
        </Button>
        <Button asChild className={cn(navWipeCls, navRegisterCls)}>
          <Link href="/register">{t('register')}</Link>
        </Button>
      </div>
    </header>
  );
}

/** Example of the verified level a candidate shows — illustrative, not live data. */
function VerifiedCard() {
  const t = useTranslations('landing.hero');
  const tl = useTranslations('levels');

  return (
    <div
      aria-hidden
      className="hidden w-[300px] shrink-0 self-end rounded-2xl border border-foreground/20 bg-foreground/10 p-[18px] backdrop-blur-xl lg:block"
      data-intro="fade-left"
      data-aos-delay="850"
    >
      <div className="flex items-center gap-3">
        <Avatar name={SAMPLE_CANDIDATE.name} size="sm" className="ring-0" />
        <div>
          <p className="text-[15px] font-semibold">{SAMPLE_CANDIDATE.name}</p>
          <p className="text-[13px] text-foreground/65">{t('cardRole')}</p>
        </div>
      </div>
      <div className="mt-3.5 flex items-center justify-between rounded-xl bg-foreground/10 px-3 py-2.5">
        <span className="text-[15px] font-semibold">{tl('strong-middle')}</span>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-primary">
          <BadgeCheck className="h-4 w-4" />
          {t('cardVerified')}
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/20">
        <div className="h-full w-2/3 rounded-full bg-primary" data-intro="grow-x" data-aos-delay="1200" />
      </div>
      <div className="mt-2 flex justify-between font-mono text-[11.5px] text-foreground/60">
        <span>Frontend</span>
        <span>{t('cardSteps')}</span>
      </div>
    </div>
  );
}

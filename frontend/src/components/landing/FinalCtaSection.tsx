import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { BrandLogo, Eyebrow, pillCls } from './parts';

/** Closing call to action over the city photo, with the landing's footer. Always dark. */
export function FinalCtaSection() {
  const t = useTranslations('landing');

  return (
    <section className="dark relative isolate flex min-h-[820px] flex-col overflow-hidden bg-background text-foreground md:min-h-[900px]">
      <Image
        src="/landing/city.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-20 object-cover object-[50%_62%]"
        data-aos="zoom-out"
        data-aos-duration="2000"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-background/30 via-background/85 via-55% to-background"
      />

      <div className="container mt-auto pb-24 pt-40 text-center">
        <Eyebrow className="justify-center text-foreground/70" data-aos="fade-up">
          {t('final.eyebrow')}
        </Eyebrow>
        <h2
          className="mx-auto mt-6 max-w-4xl text-balance text-4xl font-semibold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[76px]"
          data-aos="fade-up"
          data-aos-delay="100"
          data-aos-duration="1200"
        >
          {t('final.title')}
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-foreground/75" data-aos="fade-up" data-aos-delay="250">
          {t('final.body')}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3.5" data-aos="fade-up" data-aos-delay="400">
          <Button asChild className={pillCls}>
            <Link href="/test">
              {t('hero.ctaTest')}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className="h-12 rounded-full border border-foreground/35 px-7 text-base font-semibold"
          >
            <Link href="/register">{t('nav.register')}</Link>
          </Button>
        </div>
      </div>

      <footer className="border-t border-foreground/10" data-aos="fade" data-aos-duration="1200">
        <div className="container flex flex-col gap-6 py-10 md:h-[120px] md:flex-row md:items-center md:gap-12 md:py-0">
          <Link href="/" aria-label="Ishzone">
            <BrandLogo />
          </Link>
          <nav className="flex flex-wrap gap-x-7 gap-y-2 text-[14.5px] text-foreground/70">
            <Link href="/jobs" className="hover:text-foreground">
              {t('nav.jobs')}
            </Link>
            <Link href="/test" className="hover:text-foreground">
              {t('nav.test')}
            </Link>
            <Link href="/leaderboard" className="hover:text-foreground">
              {t('nav.leaderboard')}
            </Link>
            <Link href="/jobs/new" className="hover:text-foreground">
              {t('employers.cta')}
            </Link>
            <Link href="/login" className="hover:text-foreground">
              {t('nav.login')}
            </Link>
          </nav>
          <p className="font-mono text-[13px] text-foreground/55 md:ml-auto">
            {t('footer.rights', { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>
    </section>
  );
}

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Code, Copy, Maximize, Monitor } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Eyebrow, SectionTitle } from './parts';

const SIGNALS = [
  { key: 'tab', Icon: Monitor },
  { key: 'copy', Icon: Copy },
  { key: 'devtools', Icon: Code },
  { key: 'fullscreen', Icon: Maximize },
] as const;

/** Verified tiers per track, highest first, with how many technologies each needs. */
const LADDER = [
  { tier: 'strong-senior', count: 6 },
  { tier: 'senior', count: 5 },
  { tier: 'strong-middle', count: 4 },
  { tier: 'middle', count: 3 },
  { tier: 'strong-junior', count: 2 },
  { tier: 'junior', count: 1 },
] as const;

/** "Fair test": what the proctoring watches, and the six verified tiers. Always dark. */
export function FairTestSection() {
  const t = useTranslations('landing.fair');
  const tl = useTranslations('levels');

  return (
    <section className="dark grid bg-background text-foreground lg:grid-cols-[44%_56%]">
      <div className="relative min-h-[460px] overflow-hidden lg:min-h-[880px]">
        <Image
          src="/landing/focus.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 44vw, 100vw"
          className="object-cover object-[35%_50%]"
          data-aos="zoom-out"
          data-aos-duration="2000"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-background"
        />
        <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-t from-background/90 to-transparent to-60% lg:block" />

        <div className="absolute inset-x-6 bottom-8 sm:inset-x-10 lg:inset-x-16 lg:bottom-16">
          <ul className="grid max-w-md grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SIGNALS.map(({ key, Icon }, i) => (
              <li
                key={key}
                className="flex h-[46px] items-center gap-2.5 rounded-xl border border-foreground/10 bg-foreground/[0.08] px-3.5 text-sm backdrop-blur"
                data-aos="fade-up"
                data-aos-delay={String(150 + i * 100)}
              >
                <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                {t(`signals.${key}`)}
              </li>
            ))}
          </ul>
          <p
            className="mt-4 max-w-sm text-[15px] leading-relaxed text-foreground/75"
            data-aos="fade-up"
            data-aos-delay="550"
          >
            {t('caption')}
          </p>
        </div>
      </div>

      <div className="px-4 py-20 sm:px-10 lg:py-28 lg:pl-16 lg:pr-24">
        <Eyebrow index="03" className="text-foreground/70" data-aos="fade-up">
          {t('label')}
        </Eyebrow>
        <SectionTitle
          lead={t('title')}
          muted={t('titleMuted')}
          className="mt-5"
          data-aos="fade-up"
          data-aos-delay="100"
        />
        <p
          className="mt-6 max-w-lg text-[17px] leading-relaxed text-foreground/70"
          data-aos="fade-up"
          data-aos-delay="200"
        >
          {t('body')}
        </p>

        <div className="mt-14 grid items-end gap-8 sm:grid-cols-[auto_1fr] sm:gap-11">
          <div className="hidden sm:block" data-aos="zoom-in" data-aos-duration="1200">
            <p aria-hidden className="font-mono text-[200px] font-semibold leading-[0.74] tracking-[-0.08em] lg:text-[260px]">
              6
            </p>
            <p className="mt-6 whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.09em] text-foreground/55">
              {t('levelsCount')}
            </p>
          </div>

          <ol className="grid gap-2">
            {LADDER.map(({ tier, count }, i) => {
              const current = tier === 'strong-middle';
              return (
                <li
                  key={tier}
                  className="grid grid-cols-[22px_1fr] items-center gap-3.5"
                  data-aos="fade-left"
                  data-aos-delay={String(100 + i * 50)}
                >
                  <span className="text-right font-mono text-[13px] text-foreground/50">{count}</span>
                  <span
                    className={cn(
                      'flex h-10 items-center justify-between rounded-lg border border-foreground/10 bg-foreground/[0.06] px-3.5 text-[14.5px] font-medium',
                      current && 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/40',
                    )}
                  >
                    {tl(tier)}
                    <em
                      className={cn(
                        'font-mono text-xs not-italic',
                        current ? 'text-primary-foreground/80' : 'text-foreground/45',
                      )}
                    >
                      {t('techCount', { count })}
                    </em>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <p
          className="mt-10 border-t border-foreground/10 pt-5 text-sm text-foreground/55"
          data-aos="fade"
          data-aos-delay="300"
        >
          {t('rule')}
        </p>
      </div>
    </section>
  );
}

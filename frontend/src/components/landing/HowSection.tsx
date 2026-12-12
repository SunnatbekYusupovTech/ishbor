import { useTranslations } from 'next-intl';
import { ArrowRight, BadgeCheck, Check, LockOpen, ShieldCheck, Timer } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { Eyebrow, SectionTitle, underlineLinkCls } from './parts';

const STEPS = ['step1', 'step2', 'step3'] as const;

/** "How it works": three steps next to an illustrative stack of test screens. */
export function HowSection() {
  const t = useTranslations('landing.how');

  return (
    <section className="bg-card py-24 md:py-32">
      <div className="container grid items-center gap-14 lg:grid-cols-[1.85fr_1fr] lg:gap-20">
        <TestStage />

        <div className="order-first lg:order-none">
          <Eyebrow index="02" data-aos="fade-up">
            {t('label')}
          </Eyebrow>
          <SectionTitle
            lead={t('title')}
            muted={t('titleMuted')}
            className="mt-5"
            data-aos="fade-up"
            data-aos-delay="100"
          />

          <ol className="relative mt-10">
            <span
              aria-hidden
              className="absolute bottom-8 left-[17px] top-3.5 w-px bg-border"
              data-aos="grow-y"
              data-aos-delay="200"
              data-aos-duration="1600"
            />
            {STEPS.map((step, i) => (
              <li
                key={step}
                className="relative grid grid-cols-[36px_1fr] gap-5 pb-7"
                data-aos="fade-up"
                data-aos-delay={String(150 + i * 100)}
              >
                <span
                  className={cn(
                    'z-10 grid h-9 w-9 place-items-center rounded-full border font-mono text-xs font-semibold',
                    i === 0 ? 'border-foreground bg-foreground text-background' : 'bg-card',
                  )}
                >
                  0{i + 1}
                </span>
                <div>
                  <h3 className="mb-1.5 mt-1 text-[19px] font-semibold tracking-[-0.015em]">{t(`${step}Title`)}</h3>
                  <p className="text-[15.5px] leading-relaxed text-muted-foreground">{t(`${step}Body`)}</p>
                </div>
              </li>
            ))}
          </ol>

          <div data-aos="fade-up" data-aos-delay="450">
            <Link href="/test" className={underlineLinkCls}>
              {t('cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Illustration only (aria-hidden): a track picker, one test question and a
 * result card. On large screens they overlap like a stack; below that they
 * simply stack vertically. No correct/incorrect marking is shown on purpose —
 * the real test never reveals answers while it runs.
 */
function TestStage() {
  const t = useTranslations('landing.how.mock');
  const tl = useTranslations('levels');

  return (
    <div
      aria-hidden
      data-aos="zoom-in"
      data-aos-duration="1200"
      className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border bg-accent/60 p-4 sm:p-6 lg:block lg:h-[640px] lg:p-0"
      style={{
        backgroundImage:
          'linear-gradient(hsl(var(--primary) / 0.06) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary) / 0.06) 1px, transparent 1px)',
        backgroundSize: '100% 48px, 48px 100%',
      }}
    >
      {/* Track + technologies */}
      <div
        className="hidden rounded-2xl border bg-card p-5 shadow-sm sm:block lg:absolute lg:left-8 lg:top-11 lg:w-72 lg:-rotate-2"
        data-aos="fade-right"
        data-aos-delay="250"
      >
        <p className="mb-3 flex justify-between text-[13px] font-semibold text-muted-foreground">
          {t('direction')} <span className="font-mono font-medium">1/2</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {['Frontend', 'Backend', 'Fullstack', 'Mobile'].map((s, i) => (
            <span
              key={s}
              className={cn(
                'rounded-full border px-3 py-1 text-[13px] font-medium',
                i === 0 && 'border-primary bg-primary text-primary-foreground',
              )}
            >
              {s}
            </span>
          ))}
        </div>
        <div className="mt-4 grid gap-2">
          {['React', 'TypeScript', 'Next.js', 'Vue'].map((tech, i) => (
            <div
              key={tech}
              className={cn(
                'flex h-10 items-center justify-between rounded-lg border px-3 text-sm font-medium',
                i < 3 && 'border-primary/20 bg-accent',
              )}
            >
              {tech}
              <span
                className={cn(
                  'grid h-[18px] w-[18px] place-items-center rounded-[5px] border-[1.5px]',
                  i < 3 ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40',
                )}
              >
                {i < 3 && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* One question */}
      <div
        className="z-10 rounded-2xl border bg-card p-5 shadow-xl sm:p-6 lg:absolute lg:right-8 lg:top-14 lg:w-[430px]"
        data-aos="fade-up"
        data-aos-delay="400"
      >
        <p className="mb-3 flex items-center justify-between text-[13px] font-semibold text-muted-foreground">
          <span>React · {t('question')}</span>
          <span className="flex items-center gap-1.5 font-mono text-[15px] text-foreground">
            <Timer className="h-4 w-4" />
            00:42
          </span>
        </p>
        <div className="mb-5 h-[5px] overflow-hidden rounded-full bg-muted">
          <div
            className="h-full w-[46%] bg-primary"
            data-aos="grow-x"
            data-aos-delay="900"
            data-aos-duration="1600"
          />
        </div>
        <p className="mb-4 text-xl font-semibold leading-snug tracking-[-0.015em]">
          {t.rich('questionText', {
            code: (chunks) => (
              <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[17px] font-medium">{chunks}</code>
            ),
          })}
        </p>
        {(['optA', 'optB', 'optC', 'optD'] as const).map((opt, i) => (
          <div
            key={opt}
            className={cn(
              'mt-2 flex items-center gap-3 rounded-xl border px-3.5 py-3 text-[15px] text-muted-foreground',
              i === 1 && 'border-primary bg-accent text-foreground',
            )}
          >
            <span
              className={cn(
                'grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg bg-muted font-mono text-xs font-semibold',
                i === 1 && 'bg-primary text-primary-foreground',
              )}
            >
              {'ABCD'[i]}
            </span>
            {t(opt)}
          </div>
        ))}
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-full bg-success/10 px-3 text-[13px] font-medium text-success">
            <ShieldCheck className="h-4 w-4" />
            {t('antiCheat')}
          </span>
          <span className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
            {t('next')}
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Result */}
      <div
        className="z-20 rounded-2xl border bg-card px-5 py-5 shadow-xl lg:absolute lg:bottom-10 lg:left-8 lg:w-[300px] lg:rotate-1"
        data-aos="fade-up"
        data-aos-delay="600"
      >
        <p className="text-[13px] font-medium text-muted-foreground">{t('result')}</p>
        <p className="mt-1.5 flex items-baseline gap-2.5">
          <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.04em]">3 / 3</span>
          <span className="text-sm text-muted-foreground">{t('passed')}</span>
        </p>
        <p className="mt-3.5 flex items-center gap-2 text-[15px] font-semibold">
          <BadgeCheck className="h-5 w-5 text-primary" />
          {t('verified', { level: tl('middle') })}
        </p>
        <p className="mt-3.5 flex items-center gap-2 border-t border-dashed pt-3.5 text-[13.5px] text-muted-foreground">
          <LockOpen className="h-4 w-4 text-success" />
          {t('unlocked')}
        </p>
      </div>
    </div>
  );
}

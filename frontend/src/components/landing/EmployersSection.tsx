import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowRight, BadgeCheck, Check, Star } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/rating';
import { Eyebrow, SAMPLE_CANDIDATE, SectionTitle, pillCls, underlineLinkCls } from './parts';

const POINTS = ['point1', 'point2', 'point3'] as const;

/** "For employers": post a job, see full applications, accept/decline + chat. */
export function EmployersSection() {
  const t = useTranslations('landing.employers');

  return (
    <section id="employers" className="scroll-mt-6 bg-card py-24 md:py-32">
      <div className="container grid items-center gap-14 lg:grid-cols-[1fr_1.55fr] lg:gap-20">
        <div>
          <Eyebrow index="05" data-aos="fade-up">
            {t('label')}
          </Eyebrow>
          <SectionTitle
            lead={t('title')}
            muted={t('titleMuted')}
            className="mt-5"
            data-aos="fade-up"
            data-aos-delay="100"
          />

          <ul className="mt-9 grid gap-4">
            {POINTS.map((p, i) => (
              <li
                key={p}
                className="grid grid-cols-[30px_1fr] gap-3.5 text-base leading-relaxed text-muted-foreground"
                data-aos="fade-up"
                data-aos-delay={String(200 + i * 100)}
              >
                <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-accent text-primary">
                  <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                </span>
                <span>
                  <b className="font-semibold text-foreground">{t(`${p}Strong`)}</b> {t(p)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-5" data-aos="fade-up" data-aos-delay="500">
            <Button asChild className={pillCls}>
              <Link href="/jobs/new">
                {t('cta')}
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Link href="/jobs" className={underlineLinkCls}>
              {t('ctaSecondary')}
            </Link>
          </div>
        </div>

        <ApplicantFrame />
      </div>
    </section>
  );
}

/** Photo + an example application card on top (illustration, sample data). */
function ApplicantFrame() {
  const t = useTranslations('landing.employers.mock');
  const tl = useTranslations('levels');

  return (
    <div aria-hidden className="relative h-[560px] sm:h-[600px] lg:h-[640px]">
      <div
        className="absolute right-0 top-0 h-[380px] w-full overflow-hidden rounded-3xl sm:h-[460px] lg:h-[560px] lg:w-[88%]"
        data-aos="fade-left"
        data-aos-duration="1200"
      >
        <Image
          src="/landing/employer.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-[60%_45%]"
          data-aos="zoom-out"
          data-aos-duration="2000"
        />
      </div>
      <span
        className="absolute right-5 top-5 inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold shadow-xl"
        data-aos="zoom-in"
        data-aos-delay="600"
      >
        {t('applications')}
        <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-xs font-semibold text-primary-foreground">12</span>
      </span>

      <div
        className="absolute bottom-0 left-0 w-[min(420px,100%)] rounded-2xl border bg-card p-5 shadow-2xl sm:p-6"
        data-aos="fade-up"
        data-aos-delay="300"
      >
        <p className="flex justify-between gap-3 text-[12.5px] font-medium text-muted-foreground">
          <span className="truncate">{t('applicationFor', { title: 'Frontend Developer (React)' })}</span>
          <span className="font-mono">10:12</span>
        </p>
        <div className="mt-3.5 flex items-center gap-3.5">
          <Avatar name={SAMPLE_CANDIDATE.name} size="lg" className="ring-0" />
          <div>
            <p className="text-lg font-bold tracking-[-0.01em]">{SAMPLE_CANDIDATE.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-primary">
              <BadgeCheck className="h-4 w-4" />
              Frontend · {tl('strong-middle')}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {['React', 'TypeScript', 'Next.js', 'Tailwind'].map((s) => (
            <span key={s} className="rounded-full bg-accent px-2.5 py-1 text-[12.5px] font-medium text-accent-foreground">
              {s}
            </span>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-muted px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">{t('message')}</p>
        <p className="mt-3.5 flex items-center gap-0.5 text-[13px] text-muted-foreground">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
          ))}
          <b className="ml-1.5 mr-1 text-foreground">4.9</b>· {t('reviews')}
        </p>
        <div className="mt-4 flex gap-2.5">
          <span className="grid h-11 flex-1 place-items-center rounded-xl bg-primary text-[14.5px] font-semibold text-primary-foreground">
            {t('accept')}
          </span>
          <span className="grid h-11 flex-1 place-items-center rounded-xl border text-[14.5px] font-semibold text-muted-foreground">
            {t('reject')}
          </span>
        </div>
      </div>
    </div>
  );
}

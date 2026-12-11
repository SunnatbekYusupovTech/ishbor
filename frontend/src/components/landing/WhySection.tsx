import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Eyebrow } from './parts';

const FACTS = ['directions', 'levels', 'languages', 'profile'] as const;

/** Hairline dividers for a 2-column (mobile) / 4-column (lg) facts strip. */
const FACT_CELL_CLS = [
  'pr-5',
  'border-l pl-5 lg:pl-7',
  'pr-5 max-lg:border-t lg:border-l lg:pl-7',
  'border-l pl-5 max-lg:border-t lg:pl-7',
];

/** "Why Ishzone": the résumé-trust problem, value per audience, and product facts. */
export function WhySection() {
  const t = useTranslations('landing.why');

  return (
    <section
      className="py-24 md:py-32"
      style={{
        backgroundImage: 'radial-gradient(hsl(var(--foreground) / 0.07) 1px, transparent 0)',
        backgroundSize: '28px 28px',
      }}
    >
      <div className="container">
        <Eyebrow index="01" data-aos="fade-up">
          {t('label')}
        </Eyebrow>
        <p
          className="mt-8 max-w-5xl text-balance text-3xl font-medium leading-[1.1] tracking-[-0.035em] md:text-[56px]"
          data-aos="fade-up"
          data-aos-delay="100"
          data-aos-duration="1200"
        >
          {t.rich('statement', { q: (chunks) => <span className="text-primary">{chunks}</span> })}{' '}
          <span className="text-muted-foreground">{t('statementRest')}</span>
        </p>

        <div className="mt-14 grid gap-8 md:ml-auto md:mt-16 md:max-w-4xl md:grid-cols-2 md:gap-0">
          <div className="md:pr-11" data-aos="fade-up">
            <p className="mb-3 flex items-center gap-2.5 text-[17px] font-semibold">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-success" />
              {t('seekerTitle')}
            </p>
            <p className="text-base leading-relaxed text-muted-foreground md:text-[17px]">{t('seekerBody')}</p>
          </div>
          <div className="md:border-l md:pl-11" data-aos="fade-up" data-aos-delay="150">
            <p className="mb-3 flex items-center gap-2.5 text-[17px] font-semibold">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-primary" />
              {t('employerTitle')}
            </p>
            <p className="text-base leading-relaxed text-muted-foreground md:text-[17px]">{t('employerBody')}</p>
          </div>
        </div>

        <dl className="mt-20 grid grid-cols-2 border-t border-foreground lg:mt-24 lg:grid-cols-4">
          {FACTS.map((key, i) => (
            <div key={key} className={cn('pt-6', FACT_CELL_CLS[i])} data-aos="fade-up" data-aos-delay={String(i * 100)}>
              <dt className="font-mono text-4xl font-medium tracking-[-0.04em] md:text-[44px] md:leading-none">
                {t(`facts.${key}.n`)}
              </dt>
              <dd className="mt-3.5 pb-6 text-[15px] leading-normal text-muted-foreground">
                <span className="mb-0.5 block font-semibold text-foreground">{t(`facts.${key}.title`)}</span>
                {t(`facts.${key}.body`)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

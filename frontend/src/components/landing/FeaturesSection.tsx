import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Check,
  CheckCheck,
  Ellipsis,
  EyeOff,
  Globe,
  Heart,
  MapPin,
  Moon,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Avatar } from '@/components/rating';
import { cn } from '@/lib/utils';
import { Eyebrow, SAMPLE_CANDIDATE, SectionTitle, underlineLinkCls } from './parts';

const tileCls = 'relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8';

/**
 * "Features" bento. The cards inside each tile are illustrations of real
 * screens (feed card, chat, profile, leaderboard) with sample data — they
 * are aria-hidden and never fetched from the API.
 */
export function FeaturesSection() {
  const t = useTranslations('landing.features');

  return (
    <section className="py-24 md:py-32">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow index="04" className="justify-center" data-aos="fade-up">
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
            className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground"
            data-aos="fade-up"
            data-aos-delay="200"
          >
            {t('body')}
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:mt-16 lg:grid-cols-12">
          <div className={cn(tileCls, 'lg:col-span-7')} data-aos="fade-up">
            <TileHead title={t('feedTitle')} body={t('feedBody')} />
            <FeedMock />
          </div>
          <div
            className={cn(tileCls, 'bg-gradient-to-b from-card to-accent/40 lg:col-span-5')}
            data-aos="fade-up"
            data-aos-delay="150"
          >
            <TileHead title={t('chatTitle')} body={t('chatBody')} />
            <ChatMock />
          </div>
          <div className={cn(tileCls, 'lg:col-span-4')} data-aos="fade-up">
            <TileHead title={t('profileTitle')} body={t('profileBody')} />
            <ProfileMock />
          </div>
          <div className={cn(tileCls, 'lg:col-span-4')} data-aos="fade-up" data-aos-delay="150">
            <TileHead title={t('rankTitle')} body={t('rankBody')} />
            <RankMock />
            <Link href="/leaderboard" className={cn(underlineLinkCls, 'mt-5 text-[15px]')}>
              {t('rankCta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className={cn(tileCls, 'lg:col-span-4')} data-aos="fade-up" data-aos-delay="300">
            <TileHead title={t('extrasTitle')} body={t('extrasBody')} />
            <ul className="mt-5 grid">
              {(
                [
                  { key: 'extraSaved', Icon: Heart },
                  { key: 'extraHide', Icon: EyeOff },
                  { key: 'extraBlock', Icon: Ban },
                  { key: 'extraLangs', Icon: Globe },
                  { key: 'extraDark', Icon: Moon },
                ] as const
              ).map(({ key, Icon }) => (
                <li
                  key={key}
                  className="flex h-11 items-center gap-3 border-b border-dashed text-[14.5px] text-muted-foreground last:border-b-0"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-primary">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function TileHead({ title, body }: { title: string; body: string }) {
  return (
    <>
      <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">{body}</p>
    </>
  );
}

function FeedMock() {
  const t = useTranslations('landing.features.mock');
  const tl = useTranslations('levels');

  return (
    <div aria-hidden>
      <div className="mt-6 flex flex-wrap gap-2">
        <span className="rounded-full border border-primary bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground">
          Frontend
        </span>
        <span className="rounded-full border border-primary bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground">
          Backend
        </span>
        <span className="rounded-full border px-3 py-1 text-[13px] font-medium">{tl('junior')}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium">
          <MapPin className="h-3.5 w-3.5" />
          {t('region')}
        </span>
        <span className="rounded-full border px-3 py-1 text-[13px] font-medium">$500 – $1 000</span>
      </div>

      <div className="mt-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
            {t('vacancy')}
          </span>
          {t('posted')}
        </p>
        <p className="mt-3 text-[22px] font-bold tracking-[-0.02em]">Frontend Developer (React)</p>
        <p className="mt-1 flex items-center gap-1.5 text-[15px] text-muted-foreground">
          TechCorp <BadgeCheck className="h-4 w-4 text-primary" />
        </p>
        <p className="mt-2.5 text-[19px] font-bold text-success">$500 – $900</p>
        <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13.5px] text-muted-foreground">
          <span>
            {t('level')}: <b className="font-semibold text-foreground">{tl('junior')}</b>
          </span>
          <span>
            {t('direction')}: <b className="font-semibold text-foreground">Frontend</b>
          </span>
          <span>
            {t('location')}: <b className="font-semibold text-foreground">{t('city')}</b>
          </span>
        </p>
        <div className="mt-5 flex gap-2.5">
          <span className="grid h-12 flex-1 place-items-center rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground">
            {t('contact')}
          </span>
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <Heart className="h-5 w-5" />
          </span>
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <Ellipsis className="h-5 w-5" />
          </span>
        </div>
      </div>
    </div>
  );
}

function ChatMock() {
  const t = useTranslations('landing.features.mock');

  return (
    // The conversation plays out on scroll: chip, then each bubble in turn.
    <div aria-hidden className="mt-6 grid gap-3">
      <span
        className="inline-flex h-[30px] items-center gap-1.5 justify-self-center rounded-full bg-success/10 px-3 text-[13px] font-semibold text-success"
        data-aos="zoom-in"
        data-aos-delay="300"
      >
        <Check className="h-4 w-4" />
        {t('accepted')}
      </span>
      <p
        className="max-w-[85%] rounded-2xl rounded-bl-md border bg-card px-4 py-3 text-[14.5px] leading-snug"
        data-aos="fade-right"
        data-aos-delay="500"
      >
        {t('msg1')}
      </p>
      <div
        className="max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-primary px-4 py-3 text-[14.5px] leading-snug text-primary-foreground"
        data-aos="fade-left"
        data-aos-delay="750"
      >
        {t('msg2')}
        <span className="mt-1 flex items-center justify-end gap-1 font-mono text-[11px] opacity-75">
          10:24 <CheckCheck className="h-3.5 w-3.5" />
        </span>
      </div>
      <p
        className="max-w-[85%] rounded-2xl rounded-bl-md border bg-card px-4 py-3 text-[14.5px] leading-snug"
        data-aos="fade-right"
        data-aos-delay="1000"
      >
        {t('msg3')}
      </p>
      {/* A div, not a p: `Avatar` renders a <div>, which a <p> may not contain. */}
      <div
        className="flex items-center gap-2.5 text-[13px] text-muted-foreground"
        data-aos="fade"
        data-aos-delay="1200"
      >
        <Avatar name="TechCorp" size="sm" className="h-6 w-6 text-[10px] ring-0" />
        {t('typing', { name: 'TechCorp' })}
      </div>
    </div>
  );
}

function ProfileMock() {
  const tl = useTranslations('levels');
  const dirs = [
    { name: 'Frontend', width: '66%', tier: tl('strong-middle') },
    { name: 'Backend', width: '17%', tier: tl('junior') },
    { name: 'Fullstack', width: '0%', tier: '—' },
    { name: 'Mobile', width: '0%', tier: '—' },
  ];

  return (
    <div aria-hidden>
      <div className="mt-6 flex items-center gap-3">
        <Avatar name={SAMPLE_CANDIDATE.name} size="md" className="ring-0" />
        <div>
          <p className="text-[15.5px] font-semibold">{SAMPLE_CANDIDATE.name}</p>
          <p className="font-mono text-[12.5px] text-muted-foreground">/u/{SAMPLE_CANDIDATE.handle}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2.5">
        {dirs.map((d, i) => (
          <div key={d.name} className="grid grid-cols-[72px_1fr_96px] items-center gap-2.5 text-[13px]">
            <span>{d.name}</span>
            <span className="h-[7px] overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: d.width }}
                data-aos="grow-x"
                data-aos-delay={String(300 + i * 100)}
                data-aos-duration="1200"
              />
            </span>
            <span className="truncate text-right font-mono text-[11.5px] text-muted-foreground">{d.tier}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          { label: 'Job board redesign', cls: 'from-primary to-slate-900' },
          { label: 'FinFlow dashboard', cls: 'from-success to-slate-900' },
          { label: 'Nova UI kit', cls: 'from-amber-500 to-orange-800' },
        ].map((p) => (
          <span
            key={p.label}
            className={cn('flex h-[74px] items-end rounded-xl bg-gradient-to-br p-2 text-[11px] font-semibold leading-tight text-white', p.cls)}
          >
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function RankMock() {
  const tl = useTranslations('levels');
  const rows = [
    { name: 'Jasur T.', track: 'Fullstack', tier: tl('strong-senior'), score: '98%' },
    { name: 'Madina R.', track: 'Frontend', tier: tl('senior'), score: '95%' },
    { name: 'Bekzod A.', track: 'Backend', tier: tl('senior'), score: '93%' },
  ];

  return (
    <ol aria-hidden className="mt-6 grid gap-2">
      {rows.map((r, i) => (
        <li
          key={r.name}
          className={cn(
            'grid grid-cols-[18px_34px_1fr_auto] items-center gap-2.5 rounded-2xl border px-3 py-2.5',
            i === 0 && 'border-amber-300/60 bg-amber-50 dark:border-amber-400/30 dark:bg-amber-400/10',
          )}
          data-aos="fade-up"
          data-aos-delay={String(300 + i * 100)}
        >
          <span className="font-mono text-[13px] font-semibold text-muted-foreground">{i + 1}</span>
          <Avatar name={r.name} size="sm" className="h-[34px] w-[34px] ring-0" />
          <span className="min-w-0 text-sm font-semibold leading-tight">
            {r.name}
            <span className="block truncate text-xs font-medium text-muted-foreground">
              {r.track} · {r.tier}
            </span>
          </span>
          <span className="font-mono text-sm font-semibold">{r.score}</span>
        </li>
      ))}
    </ol>
  );
}

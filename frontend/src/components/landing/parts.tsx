import { cn } from '@/lib/utils';

/**
 * Small building blocks shared by the landing sections (`/`). Everything is
 * token-based (`globals.css`), so the sections follow light/dark like the
 * rest of the app; the photo sections add the `dark` class to always use the
 * dark token set over their images.
 */

/**
 * Mono label above a section title, e.g. "01 — Nima uchun Ishzone". Extra
 * attributes (`data-aos`, `data-intro`, …) go to the root element.
 */
export function Eyebrow({
  index,
  children,
  className,
  ...rest
}: {
  index?: string;
  children: React.ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      {...rest}
      className={cn(
        'flex items-baseline gap-2.5 font-mono text-xs font-medium uppercase leading-relaxed tracking-[0.09em] text-muted-foreground',
        className,
      )}
    >
      {index ? (
        <>
          <span className="shrink-0 font-semibold text-primary">{index}</span>
          <span aria-hidden>—</span>
        </>
      ) : (
        <span aria-hidden className="h-1.5 w-1.5 shrink-0 -translate-y-px self-center rounded-full bg-primary" />
      )}
      {/* The label wraps inside its own box, so the marker never ends up on a line alone. */}
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Two-tone section heading: the second half is muted. Extra attributes go to the `h2`. */
export function SectionTitle({
  lead,
  muted,
  className,
  ...rest
}: {
  lead: string;
  muted: string;
  className?: string;
} & React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      {...rest}
      className={cn(
        'text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.035em] md:text-5xl',
        className,
      )}
    >
      {lead} <span className="text-muted-foreground">{muted}</span>
    </h2>
  );
}

/** The same red "ish" mark + wordmark the app header uses. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-base font-black leading-none text-brand-foreground shadow-sm">
        ish
      </span>
      <span className="text-lg font-extrabold tracking-tight">Ishzone</span>
    </span>
  );
}

/** Pill-shaped primary CTA look, applied to a `Link` via `Button asChild`. */
export const pillCls = 'h-12 rounded-full px-7 text-base font-semibold shadow-lg shadow-primary/30';

/** Underlined text link with a trailing arrow. */
export const underlineLinkCls =
  'inline-flex items-center gap-2 border-b-[1.5px] border-current pb-0.5 text-base font-semibold transition-opacity hover:opacity-80';

/**
 * The example candidate shown in the landing illustrations (hero card,
 * profile tile, application card) — sample data, not a real user.
 */
export const SAMPLE_CANDIDATE = { name: 'Javohir Karimov', handle: 'javohir' } as const;

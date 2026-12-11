import { LandingHero } from './LandingHero';
import { WhySection } from './WhySection';
import { HowSection } from './HowSection';
import { FairTestSection } from './FairTestSection';
import { FeaturesSection } from './FeaturesSection';
import { EmployersSection } from './EmployersSection';
import { FinalCtaSection } from './FinalCtaSection';
import { ScrollReveal } from './ScrollReveal';

/**
 * The guest landing page (`/`). `SiteChrome` renders it without the
 * dashboard shell, so it carries its own nav (in the hero) and footer
 * (in the closing section). Copy lives in the `landing` namespace of
 * `messages/{uz,ru,en}.json`; photos are in `public/landing/`.
 *
 * Motion: the hero plays a CSS intro on load (`data-intro`), the sections
 * below reveal on scroll (`data-aos`, driven by `ScrollReveal`). Rules and
 * variants: "Landing motion" in `globals.css`.
 */
export function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <LandingHero />
      <WhySection />
      <HowSection />
      <FairTestSection />
      <FeaturesSection />
      <EmployersSection />
      <FinalCtaSection />
      <ScrollReveal />
    </div>
  );
}

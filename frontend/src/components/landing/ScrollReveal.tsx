'use client';

import { useEffect } from 'react';

/**
 * AOS-style scroll reveal for the landing page, without a library. Elements
 * marked `data-aos="…"` (see the "Landing motion" block in `globals.css`)
 * are hidden once this runs and get `data-aos-in` the first time they scroll
 * into view; they never hide again. Renders nothing.
 *
 * Whatever is already on screen (or scrolled past) when the page wakes up is
 * shown at once: hiding it here would make it blink. With reduced motion the
 * page is left alone, so nothing is ever hidden.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    const root = document.documentElement;
    const reveal = (el: Element) => el.setAttribute('data-aos-in', '');

    const pending: Element[] = [];
    for (const el of document.querySelectorAll('[data-aos]:not([data-aos-in])')) {
      if (el.getBoundingClientRect().top < window.innerHeight) reveal(el);
      else pending.push(el);
    }
    root.setAttribute('data-aos-ready', '');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) continue;
          reveal(entry.target);
          observer.unobserve(entry.target);
        }
      },
      // Start a little before the element is fully in view, from the bottom edge.
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const el of pending) observer.observe(el);

    return () => {
      observer.disconnect();
      root.removeAttribute('data-aos-ready');
    };
  }, []);

  return null;
}

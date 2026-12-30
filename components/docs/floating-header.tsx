'use client';

import { useEffect, useRef } from 'react';
import { Header } from 'fumadocs-ui/layouts/docs/slots/header';
import { prefersReducedMotion } from '@/lib/reduced-motion';

type State = 'static' | 'floating' | 'leaving';

/**
 * The docs header (shown below `md`). It scrolls away with the page opening,
 * then floats back as a fixed bar once the opening has left the screen.
 */
export function FloatingHeader() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let state: State = 'static';
    let animation: Animation | null = null;
    let frame = 0;

    const setState = (next: State) => {
      state = next;
      if (next === 'static') delete el.dataset.floating;
      else el.dataset.floating = next;
    };

    const update = () => {
      frame = 0;
      const opening = document.querySelector('[data-docs-opening]');
      const past = opening ? opening.getBoundingClientRect().bottom <= 0 : false;

      if (past && state === 'static') {
        setState('floating');
        if (!prefersReducedMotion()) {
          animation = el.animate(
            [
              { transform: 'translateY(-24px)', filter: 'blur(8px)', opacity: 0 },
              { transform: 'none', filter: 'none', opacity: 1 },
            ],
            { duration: 320, easing: 'ease-out' },
          );
        }
      } else if (past && state === 'leaving') {
        // The reader turned back down during the exit: keep the bar.
        animation?.cancel();
        animation = null;
        setState('floating');
      } else if (!past && state === 'floating') {
        animation?.cancel();
        if (prefersReducedMotion()) {
          setState('static');
          return;
        }
        setState('leaving');
        const exit = el.animate(
          [
            { transform: 'none', opacity: 1 },
            { transform: 'translateY(-24px)', opacity: 0 },
          ],
          { duration: 120, easing: 'ease-in', fill: 'forwards' },
        );
        animation = exit;
        exit.onfinish = () => {
          if (animation !== exit) return;
          animation = null;
          setState('static');
          exit.cancel();
        };
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      animation?.cancel();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <>
      {/* Holds the header's grid row while the header floats. */}
      <div
        aria-hidden="true"
        className="[grid-area:header] h-(--fd-header-height) pointer-events-none"
      />
      <Header ref={ref} data-docs-header="" />
    </>
  );
}

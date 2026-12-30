'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useSidebar } from 'fumadocs-ui/layouts/docs/slots/sidebar';
import { prefersReducedMotion } from '@/lib/reduced-motion';

const SIDEBAR_SCROLL_KEY = 'docs:sidebar-scroll';

/** The desktop page list viewport, or null while the sidebar is a drawer. */
function useSidebarViewport() {
  const { mode } = useSidebar();
  const [viewport, setViewport] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setViewport(
        mode === 'full'
          ? document.querySelector<HTMLElement>(
              '#nd-sidebar [data-radix-scroll-area-viewport]',
            )
          : null,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  return viewport;
}

function useSidebarScroll(viewport: HTMLElement | null) {
  useEffect(() => {
    const area = viewport?.parentElement;
    if (!viewport || !area) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const { scrollTop, scrollHeight, clientHeight } = viewport;
      area.toggleAttribute('data-more-above', scrollTop > 1);
      area.toggleAttribute('data-more-below', scrollTop + clientHeight < scrollHeight - 1);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Client navigation keeps the sidebar mounted; the saved value is only
    // needed after a reload, so write it when the page goes away.
    const save = () => {
      sessionStorage.setItem(SIDEBAR_SCROLL_KEY, String(Math.round(viewport.scrollTop)));
    };

    const saved = Number(sessionStorage.getItem(SIDEBAR_SCROLL_KEY));
    if (saved > 0) viewport.scrollTo({ top: saved });
    // The saved position must not hide the current page.
    const active = viewport.querySelector<HTMLElement>('[data-active="true"]');
    if (active) {
      const box = viewport.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      if (item.top < box.top || item.bottom > box.bottom) {
        viewport.scrollBy({ top: item.top - box.top - (box.height - item.height) / 2 });
      }
    }
    update();

    const resize = new ResizeObserver(schedule);
    resize.observe(viewport);
    if (viewport.firstElementChild) resize.observe(viewport.firstElementChild);
    viewport.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      save();
      cancelAnimationFrame(frame);
      resize.disconnect();
      viewport.removeEventListener('scroll', schedule);
      window.removeEventListener('pagehide', save);
      area.removeAttribute('data-more-above');
      area.removeAttribute('data-more-below');
    };
  }, [viewport]);
}

const ARROWS = [
  ['up', -1, ChevronUp],
  ['down', 1, ChevronDown],
] as const;

function SidebarArrows({ viewport }: { viewport: HTMLElement }) {
  const area = viewport.parentElement;
  if (!area) return null;

  return createPortal(
    ARROWS.map(([edge, direction, Icon]) => (
      <button
        key={edge}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-sidebar-arrow={edge}
        onClick={() =>
          viewport.scrollBy({
            top: direction * viewport.clientHeight * 0.6,
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          })
        }
      >
        <Icon />
      </button>
    )),
    area,
  );
}

/** "/" opens search, unless the reader is typing. */
function useSlashSearch() {
  const { enabled, setOpenSearch } = useSearchContext();

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')
      ) {
        return;
      }
      event.preventDefault();
      setOpenSearch(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled, setOpenSearch]);
}

/** Page list scrolling and the "/" search shortcut, for every docs page. */
export function LayoutEffects() {
  useSlashSearch();
  const viewport = useSidebarViewport();
  useSidebarScroll(viewport);
  return viewport ? <SidebarArrows viewport={viewport} /> : null;
}

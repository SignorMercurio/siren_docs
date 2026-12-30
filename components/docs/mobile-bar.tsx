'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { PanelLeft, Text, X } from 'lucide-react';
import Link from 'fumadocs-core/link';
import { usePathname } from 'fumadocs-core/framework';
import type * as PageTree from 'fumadocs-core/page-tree';
import type { TOCItemType } from 'fumadocs-core/toc';
import { useTOCItems } from 'fumadocs-ui/components/toc';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { useTreeContext, useTreePath } from 'fumadocs-ui/contexts/tree';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/reduced-motion';

/** The reading line sits this far down the viewport. */
const READING_LINE = 0.2;

function headingId(url: string) {
  const hash = url.startsWith('#') ? url.slice(1) : url;
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

/**
 * Index of the last heading whose top is above the reading line, or -1 before
 * the first one. Updates on scroll and resize, at most once per frame.
 */
function useCurrentSection(items: TOCItemType[]): number {
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    const ids = items.map((item) => headingId(item.url));
    let frame = 0;

    const measure = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      let index = -1;
      for (let i = 0; i < ids.length; i++) {
        const heading = document.getElementById(ids[i]);
        if (!heading) continue;
        if (heading.getBoundingClientRect().top > line) break;
        index = i;
      }
      setCurrent(index);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [items]);

  return current;
}

function scrollToHeading(url: string) {
  const heading = document.getElementById(headingId(url));
  if (!heading) return;
  heading.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  history.pushState(null, '', url);
}

function outlineIndent(depth: number) {
  if (depth <= 2) return 'ps-3';
  if (depth === 3) return 'ps-6';
  return 'ps-8';
}

function openSheet(ref: RefObject<HTMLDialogElement | null>) {
  const dialog = ref.current;
  if (!dialog || dialog.open) return;
  dialog.showModal();
  dialog
    .querySelector<HTMLElement>('[aria-current]')
    ?.scrollIntoView({ block: 'center' });
}

function Sheet({
  ref,
  title,
  children,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  title: ReactNode;
  children: ReactNode;
}) {
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      data-docs-sheet=""
      aria-label={typeof title === 'string' ? title : undefined}
      // A click on the dialog itself, not its panel, is a click outside.
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="flex max-h-[inherit] flex-col rounded-t-2xl border border-b-0 bg-fd-popover text-fd-popover-foreground shadow-2xl">
        <div className="flex items-center gap-2 border-b px-4 py-2">
          <p className="flex-1 truncate text-sm font-medium text-fd-muted-foreground">{title}</p>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex size-10 items-center justify-center rounded-lg text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground [&_svg]:size-5"
          >
            <X />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </dialog>
  );
}

function PageListNodes({
  nodes,
  pathname,
  onNavigate,
}: {
  nodes: PageTree.Node[];
  pathname: string;
  onNavigate: () => void;
}) {
  return nodes.map((node, i) => {
    if (node.type === 'separator') {
      return (
        <p
          key={node.$id ?? i}
          className="mt-6 mb-1 px-3 text-base font-medium text-fd-foreground first:mt-0"
        >
          {node.name}
        </p>
      );
    }
    if (node.type === 'folder') {
      return (
        <div key={node.$id ?? i} className="flex flex-col gap-0.5">
          {node.index ? (
            <PageLink item={node.index} pathname={pathname} onNavigate={onNavigate} />
          ) : (
            <p className="flex items-center gap-2.5 px-3 py-3 text-base text-fd-muted-foreground [&_svg]:size-5">
              {node.icon}
              {node.name}
            </p>
          )}
          <div className="ms-5 flex flex-col gap-0.5 border-s ps-2">
            <PageListNodes nodes={node.children} pathname={pathname} onNavigate={onNavigate} />
          </div>
        </div>
      );
    }
    return <PageLink key={node.$id ?? node.url} item={node} pathname={pathname} onNavigate={onNavigate} />;
  });
}

function PageLink({
  item,
  pathname,
  onNavigate,
}: {
  item: PageTree.Item;
  pathname: string;
  onNavigate: () => void;
}) {
  const current = item.url === pathname;
  return (
    <Link
      href={item.url}
      external={item.external}
      onClick={onNavigate}
      aria-current={current ? 'page' : undefined}
      className="flex items-center gap-2.5 rounded-lg px-3 py-3 text-base text-fd-muted-foreground transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 aria-[current=page]:bg-fd-primary/10 aria-[current=page]:text-fd-primary [&_svg]:size-5 [&_svg]:shrink-0"
    >
      {item.icon}
      {item.name}
    </Link>
  );
}

const HALF_CLASS =
  'flex min-w-0 items-center gap-2.5 px-4 py-3.5 text-start text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0';

/** Left half: the current page; opens the page list. */
function PagesHalf() {
  const { root } = useTreeContext();
  const pathname = usePathname();
  const pageName = useTreePath().findLast((node) => node.type === 'page')?.name;
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className={HALF_CLASS} onClick={() => openSheet(ref)}>
        <PanelLeft />
        <span className="truncate">{pageName}</span>
      </button>
      <Sheet ref={ref} title={root.name}>
        <div className="flex flex-col gap-0.5">
          <PageListNodes
            nodes={root.children}
            pathname={pathname}
            onNavigate={() => ref.current?.close()}
          />
        </div>
      </Sheet>
    </>
  );
}

/** Right half: the section being read; opens the outline. */
function OutlineHalf() {
  const { text } = useI18n();
  const items = useTOCItems();
  const current = useCurrentSection(items);
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className={HALF_CLASS}
        disabled={items.length === 0}
        onClick={() => openSheet(ref)}
      >
        <Text />
        <span className={cn('truncate', current >= 0 && 'text-fd-foreground')}>
          {current >= 0 ? items[current].title : text.toc}
        </span>
      </button>
      <Sheet ref={ref} title={text.toc}>
        <div className="flex flex-col">
          {items.map((item, i) => (
            <a
              key={item.url}
              href={item.url}
              aria-current={i === current ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault();
                ref.current?.close();
                scrollToHeading(item.url);
              }}
              className={cn(
                'border-s-2 border-fd-foreground/10 py-3 pe-3 text-base text-fd-muted-foreground transition-colors wrap-anywhere aria-[current=location]:border-fd-primary aria-[current=location]:text-fd-primary',
                outlineIndent(item.depth),
              )}
            >
              {item.title}
            </a>
          ))}
        </div>
      </Sheet>
    </>
  );
}

/**
 * Below `xl`, one bar fixed at the bottom: the page list on the left half, the
 * outline on the right half. Each opens its list as a sheet. The halves are
 * separate so a section change does not re-render the page list.
 */
export function MobileBar() {
  return (
    <>
      <div aria-hidden="true" className="h-14 xl:hidden" />
      <nav
        data-docs-bar=""
        aria-label="Page navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 divide-x border-t xl:hidden"
      >
        <PagesHalf />
        <OutlineHalf />
      </nav>
    </>
  );
}

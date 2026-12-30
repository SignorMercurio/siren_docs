'use client';

import { BookOpen, MessageCircleQuestion, SquareArrowOutUpRight } from 'lucide-react';
import Link from 'fumadocs-core/link';
import { Footer, type FooterProps } from 'fumadocs-ui/layouts/docs/page/slots/footer';
import { MobileBar } from './mobile-bar';

const ISSUES_URL = 'https://gitlab.alibaba-inc.com/siren/siren/-/issues';

function HelpCard() {
  const linkClass =
    'not-prose inline-flex items-center gap-1.5 rounded-lg border bg-fd-background px-3 py-2 text-sm font-medium transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground [&_svg]:size-4';
  return (
    <section
      aria-labelledby="docs-help-title"
      className="flex flex-col gap-3 rounded-xl border bg-fd-card p-4 text-sm text-fd-card-foreground"
    >
      <div className="flex flex-col gap-1">
        <h2 id="docs-help-title" className="font-medium">
          仍需帮助？
        </h2>
        <p className="text-fd-muted-foreground">
          先查常见问题；没有找到答案时，在 SIREN 仓库提交 Issue。
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/faq" className={linkClass}>
          <BookOpen />
          常见问题
        </Link>
        <a href={ISSUES_URL} target="_blank" rel="noreferrer noopener" className={linkClass}>
          <MessageCircleQuestion />
          提交 Issue
          <SquareArrowOutUpRight className="size-3.5! text-fd-muted-foreground" />
        </a>
      </div>
    </section>
  );
}

/**
 * The page footer slot: help first, then the previous and next pages, then
 * the narrow-screen bar.
 */
export function ArticleEnd({ items }: FooterProps) {
  return (
    <>
      <div className="mt-8 flex flex-col gap-4">
        <HelpCard />
        <Footer items={items} />
      </div>
      <MobileBar />
    </>
  );
}

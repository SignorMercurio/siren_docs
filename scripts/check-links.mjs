#!/usr/bin/env node
// Checks that every internal Markdown link in content/docs opens an existing
// page and, when the link has a "#fragment", an existing heading on that page.
// A link to a redirected path also fails: link to the target page, because the
// redirect drops the fragment.
//
// Heading anchors come from fumadocs-core's getTableOfContents, the same code
// that sets heading ids on the site.
//
// Usage: node scripts/check-links.mjs

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { frontmatter } from 'fumadocs-core/content/md/frontmatter';
import { getTableOfContents } from 'fumadocs-core/content/toc';

const root = resolve(import.meta.dirname, '..');
const docsDir = join(root, 'content/docs');

function mdxFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return mdxFiles(path);
    return entry.name.endsWith('.mdx') ? [path] : [];
  });
}

// Route groups such as "(siren)" do not appear in the URL.
const pages = new Map();
for (const file of mdxFiles(docsDir)) {
  const route = '/' + relative(docsDir, file)
    .split('/')
    .filter((part) => !/^\(.*\)$/.test(part))
    .join('/')
    .replace(/\.mdx$/, '')
    .replace(/(^|\/)index$/, '');
  pages.set(route.replace(/\/$/, '') || '/', file);
}

const anchorCache = new Map();
function anchors(file) {
  if (!anchorCache.has(file)) {
    // Without frontmatter: plain remark reads YAML frontmatter as a heading.
    const { content } = frontmatter(readFileSync(file, 'utf8'));
    anchorCache.set(file, new Set(getTableOfContents(content).map((item) => item.url.slice(1))));
  }
  return anchorCache.get(file);
}

const problems = [];
for (const [route, file] of pages) {
  let inFence = false;
  for (const [i, line] of readFileSync(file, 'utf8').split('\n').entries()) {
    if (line.trimStart().startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    for (const [, target] of line.matchAll(/\]\(([/#][^)\s]*)\)/g)) {
      const [path, fragment] = target.split('#');
      const where = `${relative(root, file)}:${i + 1}`;
      const page = pages.get(path ? path.replace(/\/$/, '') || '/' : route);
      if (!page) problems.push(`${where}: ${target}: no such page (if it redirects, link to the target page)`);
      else if (fragment && !anchors(page).has(decodeURIComponent(fragment))) {
        problems.push(`${where}: ${target}: no such heading`);
      }
    }
  }
}

for (const problem of problems) console.log(problem);
console.log(problems.length ? `${problems.length} broken link(s)` : 'links ok');
process.exit(problems.length ? 1 : 0);

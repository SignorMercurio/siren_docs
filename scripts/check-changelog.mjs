#!/usr/bin/env node
// Checks the form of changelog entries against
// docs/agent-guidance/release-notes.md. It checks every release section from
// the top of the changelog down to BASELINE. Older sections are historical and
// are not checked.
//
// The check finds form problems only. A person must still decide which
// changes to list and how much detail each one needs.
//
// Usage: node scripts/check-changelog.mjs

import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const file = join(root, 'content/docs/(siren)/changelog.mdx');

// The oldest release section that must follow the current rules.
const BASELINE = 'v2.28.0';
// Characters in an entry, not counting link targets and the final "见 [...](...)".
const MAX_CHARS = 120;
// Longer inline code is a command or a prompt. Put it on the linked page.
const MAX_INLINE_CODE = 40;
const CATEGORIES = ['Breaking Change', 'New Features', 'Improvement', 'Bug Fixes'];
// Terms replaced by a fixed term. release-notes.md points here for the list.
const BANNED_TERMS = [
  [/\beffort\b/i, '推理强度'],
  [/Agentic IR/, 'AIR'],
  [/客户下单 UID/, '客户 UID'],
];

const problems = [];
const report = (line, message) => problems.push(`changelog.mdx:${line}: ${message}`);

let version = null;
let categoryIndex = -1;
let inFence = false;
let reachedBaseline = false;

const lines = readFileSync(file, 'utf8').split('\n');
for (const [i, line] of lines.entries()) {
  const n = i + 1;
  const release = line.match(/^## (v\d+\.\d+\.\d+)/);
  if (release) {
    if (reachedBaseline) break;
    version = release[1];
    categoryIndex = -1;
    if (!version.endsWith('.0')) report(n, `${version}: only minor releases get a section`);
    if (version === BASELINE) reachedBaseline = true;
    continue;
  }
  if (!version) continue;

  if (line.startsWith('```')) {
    if (!inFence) report(n, 'code block: put commands and prompts on the linked page');
    inFence = !inFence;
    continue;
  }
  if (inFence) continue;

  const heading = line.match(/^### (.*)$/);
  if (heading) {
    const index = CATEGORIES.indexOf(heading[1].trim());
    if (index === -1) report(n, `unknown category "${heading[1]}", use one of: ${CATEGORIES.join(', ')}`);
    else if (index <= categoryIndex) report(n, `category "${heading[1]}" is out of order or repeated`);
    else categoryIndex = index;
    continue;
  }

  if (!line.startsWith('- ')) {
    if (line.trim() && !line.startsWith('#')) report(n, 'text outside a list entry');
    continue;
  }

  const entry = line.slice(2);
  const links = entry.match(/\]\([^)]*\)/g) ?? [];
  if (links.length > 1) report(n, `${links.length} links: use at most one`);
  if (/[。；]/.test(entry)) report(n, 'more than one sentence: use one sentence, or split the entry');
  for (const [, code] of entry.matchAll(/`([^`]+)`/g)) {
    if (code.length > MAX_INLINE_CODE) report(n, `inline code longer than ${MAX_INLINE_CODE} characters: put it on the linked page`);
  }
  const text = entry.replace(/[，,]?\s*见 \[[^\]]*\]\([^)]*\)$/, '').replace(/\]\([^)]*\)/g, ']');
  const chars = [...text].length;
  if (chars > MAX_CHARS) report(n, `${chars} characters (limit ${MAX_CHARS}): move detail to the linked page`);
  for (const [pattern, replacement] of BANNED_TERMS) {
    if (pattern.test(entry)) report(n, `use "${replacement}" instead of "${entry.match(pattern)[0]}"`);
  }
}

if (!reachedBaseline) report(lines.length, `baseline section ${BASELINE} not found`);
for (const problem of problems) console.log(problem);
console.log(problems.length ? `${problems.length} problem(s)` : 'changelog ok');
process.exit(problems.length ? 1 : 0);

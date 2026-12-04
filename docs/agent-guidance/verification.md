# Verification

Run the narrowest checks that cover the changed surface:

- After MDX or TypeScript-facing documentation changes: `npm run types:check`.
- After broader site changes: `npm run build` in addition to the typecheck.
- Before finalizing documentation changes: `git diff --check`.
- After changing the changelog: `npm run changelog:check`. It checks entry form
  only, not which changes to list or how much detail to give.
- After adding or changing internal links or headings: `npm run links:check`.
  `types:check` does not check link targets or heading anchors.
- After changing page frontmatter `sources` or `verifiedAgainst`:
  `npm run drift:check` (no page may appear under UNMAPPED or MISSING SOURCES).
- If a change also touches the verified SIREN code checkout, validate that repository
  separately and report its result separately.

After editing agent instructions or Skill documentation, also run:

```bash
bash "${HOME}/.agents/skills/health/scripts/check-doc-refs.sh" .
```

For instruction-only edits, application typechecks and builds are unnecessary.
Check references in every changed file directly when the checker does not cover
its directory. Run the maintainability audit only when the changed surface or
an explicit audit request calls for it.

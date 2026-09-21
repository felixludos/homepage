# Migration status

The production implementation remains `index.html`, `scripts.js`, and `styles.css` until the new static export passes release qualification. Commits on the migration branch do not change the production domain.

## Baseline

`node scripts/capture-baseline.mjs` recreates `tests/fixtures/legacy-site.json` directly from audited revision `8813ebc`. It records all 40 public routes, exact gallery ordering, legacy aliases, metadata as interpreted by the old renderer, normalized source/body hashes, historical edit dates, and the five excluded files. The old parser is evaluated only in this historical capture script, not in the new application.

To recover the original site, use `git archive --format=zip --output=legacy-site.zip 8813ebc`. The archive includes the original deployable tree. Before production cutover, add canonical-path compatibility stubs to the recovery artifact as described in the roadmap.

Browser observations from the audit: desktop dark home retains the 720px content column and 240px cover; at a 375px viewport the footer remains 726px wide. Research has 11 duplicate share IDs and empty links from malformed cards. Motion-Nets throws a copy-wrapper `HierarchyRequestError`. Agency math remains literal after navigation. Polymer's imported rules load successfully. These are known defects, not visual results to preserve.

Still required before release: saved screenshot comparisons across the full viewport/theme matrix, reproducible performance measurements, all imported-rule comparisons, cross-browser and assistive-technology checks, production preview and rollback qualification. Do not treat this inventory as completion of every Phase 0 gate.

## Commit-sized implementation steps

1. Capture deterministic content/route baseline.
2. Add an independently buildable static Next.js foundation and CI checks.
3. Add validated Markdown loading and revision-locked remote content.
4. Render the existing templates, interactions, and compatible routes.
5. Qualify responsive behavior and static output before deployment cutover.

Progress and remaining release gates are updated with each implementation step.

### Foundation implemented

The App Router skeleton uses Next.js 16.3.5, React 19.3.0, TypeScript, and static export with trailing slashes. `npm run build` exports the home skeleton and 404. Public asset preparation preserves legacy asset paths without publishing Markdown or font archives. PR CI builds/checks the candidate without deploying it. A local static server exercises real directory routes and 404 behavior. Content/template parity is deliberately still pending the next steps.

### Content ingestion implemented; work paused at user request

The server-only loader validates real YAML and published metadata, orders all 35 entries, generates the 40-route/legacy-alias inventory, and preserves historical edit dates. Metadata quoting now makes dates, arXiv IDs, and the bracketed website title unambiguous without changing article prose. The J'Accuse repository apostrophe is preserved instead of discarded by the old parser.

Four checksummed game-rule snapshots are pinned to upstream revision `06235348a2e13b0654637aeb705c6b3b8802d2d2`. Synchronization is explicit, bounded, and replaces the lock only after all fragments validate. Normal loading is offline. Regression tests cover the complete publication/order/body/date baseline, metadata parsing, date validation, and import boundaries.

**Next self-contained step:** implement the Markdown compiler and sanitizer, resolve local/upstream links, add math and component mappings, and test the special content fixtures. Then connect the loader/compiler to real page templates. Rendering libraries were removed from the current dependency set because they are not yet used; the trial MathJax dependency brought a vulnerable XML-parser transitive dependency, so select a patched dependency combination before reintroducing it.

Phases 0 and 2 remain partial; Phase 1's build foundation is implemented. Phases 3–7 are not complete. The original production workflow remains active; no push or deployment has been performed. Resume from this status rather than treating the Next.js skeleton as ready to replace the live site.

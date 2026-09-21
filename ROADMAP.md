# Website audit and Next.js refactor roadmap

Audit date: 2026-09-21. Repository baseline: `8813ebc` (2025-12-28). Status: implementation started; paused at the user's requested stopping point after the baseline, build foundation, and content-ingestion steps. See [migration status](docs/migration-status.md) for completed work and remaining gates. The phase checklists below remain release gates, not claims that the full migration is complete.

## 1. Recommendation and scope

Rebuild the site with **Next.js App Router, TypeScript, build-time Markdown rendering, and static export to the existing GitHub Pages host**. Keep the current content folders and `.md` authoring format. Preserve the narrow desktop column, cover images, four navigation tabs, project cards, article typography, status badges, dark/light themes, and small interactive controls. Make layouts adapt properly to small screens and make navigation reliable.

The important improvement is moving content loading, validation, and rendering out of visitors' browsers. Next.js supplies routing and component structure; responsive CSS, semantic markup, and a disciplined content pipeline supply the actual usability improvements. React introduces some runtime overhead, so performance must be measured rather than assumed.

This is an infrastructure refactor with limited visual cleanup. It does not require a CMS, database, authentication, search, a design system framework, a monorepo, a hosting migration, or conversion of articles to JSX/MDX. Those additions would increase maintenance without solving the current problems.

## 2. Audit coverage and evidence

Reviewed the application entry point, all application JavaScript and CSS, deployment workflow, repository structure, content manifest, metadata and markup patterns across all 45 Markdown files, local assets/fonts, and representative article bodies. Ran a JavaScript syntax check, content/file inventory, local image-reference checks, and isolated checks of the existing metadata parser and route splitting. Inspected the public site in Chrome: home, research gallery, Motion-Nets, Maximizing Agency, and Polymer (its imported rules loaded with no unresolved placeholder); also inspected the research gallery at a 375 × 812 test viewport.

Evidence labels below distinguish **source** findings from **observed** browser behavior. Source references refer to this baseline, before migration. The repository started with a clean working tree. This audit only adds this roadmap.

Limits: this is not an exhaustive external-link crawl, vulnerability scan, screen-reader certification, cross-browser test, or Lighthouse/Core Web Vitals measurement. Production response headers, DNS/account settings, all remote import contents, and all browser combinations have not been verified. The public deployment was sampled; its full byte-for-byte equivalence to the checkout was not established. Phase 0 records repeatable baselines before implementation.

### Current inventory

| Area | Current state |
| --- | --- |
| Application | `index.html`, 717-line `scripts.js`, and `styles.css`; no package manifest, lockfile, framework, test suite, or build step |
| Content | 45 Markdown files: home + four gallery introductions + 40 project/article files |
| Published route set | Home + four galleries + 35 listed detail pages = **40 pages** |
| Galleries | Research: 11 entries; code: 11; games: 7; essays: 6 |
| Publication/order | `content/_toc.yaml` controls inclusion, gallery covers, titles, and descending numeric order |
| Detail metadata | Hand-parsed front matter, merged into the mutable global manifest |
| Remote content | Four game files use `markdown:` and `{markdown-content}` to import a delimited section from GitHub |
| Runtime dependencies | Marked 3.0.8; js-yaml major 4; MathJax major 3; Font Awesome 6 beta and 4.7; Google Fonts CSS |
| Hosting | GitHub Actions publishes the repository directory to GitHub Pages on `master`; `CNAME` is `felixludos.com` |
| Assets | 12 files, 1,296,557 bytes total; referenced local image paths checked by the audit exist |
| Fonts | 63 files, 34,350,502 bytes total (~32.8 MiB), including three archives; this is repository/artifact size, **not measured page transfer** |

The following files are absent from the active manifest and must remain unpublished unless deliberately added: `research/rys.md`, `research/intervconsis.md`, `games/lords.md`, `code/nnn-old.md`, and `essays/fake_news-tulip.md`. Two files have empty bodies: `research/intervconsis.md` and `games/lords.md`. Unlisted files are currently still distributed as source files by the deployment; omission from a gallery is not access control.

### What should be retained

- File-based Markdown authoring and version control already fit this site well.
- A small set of templates covers all current pages; no complex application state is needed.
- Explicit editorial ordering is intentional, particularly for games; it must not become date sorting.
- Existing CSS custom properties provide a useful starting point for theme tokens.
- Static hosting is sufficient, inexpensive, and operationally simple.
- Existing images, written content, citations, and visual identity are valuable migration inputs.

## 3. Findings and priorities

Priority **P1** means a refactor acceptance requirement; **P2** means important cleanup in the migration; **P3** means a separate editorial or optional follow-up. These priorities express user impact, not a formal security severity score.

### Rendering, routing, and reliability

| ID | Priority | Evidence and impact | Proposed resolution |
| --- | --- | --- | --- |
| A01 | P1 | **Source:** `index.html` starts with an empty `main`; `scripts.js:129` fetches the manifest before fetching content. Reading depends on JavaScript and CDN libraries. A cold research gallery requires the manifest, introduction, and 11 full detail Markdown requests, excluding other assets. | Emit complete page HTML at build time; galleries use compiled metadata rather than fetching article bodies. |
| A02 | P1 | **Source:** `loadGallery` calls `loadSimplePage` without awaiting it, then appends cards after `Promise.all` (`scripts.js:273–294`). The late introduction response can overwrite the cards. | One deterministic page render from resolved build-time data. |
| A03 | P1 | **Source:** page fetches, GitHub imports, and last-edited callbacks write into shared DOM IDs without a navigation identity or cancellation. Fast navigation can display content or dates from a previous page. | Route-local rendering; no visitor-time content or commit API fetches. |
| A04 | P1 | **Source:** `page.split('-')` takes only the first two pieces (`scripts.js:154`); unknown detail keys are dereferenced without validation. Unknown single fragments silently load home. Normal heading fragments compete with the router. | Filesystem routes, explicit legacy alias map, genuine not-found page, and separate heading anchors. |
| A05 | P1 | **Source:** local Markdown fetches do not check `response.ok` or display errors (`scripts.js:241`, `258`, `530`). Manifest failure only logs; one failed gallery request can prevent all cards. | Fail builds on invalid required content; present useful 404/error boundaries for runtime failures. |
| A06 | P1 | **Observed:** Motion-Nets raises `HierarchyRequestError` at `scripts.js:517`. The copy-button code inserts a container inside `pre`, then tries to put that `pre` inside the container. | Render a correct `CodeBlock` component with a sibling copy button. |
| A07 | P2 | **Source:** last-edited dates use an unauthenticated GitHub API request per detail visit and assume a nonempty response (`scripts.js:697`). Error fallback `null` becomes 1 Jan 1970. Filename overrides are ignored in this lookup. | Derive dates from explicit metadata or local Git history during the build; unknown dates are omitted. |
| A08 | P2 | **Source:** status/link/date rendering is duplicated between cards and details; `window.siteStructure` is mutated with `Object.assign`. There is dormant `.project-card` code referencing undefined `e`, an early empty fade-in selection, and unused README fetching. | Typed immutable content records, shared presentation components, and deletion of obsolete code after parity checks. |

### Content correctness and Markdown compatibility

| ID | Priority | Evidence and impact | Proposed resolution |
| --- | --- | --- | --- |
| A09 | P1 | **Source and isolated check:** `extractFrontMatter` (`scripts.js:641`) is unanchored, splits on lines/colons, and removes every quote/apostrophe. It cannot implement YAML correctly. For example, the J'Accuse repository path loses its apostrophe. | Real front-matter/YAML parser plus schema validation and an explicit migration report. |
| A10 | P1 | **Source:** moving to real YAML changes types: `title: [This website]` is a YAML array; unquoted `arxiv` identifiers are numeric scalars. Date parsing and URL punctuation also need stable rules. | Quote ambiguous scalars, preserve literal bracketed titles and identifier strings, and normalize date-only values explicitly. |
| A11 | P1 | **Source:** existing Markdown includes raw `figure`, `figcaption`, `img`, `a`, and a styled badge `div`; the home page uses image alignment/classes; relative `assets/...` URLs assume a root hash route. | Support a documented safe HTML subset and normalize assets/links before rendering; preserve the figure and badge layouts. |
| A12 | P1 | **Source:** game imports are fetched from mutable branches in each visitor's browser and substituted into already-rendered HTML. Missing markers/errors can result in `undefined` content; inserted code/math misses earlier enhancement passes. | Import Markdown before compilation using checked-in, revision-pinned snapshots and an explicit sync operation. |
| A13 | P1 | **Observed:** navigating to Maximizing Agency left `$U=\frac{1}{2}kx^2$` visible as text and produced zero `mjx-container` nodes. **Source:** MathJax is loaded globally, config follows the async script, and dynamic typesetting is commented out. | Compile math during the build, retaining MathJax initially; fixture-test old escaping and supported delimiters. |
| A14 | P2 | **Source:** publication is implicit in manifest membership; five source files are not listed, and `link:` appears on the unlisted Interventional Consistency file but is ignored by current rendering. | Keep an explicit publication allowlist; diagnose unknown fields and document the `link` → `url` compatibility decision before any future publication. |
| A15 | P3 | **Source:** Motion-Nets labels arXiv 1910.13942 but its body and BibTeX point to 1710.00489; SE3-Pose-Nets BibTeX spells the author surname `Lceb`. Homepage prose would become historically inaccurate after a framework migration. | Record editorial follow-ups separately; verify factual corrections rather than silently changing article prose during refactoring. |

### Responsive layout, accessibility, and visual consistency

| ID | Priority | Evidence and impact | Proposed resolution |
| --- | --- | --- | --- |
| A16 | P1 | **Source:** desktop body width is 720px plus borders; the sole media query sets `width:100%` without a global border-box reset. The fixed footer remains 726px (`styles.css:69–110`). **Observed:** at viewport width 375, footer bounding width remained ~726px. | One shared fluid container width, border-box sizing, and responsive fixed-footer dimensions with reserved content space. |
| A17 | P1 | **Source:** cards retain 65%/33% widths, three equal footer groups, 20px icon margins, and no small-screen stacking. Titles, badges, dates, and profile/figure layouts have no coordinated narrow-screen treatment. | Mobile-first grid/flex rules with `min-width:0`, wrapping action rows, bounded media, and stacked cards when needed. |
| A18 | P1 | **Source:** card markup nests links inside an enclosing link (`scripts.js:571–635`) and repeats `id="shareLink"`. **Observed:** research produced 11 duplicate share IDs and several empty links per card in the accessibility tree. | Semantic card/article with one primary link and independent sibling actions; unique IDs only when needed. |
| A19 | P1 | **Source and observed accessibility tree:** share/copy/theme controls expose icon glyphs rather than meaningful names. The notification is not a live region, theme toggle is 30×30px, and there is no explicit skip link or active navigation announcement. | Named buttons/links, visible keyboard focus, status live region, `aria-current`, and larger touch targets without enlarging the icon artwork. |
| A20 | P2 | **Source:** smooth scrolling and broad transitions have no reduced-motion treatment; badges communicate extra information only through hover titles; raw email image alt text is merely `Email`. | Reduced-motion styles, keyboard/touch-readable badge descriptions, and an accessible equivalent for the existing contact text. |
| A21 | P2 | **Source:** CSS uses `Intel One Mono` but declares `IntelOneMono`; `Computer Modern` is referenced without a font declaration. Detail bodies explicitly use Arial while home uses Open Sans. | Capture actual rendered typography before cleanup; centralize roles and preserve current appearance. Do not silently switch fallback fonts to different bundled fonts. |
| A22 | P2 | **Source:** `darkModeToggle` is outside the body, detail date markup closes a `span` after opening a `p`, and styles contain duplicate/dead rules. | Valid component markup, scoped CSS Modules, a small global stylesheet, and HTML validation. |

### Performance, security boundaries, SEO, and operations

| ID | Priority | Evidence and impact | Proposed resolution |
| --- | --- | --- | --- |
| A23 | P1 | **Source:** raw Markdown HTML, metadata, URLs, and imported HTML reach `innerHTML` without sanitization or URL validation. Content is currently owner-controlled, but remote content and future edits share the same execution surface. This is a trust-boundary finding, not evidence of an exploited vulnerability. | Escape metadata through React; allowlist content markup/protocols and sanitize before trusted rendering transforms. |
| A24 | P2 | **Source:** CDN JavaScript includes broadly pinned versions; two Font Awesome stylesheets overlap; MathJax loads on every page. No package lockfile or dependency update checks exist. | Locked build dependencies, a small local SVG icon set, build-time math, and automated dependency maintenance. |
| A25 | P2 | **Source:** most covers/thumbnails use Unsplash; CSS backgrounds lack responsive source selection/lazy loading. Fonts lack `font-display`; archives and unused font families are shipped in the artifact. **Observed:** the external Ladder of Causation image on Agency failed to load in the sampled session. | Responsive image manifests and explicit dimensions; curated local font weights; remote-image fallback/link checks. Keep transient failure distinct from a proven permanently broken URL. |
| A26 | P1 | **Source:** all pages share one HTML document/URL path; only the title is partially updated, and returning home does not reset it. There are no per-page descriptions, canonical/OG tags, sitemap, or robots file. Hash details do not have their own server-visible response. | Static paths with build-generated page metadata, canonical URLs, sitemap, and robots rules. |
| A27 | P2 | **Source:** `.github/workflows/static.yml` uploads `.` directly. There is no build verification, PR check, deployment smoke test, or defined rollback. Source drafts, scratch material, and font archives are included in the upload input. | Validate/build/test before publishing only `out/`; keep a known-good artifact and release checklist. |
| A28 | P2 | **Source:** README has only a project description/link. `.gitignore` has some Next.js entries but no actual Next.js application. Copyright is fixed at 2025. | Document local commands and authoring contracts, update ignore rules for generated artifacts, and use a build-derived footer year. |

## 4. Target architecture

### Rendering and hosting decision

Use the App Router with `output: 'export'` and `trailingSlash: true`. Pages remain static and the host remains GitHub Pages. Server Components execute during the build; the output contains page HTML and the assets needed for navigation. Enumerate every gallery and published detail route with `generateStaticParams`; unknown paths must resolve to the exported 404. This fits the documented [Next.js static export model](https://nextjs.org/docs/app/guides/static-exports) and [static parameter generation](https://nextjs.org/docs/app/api-reference/functions/generate-static-params).

Keep filesystem access, parsing, content validation, imports, and date derivation in build/server-only modules. Components are server-rendered by default. Only theme controls, greeting enhancement, legacy-hash handling, clipboard actions, and transient notifications need browser state. Avoid placing `use client` on a page or the root content layout; the [Server and Client Components guidance](https://nextjs.org/docs/app/getting-started/server-and-client-components) explains that boundary.

The export must not depend on request-time APIs, ISR, Server Actions, middleware/proxy redirects, or the default runtime image optimizer. GitHub Pages will not supply a Next.js server. Static redirects cannot inspect URL fragments because browsers do not send fragments to the server. Keep any future need for server features as a separate architecture decision.

### Suggested repository structure

```text
app/
  layout.tsx                     # HTML shell, theme bootstrap, site chrome
  page.tsx                       # home Markdown
  [section]/
    page.tsx                     # gallery introduction + ordered cards
    [slug]/page.tsx              # detail header + compiled Markdown
  not-found.tsx
  error.tsx                      # accessible client error boundary where applicable
  sitemap.ts
  robots.ts
components/
  site/                          # SiteHeader, SiteNav, SiteFooter, ThemeToggle
  content/                       # MarkdownContent, Figure, CodeBlock, ResponsiveImage
  projects/                      # ProjectCard, ProjectHeader, ProjectLinks, StatusBadge
  interactions/                  # ShareButton, CopyButton, Greeting, LegacyHashRedirect
lib/
  content/                       # schema, manifest, loader, Markdown compiler, imports
  routes.ts                      # route builders + generated legacy aliases
  dates.ts                       # validated date formatting and display policy
  site.ts                        # production origin and site-level defaults
  status.ts                      # shared status definitions and overrides
content/
  _toc.yaml                      # gallery metadata and explicit publication/order
  home.md
  research.md, code.md, ...
  research/*.md, code/*.md, ...
  _imports/                      # checked-in Markdown snapshots and source lock data
public/
  assets/                        # preserve /assets/... URLs
  fonts/                         # only selected, licensed webfont files
  CNAME
  .nojekyll
styles/
  tokens.css                     # colors, spacing, type roles, container/footer sizes
  globals.css                    # reset, base elements, shared prose rules
scripts/
  validate-content.ts
  sync-content.ts
  prepare-assets.ts
tests/
  content/                       # migration fixtures and route/content contracts
  e2e/                           # navigation, accessibility, screenshots
docs/
  authoring.md
  deployment.md
ROADMAP.md
```

Component-specific CSS Modules live beside the components. This structure is a boundary proposal, not a requirement to create empty folders or dozens of one-line wrappers. Keep one application and one package manager. Select a supported stable Next.js release and compatible React/Node versions at implementation time, commit the lockfile, and record the versions in the project and CI.

### Data flow

```text
Manifest + local Markdown + locked imported Markdown + Git metadata
  -> parse and validate
  -> immutable content index and route/asset manifests
  -> compile article markup once per build input
  -> server-rendered templates and per-page metadata
  -> static export (out/)
  -> GitHub Pages

Browser: read HTML -> navigate -> enhance theme/greeting/clipboard controls
```

Use a single content API such as `getHome()`, `getGallery(section)`, `getPost(section, slug)`, and `getPublishedRoutes()`. Cache parsed records within a build where practical. If build workers duplicate parsing, introduce a generated build artifact only when measurement justifies it. Cards consume metadata summaries; they do not import or hydrate full article bodies.

## 5. Markdown and metadata contract

### Preserve the writing workflow

Authors continue to write Markdown paragraphs, headings, lists, links, images, blockquotes, and fenced code. YAML front matter describes each entry. `_toc.yaml` remains the sole publication/order index; front matter remains the sole source for detail metadata. Gallery titles/covers belong in `_toc.yaml`, and introduction prose remains in `content/<section>.md`.

Adding a public project means adding its `.md` file and one manifest entry. Changing existing prose needs only the Markdown file. This preserves the current editorial workflow and prevents an archived or unfinished file from becoming public through automatic directory discovery. Do not duplicate titles, descriptions, or dates in React files.

Use a real parser such as [gray-matter](https://github.com/jonschlinkert/gray-matter) with an explicitly configured YAML engine, followed by a typed schema validator. Preserve date-only strings and string identifiers; do not depend on implicit YAML timestamp or numeric coercion. Prefer file-and-line errors with the offending field. Reject duplicate manifest keys, missing listed files, path traversal, unknown status levels, invalid URLs, and conflicting route aliases.

Illustrative entry, retaining current field names:

```yaml
---
title: "Example project"
description: "A short description for the gallery card."
date: "2025-09-11"
emoji: "💬"
level: review
cover: "/assets/example-cover.jpg"
thumbnail: "/assets/example-thumbnail.jpg"
repo: "felixludos/example"
arxiv: "2502.05085"
format: default
---
```

This is an authoring example, not an asset or page to add as part of this roadmap.

### Schema and migration rules

| Field/group | Contract |
| --- | --- |
| Identity | Section and slug come from the validated manifest/file path. Preserve existing underscores and slugs. `filename`/`ext` remain compatibility adapter inputs if introduced; normalize to one resolved source path. |
| `title`, `description` | Required nonempty strings for published detail entries. Metadata is plain text, not executable markup. Quote `"[This website]"` to preserve its literal brackets. |
| `date`, `raw_date`, `updated` | `date` and `updated` use validated ISO date-only strings; `raw_date` preserves labels such as `Fall 2023`. Allow an absent date. If both date forms exist, use `date` and report the ambiguity. |
| Displayed dates | Explicit `en-GB` formatting, stable timezone/date-only semantics. Capture current browser spelling before freezing a cross-platform output format. Do not use date for gallery ordering. |
| Last edited | Explicit `updated`, else last meaningful Git change to the resolved content file. Use full checkout history and rename-aware handling; do not let a bulk migration mechanically replace every historical edit date. Preserve a pre-migration date manifest where necessary. Omit unknown values. |
| `level` | Enum covering all existing definitions: idea, review, flux, draft, preview, done, accepted, published, past, archived. Content status does **not** control publication. |
| Status overrides | Retain `status`, `longstatus`, `status_icon`, `status_color`, `status_textcolor`, and `status_description`. Match the current short-card/long-detail distinction; validate color values. |
| `cover`, `thumbnail` | Valid local asset path or permitted HTTPS image URL; thumbnail falls back to cover and cover to the existing city image. Record intrinsic sizes and decorative/informative use outside prose where useful. |
| `repo`, `url`, `arxiv` | Preserve repository subpaths, Unicode, spaces/encoding, and punctuation; `repo` is not always just owner/repository. Validate safe protocols and keep arXiv values as strings. |
| `format` | `default` or `article`; preserve the existing article typography variant. |
| `markdown` | Compatibility source for a locked GitHub import; `{markdown-content}` stays a plain Markdown placeholder. |
| Order | Descending numeric order from `_toc.yaml`, deterministic slug tie-break. Define missing-order behavior explicitly; do not reproduce the old falsy/zero comparator bug. |
| Unknown fields | Report during migration; fail on unrecognized fields for published content after the migration is clean. Excluded content remains excluded and can receive warnings. |

Parse every source file for the inventory, but generate public routes only from the explicit allowlist. Do not expose local draft previews or raw draft content in the production export.

### Markdown rendering

Recommended pipeline: front matter extraction → remote-fragment expansion in Markdown → Markdown parsing with GFM/math support → HTML tree conversion → raw HTML parsing → URL/asset normalization → sanitization → trusted math rendering → deterministic heading IDs → server-rendered React nodes with component mappings.

Use the [remark GFM plugin](https://github.com/remarkjs/remark-gfm) for documented tables, task lists, and related syntax; fixture-test actual existing content before adding stylistic changes. Render fenced code through a component that preserves exact copyable text. Syntax coloring is optional and should not introduce a visual redesign or a browser highlighting library.

Preserve `figure`, `figcaption`, images with alt text/dimensions, links, and the minimal home/badge layout classes. Replace the known Omni-fig inline flex style with a documented class in a targeted migration, rather than allowing arbitrary inline CSS or silently stripping its layout. Preserve current caption interpretation initially; Markdown-like text inside raw HTML must not change unexpectedly.

Sanitize author/import markup with a specific allowlist. Disallow scripts, event handlers, arbitrary iframes, and unsafe URL protocols. Do not compile remote content as MDX or executable code. Sanitization must precede trusted math output, with only required math marker classes admitted; sanitizing complex math output with a generic schema can destroy it. This ordering follows [rehype-sanitize's math guidance](https://github.com/rehypejs/rehype-sanitize#example-math).

Start with build-time MathJax through the [remark/rehype math pipeline](https://github.com/remarkjs/remark-math), so math needs no visitor-time typesetting. Compare SVG/CHTML output against the intended notation before selecting the final renderer. The existing Agency source contains doubled backslashes, which the old Markdown stage reduces; migrate those locally and test `$...$`, `$$...$$`, and the configured `\(...\)` compatibility syntax without rewriting unrelated backslashes or code blocks. KaTeX is an optional later substitution only if all formulas and typography pass comparison.

### External Markdown imports

The four current import users are `games/alhonneur.md`, `games/jaccuse.md`, `games/mystic.md`, and `games/polymer.md`.

Keep the source reference authorable in front matter, but resolve each import to a committed snapshot with upstream URL, resolved commit SHA, content hash, and sync timestamp. A deliberate `content:sync` command refreshes snapshots; normal builds read those snapshots and do not require GitHub availability. An optional scheduled workflow can propose updates later; it must not silently publish upstream changes.

Validate both `<!-- begin-content-flag -->` and `<!-- end-content-flag -->`, their ordering and uniqueness, and require a nonempty extracted body. Resolve relative links/images against the upstream file location, preserving normal GitHub page links and usable raw image URLs. Allowlist the source host/repository, constrain redirects, cap response size, and use finite timeouts during sync.

A failed refresh retains the previous snapshot and reports failure; a missing required snapshot blocks a release. Never substitute `undefined` or silently ship an empty game page. Render imported and local Markdown in the same pipeline so headings, math, copy controls, and sanitization behave identically. This changes update timing from visitor-time to explicit sync-and-deploy; document that operational tradeoff.

## 6. URL and behavior compatibility

| Current URL | Canonical new URL |
| --- | --- |
| `/`, `/#`, `/#home` | `/` |
| `/#research` | `/research/` |
| `/#code` | `/code/` |
| `/#games` | `/games/` |
| `/#essays` | `/essays/` |
| `/#research-latent_responses` | `/research/latent_responses/` |
| `/#games-alhonneur` | `/games/alhonneur/` |
| Every other listed `/#section-slug` | `/section/slug/`, generated from the manifest |

Generate an exact legacy alias map for all 35 published details and four galleries. A small root-page client bridge recognizes only those aliases plus home, preserves applicable query parameters, and replaces the legacy history entry with the canonical path. Never split a slug by every hyphen, redirect arbitrary fragments, or send users to a path derived from unvalidated input. Unknown legacy fragments may retain the old home fallback, but unknown path routes must show a real 404.

Convert known legacy links in local and imported Markdown at build time. On new detail routes, `#citation` means an in-page anchor; it must not trigger application routing. Use deterministic, collision-safe heading IDs and test duplicate headings and sanitizer prefix behavior. Support ordinary back/forward navigation, direct load, refresh, opening links in a new tab, and useful scroll restoration. Preserve section order and card order.

Old hash links require JavaScript to reach their new destination; with JavaScript disabled the root HTML remains readable. New path URLs work without JavaScript. Old hash shares cannot acquire separate server-rendered social previews; newly generated canonical shares can.

Use one configured production origin (`https://felixludos.com`) for canonical/share URLs. Previews should be noindex and should not accidentally redefine production canonicals. Serve `/assets/...` consistently from nested routes; if a project-subpath preview is needed, use one tested base-path helper for routes, raw Markdown assets, and links rather than relying on `assetPrefix` alone.

Preserve the multilingual random greeting with a stable initial greeting in the exported HTML, then choose a greeting on the client after hydration. Handle longer text and RTL greeting isolation without changing the surrounding article direction. Preserve the `theme` local-storage key and explicit preference; use a guarded early theme bootstrap, system preference when unset, and a safe fallback if storage is unavailable. Do not randomize the server and first client render independently.

## 7. Responsive and performance design constraints

- Keep the desktop content column approximately its existing 720px content width and the 240px cover height/crop. Centralize border, gutter, footer, and container dimensions; compare actual outer dimensions rather than accidentally shrinking the old content width with a border-box reset.
- At narrow widths, fit the shell and fixed footer to the viewport. Reserve footer/safe-area space so the last paragraph and focused controls remain visible. Keep the existing persistent footer behavior initially; changing it to a flowing footer would be a separate visible behavior choice.
- Let cards stack image/text and wrap links, status, and date when space is insufficient. Retain full titles and descriptions. Permit long words/URLs to wrap; keep code/tables/math in bounded regions instead of creating page-wide horizontal scrolling.
- Make home contact/profile images responsive outside the detail prose wrapper. Preserve their desktop arrangement and avoid fixed-height scaling that overflows a phone. Scope prose/figure styles consistently across all page types.
- Keep both themes and current color intent. Measure contrast, add visible focus and a skip link, and use approximately 44px hit areas for small icon controls while preserving their visible icon sizes. Respect reduced motion and avoid hover-only information.
- Use `<picture>`/`img` with generated sizes/srcsets for local images and known safe remote image variants. Record dimensions, lazy-load below-fold content, and prioritize only the likely above-fold image. Preserve animations if any currently displayed content uses them. Do not assume `next/image` provides runtime optimization on Pages; its default optimizer is unavailable in this deployment mode.
- Keep remote cover URLs initially where necessary; provide constrained allowed origins and verify visual crops. Optional local copies require checking attribution/usage requirements and should not block the basic architecture change. Verify the currently failing Agency image before replacing it.
- Remove duplicated icon-font dependencies. Package a minimal local SVG set with accessible names on controls and decorative SVGs hidden from assistive technology.
- Self-host only fonts/weights actually selected by the visual baseline, preferably WOFF2 with swap/fallback metrics. Preserve font licensing. Do not publish archives or all unused font families. Fixing the monospace naming mismatch is a visual decision because it can change every heading's width.
- Measure the exported site's JavaScript, HTML, CSS, fonts, images, and prefetch traffic. Keep content parsers and math engines out of browser bundles. Tune link prefetch only if measured gallery traffic warrants it.

## 8. Multi-phase implementation plan

Each phase should be a reviewable change set with its own acceptance evidence. Estimates are rough focused engineering days for one developer, not deadlines; visual/content edge cases may expand them. Production stays on the existing site until Phase 7. Sequence: **0 → 1 → 2 → 3 → 4 → 5 → 6 → 7**.

### Phase 0 — Freeze the compatibility baseline (1–2 days)

**Purpose:** make preservation testable before replacing infrastructure.

- [ ] Record a baseline revision and an easily redeployable legacy artifact.
- [ ] Generate the 40-route public inventory, exact gallery order, five excluded files, metadata fields, asset references, and legacy aliases from the repository.
- [ ] Capture representative desktop and mobile screenshots in both themes: home, all four galleries, one research citation page, Omni-fig badge layout, Agency math/image, Pragmatism figures, and all four imported games.
- [ ] Use widths 320, 375/390, 768, and 1440, plus 200% zoom and keyboard navigation. Record intended layout separately from known defects; broken overflow/nested-link effects must not become mandatory visual baselines.
- [ ] Record console/network failures and repeated cold-load lab performance with a fixed browser/device profile. Archive measurements and actual font/fallback behavior.
- [ ] Capture remote import source revisions and historical last-edited dates before bulk file moves. Verify the factual/link anomalies listed in A15 separately.

**Exit gate:** every published route and existing behavior has a fixture or checklist entry; current failures are explicitly classified; desktop appearance is documented. No claim of speed improvement is made without measurements.

### Phase 1 — Establish the Next.js foundation (1 day)

**Depends on:** Phase 0 baseline and static-hosting decision.

- [ ] Scaffold one TypeScript App Router application with supported pinned dependencies and a committed lockfile.
- [ ] Configure static export, trailing slashes, strict TypeScript, linting, formatting, and project scripts. Use the selected release's supported lint command; do not assume `next build` runs lint.
- [ ] Add the shell and route skeleton, site configuration, asset paths, theme tokens, and a readable not-found page.
- [ ] Add a build-only CI job and local static-export preview command; do not switch the production deployment workflow yet.
- [ ] Define package scripts for development, build, preview, typecheck, lint, content validation, focused unit tests, and browser tests. Extend `.gitignore` for export and test artifacts.

**Exit gate:** a clean checkout installs reproducibly and produces a directly servable static prototype with working nested-route refresh and assets. No runtime server features are required.

### Phase 2 — Build the validated content pipeline (2–3 days)

**Depends on:** Phase 1; baseline fixtures from Phase 0.

- [ ] Implement the manifest/front-matter schemas, immutable loader, canonical route builders, ordering, publication allowlist, and precise diagnostics.
- [ ] Migrate only ambiguous metadata formatting: bracketed title, dates/identifiers, punctuation-sensitive repository paths, and any malformed YAML found by the real parser. Preserve textual values and report differences.
- [ ] Implement last-edited date derivation and stable formatting without browser GitHub API calls.
- [ ] Create the four pinned remote snapshots, sync command, source lock data, marker checks, and upstream-relative link handling.
- [ ] Implement Markdown/GFM/raw-HTML handling, sanitization, local/legacy URL normalization, safe component mappings, and build-time math.
- [ ] Add focused fixtures for CRLF/LF, colons/apostrophes/Unicode, duplicate keys, empty bodies, unknown metadata, missing assets, unsafe HTML/URLs, imported fragments, code-copy text, math escaping, and heading IDs.

**Exit gate:** all 35 listed details and five top-level pages compile; all five excluded files remain excluded; no missing required import/asset or unresolved placeholder; gallery order and metadata match the accepted baseline. Clean ordinary builds require no content network fetches.

### Phase 3 — Recreate page templates and interactions (2–3 days)

**Depends on:** Phase 2 data/markup contracts.

- [ ] Implement home, gallery, and detail templates with shared header, footer, cards, links, status badges, and date presentation.
- [ ] Port the existing design values; preserve hero image selection, thumbnail fallbacks, default/article typography, text, and desktop card proportions.
- [ ] Replace nested links and malformed markup with semantic components while preserving card navigation and independently operable action links.
- [ ] Add small client components for theme, greeting, share/copy, and notification feedback. Handle clipboard denial/unavailability with a useful fallback; never show success on failure.
- [ ] Keep all page prose and required imported content in exported HTML. Give article images and controls accessible names without introducing unrelated UI.

**Exit gate:** every template and all special content fixtures render correctly. No copy-wrapper exceptions, hydration warnings, duplicate IDs, or content-loading races. Reading and normal link navigation work with JavaScript disabled.

### Phase 4 — Complete routing, links, and metadata (1–2 days)

**Depends on:** Phase 3 templates and Phase 2 route map.

- [ ] Generate static params for all galleries and listed details; enforce unknown-route behavior.
- [ ] Implement/test the root legacy-hash bridge and convert known internal content links. Preserve underscores and distinguish heading fragments from old page hashes.
- [ ] Verify back/forward, direct refresh, new-tab navigation, gallery return behavior, focus/scroll handling, and real 404 responses on the static host.
- [ ] Add per-page titles, descriptions, canonical and social metadata, static sitemap, robots configuration, and appropriate site icons. Use metadata fallbacks for home/galleries.
- [ ] Ensure share controls produce production canonical URLs and metadata never relies on a browser title mutation.

**Exit gate:** all 39 non-home legacy route aliases resolve correctly; all 40 canonical pages can be loaded directly; heading anchors work; unknown paths return 404; no accidental redirects/loops or unlisted pages in sitemap/output.

### Phase 5 — Responsive, accessible, and asset cleanup (2–3 days)

**Depends on:** accepted desktop parity from Phases 3–4.

- [ ] Replace fixed-width conflicts with the shared responsive shell/footer and tune cards, action groups, images, code, tables, and math at small widths.
- [ ] Add keyboard focus, skip navigation, active-section state, accessible control names/live feedback, reduced-motion handling, and touch-friendly hit areas.
- [ ] Build optimized image variants and choose the minimal font/icon assets. Preserve visual crops and image attribution; omit unused archives from the export.
- [ ] Test both themes for contrast and readable long text; verify the footer/toggle do not cover content or focused controls at 200% zoom and on small screens.
- [ ] Resolve the Agency image issue after verifying its source; keep factual prose corrections as distinct changes.

**Exit gate:** no page-wide horizontal overflow at the target widths; all controls remain reachable/readable; desktop differences are limited to accepted cleanup. Automated accessibility checks show no serious/critical findings on the fixture set, supplemented by manual keyboard and screen-reader smoke checks.

### Phase 6 — Regression and production-build qualification (2–3 days)

**Depends on:** Phases 2–5 complete.

- [ ] Crawl every exported route and local asset/link; validate status codes, page titles, headings, card order, route counts, metadata, and output exclusions.
- [ ] Run Playwright on the static output, not only `next dev`: Chromium, Firefox, and WebKit smoke checks, with detailed screenshots in one stable baseline engine.
- [ ] Exercise legacy links, unknown paths, reload, history, heading navigation, theme persistence/system fallback, blocked storage, denied clipboard, rapid navigation, and all imported game pages.
- [ ] Test a clean rebuild with content-network access disabled, and separately test sync failure, missing markers, missing snapshots, malformed metadata, and unsafe content. Required content failures must stop deployment.
- [ ] Compare multiple lab performance runs using the Phase 0 profile. Set and enforce route/bundle budgets based on measured output; verify parser/math code is absent from client bundles and no runtime Markdown/YAML/commit API requests remain.
- [ ] Review visual differences, font metrics, raw HTML captions, math, dates, and contact presentation explicitly. Record intentional differences in the migration notes.

**Exit gate:** the acceptance matrix below passes against the exact artifact intended for deployment. External link checking reports failures for review but transient third-party outages do not invalidate otherwise deterministic builds.

### Phase 7 — Deploy, verify, document, and retire legacy code (1–2 days)

**Depends on:** Phase 6 release artifact and known-good rollback artifact.

- [ ] Update the Pages workflow to install from the lockfile, fetch needed Git history, run validation/checks/tests/build, upload **only `out/`**, and deploy after successful qualification. Restrict production publishing to the intended branch/environment.
- [ ] Preserve the custom domain, expected base path, CNAME, and Pages static-asset handling. Keep build/test permissions minimal and grant deployment permissions only to the deployment job. Use current supported Actions versions at implementation time. Follow [GitHub's custom Pages workflow guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
- [ ] Stage the generated artifact in a non-production preview if available; exclude previews from indexing. Test the same static serving assumptions as Pages.
- [ ] Deploy the qualified artifact, then smoke-test home, each gallery, representative details, old hash links, a nested direct URL, a missing URL, images, theme, copy/share, and imported rules on the real domain.
- [ ] Document authoring, adding/reordering/unpublishing a page, updating external rules, image handling, local preview, checks, deployment, and rollback in README/authoring/deployment docs.
- [ ] Once production checks pass, remove the old entry point/router/styles and obsolete CDN dependencies from the active implementation. Keep recovery through Git and the archived release artifact; review unused files before removing them.
- [ ] Recheck after deployment propagation and one normal content edit. Assign an owner for dependency updates and periodic link/import checks.

**Exit gate:** the production site passes the same essential checks; a prose-only Markdown edit can be previewed and published without editing React; deployment/rollback are documented and tested. Approximate total effort: **12–19 focused engineering days**.

## 9. Release acceptance matrix

| Concern | Required evidence |
| --- | --- |
| Publication parity | Exactly 40 expected canonical content pages (plus intentional utility outputs such as 404/sitemap); all 35 detail records, five excluded sources, and gallery order accounted for. |
| Content parity | Headings, paragraphs, figures/captions, citations, exact copied code text, status overrides, dates, and four imported rule fragments compared against fixtures. No `undefined` or unresolved placeholders. |
| Visual parity | Desktop light/dark comparisons across all template types; differences reviewed rather than blindly accepting new snapshots. Stable greeting and pinned imports used for screenshot reproducibility. |
| Responsiveness | 320, 375/390, 768, and 1440 widths and 200% zoom; no page-wide overflow or obscured focus/content; intentional horizontal scrolling only inside bounded content. |
| Accessibility | Semantic landmarks and one page h1, valid card/link structure, labeled controls, keyboard operation, visible focus, status announcements, reduced motion, contrast checks, and manual screen-reader smoke checks. |
| Routing/SEO | All legacy aliases, new deep links, heading anchors, back/forward, direct reload, real 404, canonical/social tags, sitemap, and preview noindex verified. |
| Reliability | No uncaught exceptions/hydration errors in tested flows; rapid navigation cannot replace the current page with stale content; storage and clipboard failures degrade usefully. |
| Static architecture | Content readable without JS; normal builds use locked imports; no browser Markdown/YAML/commit API loading; no request-time Next.js feature required. |
| Performance | Record baseline and candidate medians over repeated comparable lab runs. Target LCP ≤2.5s and CLS ≤0.1 under the agreed test profile, with no material regression; use a documented TBT budget for lab interactivity. INP ≤200ms is a field target if sufficient real-user data exists, not something a single Lighthouse run proves. |
| Security/content safety | Unsafe HTML and URL fixtures rejected/removed, metadata escaped, remote inputs constrained, drafts excluded from output, dependencies reviewed, no credentials in browser output. |
| Deployment | Build/check failures block publishing; only the intended static artifact is deployed; custom domain, nested routes, assets, and rollback verified. |

Numeric performance targets above are proposed project gates, not measurements of the current site. Establish a realistic transferred-byte budget in Phase 0/1 and freeze it before optimization; do not claim every route will ship less JavaScript solely because it uses Next.js.

## 10. Risks, decisions, and rollback

| Risk/decision | Recommended treatment |
| --- | --- |
| Current look partly depends on fallback fonts and browser repair of invalid markup | Preserve intentional visual results, not malformed DOM; compare rendered baselines before changing typefaces or card hit areas. |
| Strict YAML/HTML handling changes old content interpretation | Migrate and fixture-test ambiguous metadata, captions, inline layouts, and TeX escaping before bulk rendering. |
| Automatically discovering files publishes old drafts | Generate routes exclusively from manifest membership. Keep unlisted content out of `public/`, sitemap, and client payloads. |
| Remote rules cease updating on every visit | Document explicit snapshot synchronization; prefer reproducible releases and visible updates to hidden upstream changes. |
| Full-history Git dates are changed by mechanical migration commits | Preserve pre-migration edit metadata and define when subsequent substantive edits supersede it. |
| Hash compatibility can only run in the browser | Retain the small root bridge indefinitely; emit canonical path links everywhere new. Test ordinary section anchors separately. |
| Framework overhead offsets content-loading savings | Restrict client boundaries, inspect actual bundles/prefetch, and use measured acceptance gates. |
| Static-hosting constraints are accidentally violated | Test `out/` on a plain static server early; do not substitute server redirects or an image optimizer that Pages cannot run. |
| Remote image availability or rights complicate localization | Initially retain known URLs with robust sizing/fallbacks; verify replacements and attribution separately. |
| A published regression requires rollback | Redeploy the exact last known-good artifact and restore its workflow if necessary; do not rely on rebuilding old code against mutable dependencies/imports. |

Before cutover, also prepare the legacy artifact to tolerate the new path URLs (for example, route-specific static compatibility stubs that send visitors to the equivalent legacy hash). Otherwise rolling back to the original single root document would break newly shared `/section/slug/` links. Test that recovery path during Phase 6. Keep the domain unchanged, retain the candidate and previous artifacts, and roll back for missing content/routes, broken core controls, unreadable mobile layout, or a material unexplained performance regression.

No hosting or framework decision needs to block this plan: static Next.js on existing Pages is the default. Revisit only if a concrete requirement demands request-time behavior. Remaining review items are the exact font baseline, any deliberate editorial corrections, external-content refresh cadence, and measured performance budgets. They can be resolved during the relevant phases without expanding the migration into a redesign.

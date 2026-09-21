# Content authoring

Keep writing ordinary Markdown in `content/<section>/<slug>.md`. YAML front matter holds the title, description, date or `raw_date`, cover/thumbnail, status, and optional repository/project/arXiv links. Publication and descending numeric order come exclusively from `content/_toc.yaml`. A file absent from that manifest is not included by the new content loader.

Use quoted strings for dates, arXiv identifiers, and ambiguous titles such as `"[This website]"`. The schema reports unknown fields and invalid values for published pages. `date` must be a real `YYYY-MM-DD` date; use `raw_date` for labels such as `Fall 2023`. Do not provide both. `link` is not an alias for `url`; the unlisted legacy Interventional Consistency file needs that field corrected before it could be published.

Run `npm run content:validate` after metadata or manifest changes, and `npm test` for migration compatibility checks. At this stopping point validation covers metadata, publication, cover/thumbnail paths, placeholder pairing, and snapshot integrity; rendering, body-link validation, and HTML sanitization remain to be implemented. The Next.js page is still a skeleton, not a content preview.

## Imported game rules

The four existing game pages retain their `markdown:` source and standalone `{markdown-content}` placeholder. `npm run content:sync` explicitly downloads the allowed `felixludos/Games` sources, resolves one commit SHA, and extracts content between the required begin/end markers. It downloads and validates every fragment before replacing the lock file. Network failures leave the previous lock and snapshots usable.

Review and commit the resulting `content/_imports/lock.json` and new Markdown snapshots. Normal validation/build-time loading verifies their hashes and makes no network requests. Old snapshots are retained until deliberately cleaned up; they are not copied into `public/`. Snapshots are upstream content and must pass the future sanitizer before rendering; this loader does not make arbitrary HTML safe.

## Historical edit dates

`content/_history.json` records the normalized source hashes and original Git dates for the metadata-only migration. Unchanged migrated files keep those historical dates; later changed files use local Git history, or explicit `updated` metadata. CI checks out full history. Without history, unknown dates are omitted rather than replaced with epoch dates.

The baseline fixture deliberately freezes the original 40 routes and article bodies. When publishing or editing content after the migration, update the parity test's expectations intentionally; do not blindly regenerate historical fixtures to hide changes.

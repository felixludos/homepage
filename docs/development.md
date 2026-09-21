# Local development

Use Node 24 (see `.nvmrc`) and npm. Install the exact dependency set with `npm ci`.

- `npm run dev`: prepare public assets and start the Next.js development server.
- `npm run build`: generate the static website in `out/`.
- `npm run preview`: serve `out/` at http://127.0.0.1:3000, including real 404 responses and directory URLs. Set `PORT` to use another local port.
- `npm run lint` and `npm run typecheck`: check application and tooling changes.
- `npm run baseline`: recreate the historical content fixture from the audited Git revision.

The original root HTML/JS/CSS and deployment workflow remain in place during migration. The new PR workflow only validates the candidate application. Do not publish `out/` until the roadmap's release checks have passed.

`public/assets/`, `public/fonts/`, `public/CNAME`, and `public/.nojekyll` are generated. Change source assets and rerun development/build preparation rather than editing generated copies. Article source and font archives are not part of the new public directory.

Tooling compatibility: `eslint-config-next@16.3.5` currently pulls React/import/accessibility plugins whose peer ranges stop at ESLint 9. ESLint 10 also failed with `contextOrFilename.getFilename is not a function`. ESLint 9.39.5 is pinned as a temporary compatibility exception despite its upstream end-of-support notice; revisit the whole lint toolchain together when these plugins support ESLint 10. The installed dependency audit reported no known vulnerabilities at setup time.

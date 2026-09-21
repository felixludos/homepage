import { cpSync, mkdirSync, writeFileSync } from 'node:fs';

// Keep legacy asset URLs working while the new app is developed alongside it.
mkdirSync('public', { recursive: true });
cpSync('assets', 'public/assets', { recursive: true });
cpSync('CNAME', 'public/CNAME');
writeFileSync('public/.nojekyll', '');
console.log('Prepared public assets. Content and font archives are not published.');

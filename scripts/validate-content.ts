import { getSiteContent } from '../lib/content/loader';

const content = getSiteContent();
console.log(
  `Validated ${content.routes.length} routes, ${content.posts.length} published posts, and ${content.posts.filter((post) => post.imported).length} locked imports.`,
);
console.log('Markdown rendering and body-link validation are not yet implemented.');

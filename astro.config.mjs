import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dfergs93.github.io',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Topic pages are MDX (src/content/topics, stage 3).
  integrations: [mdx()],
});

import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import node from '@astrojs/node';

export default defineConfig({
  // Pages are static by default; pages that set `prerender = false` run on the server.
  adapter: node({ mode: 'standalone' }),
  integrations: [vue({ appEntrypoint: '/src/app/entry.js' })],
  devToolbar: { enabled: false },
});

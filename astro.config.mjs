import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'server',
  adapter: vercel(),
  integrations: [vue({ appEntrypoint: '/src/app/entry.js' })],
  devToolbar: { enabled: false },
});

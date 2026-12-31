import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

/** 管理画面（Sveltia CMS）の本体を npm パッケージから public/admin/cms に写す。版は package-lock.json で固定 */
const sveltiaCms = {
  name: 'sveltia-cms',
  hooks: {
    'astro:config:setup': () => {
      const from = fileURLToPath(new URL('./node_modules/@sveltia/cms/dist/', import.meta.url));
      const to = fileURLToPath(new URL('./public/admin/cms/', import.meta.url));
      rmSync(to, { recursive: true, force: true });
      cpSync(from, to, { recursive: true, filter: (f) => !/\.(map|mjs)$/.test(f) });
    },
  },
};

export default defineConfig({ site: 'https://c0uki.com', integrations: [sveltiaCms] });

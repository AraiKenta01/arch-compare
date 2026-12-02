// @ts-check
import node from '@astrojs/node';
import react from '@astrojs/react';
import { defineConfig, envField } from 'astro/config';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  server: { port: 4321 },
  // 開発時のツールバーは画面の比較の邪魔になるので出さない。
  devToolbar: { enabled: false },
  env: {
    schema: {
      // ローカル専用の固定値(spec/README.md)。検証時は環境変数で差し替える。
      DATABASE_URL: envField.string({
        context: 'server',
        access: 'secret',
        default: 'postgres://conduit:conduit@localhost:5432/conduit',
      }),
    },
  },
});

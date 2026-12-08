import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Preloads the two Poppins weights used above the fold (400 body, 700 headline).
 * The font files are hashed by Vite, so their final names are only known at build time.
 */
function preloadCriticalFonts(): Plugin {
  const critical = /poppins-latin-(400|700)-normal-[\w-]+\.woff2$/;
  let base = '/';
  return {
    name: 'ysf:preload-critical-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const tags = Object.keys(ctx.bundle)
          .filter((file) => critical.test(file))
          .map((file) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              href: `${base}${file}`,
              as: 'font',
              type: 'font/woff2',
              crossorigin: '',
            },
            injectTo: 'head-prepend' as const,
          }));
        return { html, tags };
      },
    },
  };
}

export default defineConfig(() => {
  // Each page's title, description and link-preview tags are written into its own HTML file
  // after the build (scripts/prerender.mjs).
  return {
    // Folder the site is served from. "/" for a domain of its own; the GitHub Pages workflow
    // sets BASE_PATH=/ysfeurope/ because Pages serves the site under the repository name.
    base: process.env.BASE_PATH || '/',
    plugins: [react(), tailwindcss(), preloadCriticalFonts()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      target: 'es2022',
      // Fonts and images must stay separate files (cacheable, preloadable), never inlined.
      assetsInlineLimit: 0,
      rolldownOptions: {
        output: {
          codeSplitting: {
            // The content snapshot gets its own file: it changes with the content, the app
            // code with deploys, and each keeps its browser cache when only the other changes.
            groups: [{ name: 'content', test: /src[\\/]content[\\/]snapshot\.json/ }],
          },
        },
      },
    },
    server: { port: 5173 },
    preview: { port: 4173 },
  };
});

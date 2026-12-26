import { defineConfig } from 'vite';

// Static approval prototype only. Production uses headless WordPress + Next.js.
// History-API routing requires SPA fallback, which `vite dev` and `vite preview`
// provide. GitHub Pages builds use the /rd-essentials/ project subpath.
const pagesBase = process.env.GITHUB_PAGES ? '/rd-essentials/' : '/';

function pagesAssetBase() {
  return {
    name: 'rd-pages-asset-base',
    enforce: 'pre',
    transform(code, id) {
      if (pagesBase === '/' || !/\.(js|json|css)$/.test(id.split('?')[0]) || !code.includes('/assets/')) return null;
      const prefixed = code
        .replaceAll('"/assets/', `"${pagesBase}assets/`)
        .replaceAll("'/assets/", `'${pagesBase}assets/`)
        .replaceAll('url("/assets/', `url("${pagesBase}assets/`)
        .replaceAll("url('/assets/", `url('${pagesBase}assets/`)
        .replaceAll('url(/assets/', `url(${pagesBase}assets/`);
      return { code: prefixed, map: null };
    },
  };
}

export default defineConfig({
  base: pagesBase,
  plugins: [pagesAssetBase()],
  server: {
    port: 5173,
    strictPort: false,
    allowedHosts: ['light-islands-fetch.loca.lt', 'dark-organizations-physical-motorola.trycloudflare.com', '.trycloudflare.com'],
  },
  preview: {
    port: 4173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});

import { defineConfig } from 'vite';

// SITE_URL is the public address of the site (e.g. https://name.github.io/lily-exe/).
// GitHub Actions sets it automatically, so link previews (Open Graph) get absolute image URLs.
// Locally it may be empty — then the preview tags fall back to relative paths.
function siteUrlPlugin() {
  let url = (process.env.SITE_URL || '').trim();
  if (url && !url.endsWith('/')) url += '/';
  return {
    name: 'lily-site-url',
    transformIndexHtml(html) {
      let out = html.replaceAll('__SITE_URL__', url);
      if (!url) out = out.replace(/\s*<meta property="og:url" content="" \/>/, '');
      return out;
    },
  };
}

export default defineConfig({
  // relative asset paths: works on GitHub Pages project sites (/repo-name/), user sites and locally
  base: './',
  plugins: [siteUrlPlugin()],
  build: {
    target: ['es2020', 'safari14', 'chrome87', 'firefox78', 'edge88'],
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    sourcemap: false,
  },
  server: { host: true },
  preview: { host: true },
});

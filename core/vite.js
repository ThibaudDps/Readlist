// Réglages Vite communs : appli installable, ou démo en un seul fichier (--mode demo).
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** images : expression régulière des serveurs de couvertures à garder hors ligne. */
export const config = ({ changelog, logo, images, cacheName }) => ({ mode }) => {
  const boot = { name: 'boot-logo', transformIndexHtml: (html) => html.replace('<!--logo-->', logo) };
  const log = { name: 'changelog', generateBundle() { this.emitFile({ type: 'asset', fileName: 'changelog.json', source: JSON.stringify(changelog) }); } };
  const head = {
    name: 'app-head',
    transformIndexHtml: (html) => html.replace('</head>', `<link rel="icon" href="logo.svg"><link rel="apple-touch-icon" href="logo-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>
// iPhone : sans start_url, l'icône garde l'adresse courante, donc le code du groupe
// (l'appli installée ne partage pas son stockage avec Safari).
{const l=document.createElement('link');l.rel='manifest';l.href=/iPhone|iPad/.test(navigator.userAgent)?'manifest-ios.webmanifest':'manifest.webmanifest';document.head.append(l)}
</script></head>`),
  };
  return mode === 'demo' ? {
    plugins: [preact(), boot, viteSingleFile()], publicDir: false,
    build: { outDir: 'dist-demo', target: 'es2022', rollupOptions: { external: [/core\/backend\.js/] } },
  } : {
    base: './',
    plugins: [preact(), boot, head, log, VitePWA({
      manifest: false, injectRegister: false, registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest,json}'],
        globIgnores: ['changelog.json', '**/*cyrillic*', '**/*latin-ext*', '**/*vietnamese*', '**/*-extra-*'],
        runtimeCaching: [{
          urlPattern: images, handler: 'CacheFirst',
          options: { cacheName: cacheName, expiration: { maxEntries: 400, maxAgeSeconds: 60 * 86400, purgeOnQuotaError: true }, cacheableResponse: { statuses: [0, 200] } },
        }],
      },
    })],
    build: { target: 'es2022' },
  };
};

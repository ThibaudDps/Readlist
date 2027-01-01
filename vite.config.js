import { defineConfig } from 'vite';
import { config } from './core/vite.js';
import { CHANGELOG } from './src/changelog.js';
import { LOGO } from './src/logo.js';

export default defineConfig(config({ changelog: CHANGELOG, logo: LOGO, cacheName: 'readlist-couvertures', images: /^https:\/\/(covers\.openlibrary\.org|books\.google\.com)\// }));

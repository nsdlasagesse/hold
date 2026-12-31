/** Build settings. Relative paths let the app live in any folder of a site. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** The public address. A shared link needs it in full to show its picture. */
const SITE = 'https://pause-before-you-buy.github.io/';
const address: Plugin = { name: 'address', transformIndexHtml: (html) => html.replaceAll('%SITE%', SITE) };

/** Writes the list of built files into sw.js, so the whole app works offline. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const files = readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js' && f.name !== 'preview.png')
        .map((f) => join(f.parentPath, f.name).replaceAll('\\', '/').replace(/^.*?dist\//, ''));
      const hash = createHash('sha256');
      for (const f of files.sort()) hash.update(f).update(readFileSync(join('dist', f)));
      const sw = readFileSync('dist/sw.js', 'utf8')
        .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace("['__FILES__']", JSON.stringify(['./', ...files]));
      writeFileSync('dist/sw.js', sw);
    },
  };
}

export default defineConfig({ base: './', plugins: [address, offline()], build: { target: 'es2022' } });

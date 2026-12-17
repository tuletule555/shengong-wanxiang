import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import UnoCSS from 'unocss/vite';
import { fileURLToPath, URL } from 'node:url';

function publicAssetPaths(directory: string, prefix = ''): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? publicAssetPaths(join(directory, entry.name), prefix + entry.name + '/')
      : entry.isFile() ? [prefix + entry.name] : []
  );
}

function gameServiceWorker(): Plugin {
  return {
    name: 'game-service-worker',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const publicDir = fileURLToPath(new URL('./public/', import.meta.url));
        const worker = readFileSync(new URL('./src/pwa-worker.js', import.meta.url), 'utf8');
        const publicFiles = publicAssetPaths(publicDir).sort();
        const files = [...new Set(['index.html', ...Object.keys(bundle), ...publicFiles])].sort();
        const hash = createHash('sha256').update(worker).update(JSON.stringify(files))
          .update(readFileSync(new URL('./index.html', import.meta.url)));
        for (const path of publicFiles) hash.update(readFileSync(join(publicDir, path)));
        const release = hash.digest('hex').slice(0, 16);
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `const RELEASE_ID = ${JSON.stringify(release)};\nconst PRECACHE_FILES = ${JSON.stringify(files)};\n${worker}`
        });
      }
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [vue(), UnoCSS(), gameServiceWorker()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets-bundle',
    sourcemap: false
  }
});

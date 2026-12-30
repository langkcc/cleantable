import { build, defineConfig, type Plugin } from 'vite';

const rootDir = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(/\/$/, '');
const fromRoot = (relativePath: string): string => `${rootDir}/${relativePath}`;
const outDir = fromRoot('dist');

/**
 * After the popup build finishes, bundle the on-demand injected content script
 * as a standalone classic IIFE (`dist/scanner.js`) with zero import/export
 * statements so `chrome.scripting.executeScript({ files: ['scanner.js'] })`
 * can execute it directly.
 */
function scannerBundlePlugin(): Plugin {
  return {
    name: 'cleantable-scanner-bundle',
    apply: 'build',
    async closeBundle() {
      await build({
        configFile: false,
        root: rootDir,
        publicDir: false,
        logLevel: 'warn',
        build: {
          outDir,
          emptyOutDir: false,
          target: 'chrome110',
          minify: 'esbuild',
          lib: {
            entry: fromRoot('src/content/scanner.ts'),
            name: 'CleanTableScanner',
            formats: ['iife'],
            fileName: () => 'scanner.js',
          },
          rollupOptions: {
            output: {
              inlineDynamicImports: true,
            },
          },
        },
      });
    },
  };
}

/** Emit the popup entry as dist/popup.html (matching manifest action.default_popup). */
function popupHtmlRenamePlugin(): Plugin {
  return {
    name: 'cleantable-popup-html-rename',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const html = bundle['index.html'];
      if (html) {
        delete bundle['index.html'];
        html.fileName = 'popup.html';
        bundle['popup.html'] = html;
      }
    },
  };
}

export default defineConfig({
  root: fromRoot('src/popup'),
  publicDir: fromRoot('public'),
  base: './',
  plugins: [popupHtmlRenamePlugin(), scannerBundlePlugin()],
  build: {
    outDir,
    emptyOutDir: true,
    target: 'chrome110',
    rollupOptions: {
      input: fromRoot('src/popup/index.html'),
    },
  },
});

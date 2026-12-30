import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { build, type Plugin } from 'vite';

export const fingerprint = (file: string) =>
  createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 10);

/**
 * Builds the service worker after the site, because it holds the list of every finished file.
 * Voices stay off the list: they are saved per language.
 */
export function offline(worker: string): Plugin {
  let folder = '';
  let target: string | false | string[] | undefined;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      folder = join(config.root, config.build.outDir);
      target = config.build.target;
    },
    async closeBundle() {
      const files = readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((file) => statSync(join(folder, file)).isFile())
        .map((file) => relative(folder, join(folder, file)).split(sep).join('/'))
        .filter((file) => !file.startsWith('voice/'))
        .sort()
        .map((file) => [file, fingerprint(join(folder, file))]);
      await build({
        configFile: false,
        publicDir: false,
        logLevel: 'warn',
        define: { __FILES__: JSON.stringify(Object.fromEntries(files)) },
        build: {
          ...{ outDir: folder, emptyOutDir: false, target: target ?? false },
          rolldownOptions: {
            input: worker,
            // One plain script, which every browser with service workers understands. It keeps its
            // name, because the browser looks for a new version in that very file.
            output: { format: 'iife', entryFileNames: 'worker.js' },
          },
        },
      });
    },
  };
}

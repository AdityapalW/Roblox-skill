import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const result = await build({
  entryPoints: [resolve(directory, 'preview.ts')],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
  plugins: [{
    name: 'inline-review-assets',
    setup(builder) {
      builder.onResolve({filter: /\.(?:glb|jpg)\?url$/}, args => ({
        path: resolve(args.resolveDir, args.path.slice(0, -4)),
      }));
      builder.onResolve({filter: /\.html\?raw$/}, args => ({
        path: resolve(args.resolveDir, args.path.slice(0, -4)),
      }));
    },
  }],
  loader: {'.glb': 'dataurl', '.html': 'text', '.jpg': 'dataurl'},
});
const template = await readFile(resolve(directory, 'preview.html'), 'utf8');
const marker = '<script type="module" src="./preview.ts"></script>';
if (!template.includes(marker)) throw new Error('Preview script marker missing');
const code = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
await writeFile(resolve(directory, 'jobs-review.html'), template.replace(marker, () => '<script type="module">' + code + '</script>'));

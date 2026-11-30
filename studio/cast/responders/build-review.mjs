import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const result = await build({
  entryPoints: [resolve(dir,'preview.ts')],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
  plugins: [{
    name: 'inline-base',
    setup(builder) {
      builder.onResolve({filter:/\.glb\?url$/}, args => ({
        path: resolve(args.resolveDir,args.path.slice(0,-4)),
      }));
    },
  }],
  loader: {'.glb':'dataurl'},
});
const marker = '<script type="module" src="./preview.ts"></script>';
const code = result.outputFiles[0].text.replaceAll('</script','<\\/script');
for (const name of ['police-officer','firefighter']) {
  const template = await readFile(resolve(dir,name+'.html'),'utf8');
  if (!template.includes(marker)) throw new Error(`Missing script marker: ${name}`);
  await writeFile(resolve(dir,name+'-review.html'),template.replace(marker,() => '<script type="module">'+code+'</script>'));
}

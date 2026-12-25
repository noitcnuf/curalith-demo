/** node build.ts: puts the program into web/template.html and writes docs/index.html, one file with nothing to download.
 *  The page runs the same engine the tests run: only the types and the import lines are taken out.
 *  node build.ts --check: fails when docs/index.html is not what this source builds. */
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const at = (path: string) => new URL(path, import.meta.url);
const program = ['record', 'readings', 'engine', 'app'].map(name =>
  stripTypeScriptTypes(readFileSync(at(`src/${name}.ts`), 'utf8'))
    .replace(/^import [^;]*;\n/gm, '').replace(/^export (?=const|function)/gm, '').replace(/[ \t]+$/gm, '').trim()).join('\n\n');
if (/^(im|ex)port\b/m.test(program) || program.includes('</script')) throw new Error('the program cannot go into the page as it is');
const page = readFileSync(at('web/template.html'), 'utf8').replace('__PROGRAM__', () => program);
const target = at('docs/index.html');
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== page) { console.error('docs/index.html is not what this source builds; run: node build.ts'); process.exit(1); }
} else { writeFileSync(target, page); console.log(`docs/index.html ${Buffer.byteLength(page)} bytes`); }

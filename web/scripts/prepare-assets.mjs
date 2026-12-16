import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { zipSync } from 'fflate';

const root = resolve(import.meta.dirname, '../..');
const target = resolve(import.meta.dirname, '../public/assets');
await mkdir(target, { recursive: true });

for (const [source, destination] of [
  ['data/zips', 'benchmarks'],
  ['pages/static/imgs/logos', 'logos'],
]) {
  await cp(resolve(root, source), resolve(target, destination), { recursive: true, force: true });
}
await cp(resolve(root, 'leaderboard/runs.json'), resolve(target, 'leaderboard.json'));
await cp(resolve(root, 'mpvrp-cc-startup.zip'), resolve(target, 'mpvrp-cc-startup.zip'));
// The specification PDF is built with LuaLaTeX in docs/specification/ and committed.
await cp(resolve(root, 'docs/specification/main.pdf'), resolve(target, 'mpvrp-cc-specification.pdf'));
await rm(resolve(target, 'examples'), { recursive: true, force: true });

// Each download groups the official and zero-cost datasets in named folders.
for (const [kind, archive] of [
  ['instances', 'mpvrp-cc-instances.zip'],
  ['solutions', 'mpvrp-cc-reference-solutions.zip'],
]) {
  const files = {};
  for (const [variant, folder] of [['in', 'official'], ['out', 'zero-cost']]) {
    const directory = resolve(root, 'data', kind, variant);
    const names = (await readdir(directory)).filter(name => name.endsWith('.dat')).sort();
    if (names.length !== 100) throw new Error(`Expected 100 ${variant} ${kind}`);
    for (const name of names) {
      files[`${folder}/${name}`] = new Uint8Array(await readFile(resolve(directory, name)));
    }
  }
  await writeFile(resolve(target, 'benchmarks', archive), zipSync(files, { level: 6 }));
}

// Keep the established canvas visualizer as a full-screen static tool.
const visualizerTarget = resolve(import.meta.dirname, '../public/visualizer');
await mkdir(resolve(visualizerTarget, 'static/css'), { recursive: true });
await mkdir(resolve(visualizerTarget, 'static/js'), { recursive: true });
await cp(resolve(root, 'pages/visualisation.html'), resolve(visualizerTarget, 'index.html'));
for (const css of ['visualisation.css', 'app.css']) {
  await cp(resolve(root, 'pages/static/css', css), resolve(visualizerTarget, 'static/css', css));
}
await cp(resolve(root, 'pages/static/js/visualisation.js'), resolve(visualizerTarget, 'static/js/visualisation.js'));
await cp(resolve(root, 'data/examples'), resolve(import.meta.dirname, '../public/data/examples'), { recursive: true, force: true });
const references = JSON.parse(await readFile(resolve(root, 'data/reference_scores.v1.json'), 'utf8'));
const officialPairs = Object.fromEntries(references.entries.map(({ id, instance, solution }) => [id, { instance, solution }]));
if (Object.keys(officialPairs).length !== 100) throw new Error('Expected 100 official visualizer pairs');
await mkdir(resolve(target, 'instances'), { recursive: true });
await mkdir(resolve(target, 'solutions'), { recursive: true });
for (const { instance, solution } of Object.values(officialPairs)) {
  await cp(resolve(root, 'data/instances/in', instance), resolve(target, 'instances', instance));
  await cp(resolve(root, 'data/solutions/in', solution), resolve(target, 'solutions', solution));
}
await writeFile(resolve(visualizerTarget, 'instances.json'), JSON.stringify(officialPairs) + '\n');

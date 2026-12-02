import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardNodes, boardEdges } from '../src/data/boardLayout.js';
import { cards } from '../src/data/cards.js';
import { tombKnowledge } from '../src/data/tombKnowledge.js';
import { coreGames } from '../src/data/coreGames.js';
import { sacredNodes } from '../src/data/sacredChallenges.js';
import { feastDefinitions } from '../src/data/feasts.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
const source = walk(join(root, 'src'));
const visited = new Set();
function visit(file) {
  assert(existsSync(file), `Missing module: ${relative(root, file)}`);
  if (visited.has(file)) return;
  visited.add(file);
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/(?:import|export)\s+(?:[^;'"\n]*?\s+from\s+)?['"]([^'"]+)['"]/g)) {
    if (match[1].startsWith('.')) visit(resolve(dirname(file), match[1]));
  }
  // Runtime strings must remain relative; Vite handles public URLs in CSS.
  if (/\.(js|json)$/.test(file)) assert(!/(?<!\.)\/assets\//.test(text), `Root asset path: ${file}`);
  for (const match of text.matchAll(/(?:\.\/|\/)assets\/[^'"`<>\r\n]*?\.webp/g)) {
    if (match[0].includes('${')) continue;
    const asset = match[0].replace(/^\.?\//, '');
    assert(existsSync(join(root, 'public', asset)), `Missing asset: ${asset}`);
  }
}
visit(join(root, 'src/main.js'));
assert.deepEqual(source.filter(file => !visited.has(file)), [], 'Unreachable source files');
const ids = new Set(boardNodes.map(node => node.id));
assert.equal(ids.size, 34);
assert.equal(boardEdges.length, 35);
for (const edge of boardEdges) assert(ids.has(edge.from) && ids.has(edge.to), 'Broken map connection');
assert.equal(Object.keys(cards).length, 32);
assert.equal(Object.keys(tombKnowledge).length + Object.keys(coreGames).length, 13);
assert.equal(Object.keys(sacredNodes).length, 5);
assert.equal(Object.keys(feastDefinitions).length, 4);
console.log(`Release checks passed: ${visited.size} source files, 34 nodes, 35 edges, 32 cards, 13 tombs.`);

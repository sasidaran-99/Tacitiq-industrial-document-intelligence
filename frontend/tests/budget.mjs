import { readdirSync, statSync } from 'node:fs';
const dir = new URL('../dist/assets/', import.meta.url);
const sizes = readdirSync(dir)
  .filter((n) => n.endsWith('.js'))
  .map((n) => [n, statSync(new URL(n, dir)).size]);
const entry = sizes.find(([n]) => n.startsWith('index-'))?.[1];
const total = sizes.reduce((n, [, b]) => n + b, 0);
console.table(sizes);
console.log({ entry, total });
if (
  !entry ||
  entry > 200000 ||
  total > 1350000 ||
  sizes.some(([, b]) => b > 530000)
)
  throw Error('Production JavaScript exceeded the documented raw byte budget');

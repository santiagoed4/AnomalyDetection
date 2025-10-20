#!/usr/bin/env node
import { mkdir, cp } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('apps/frontend');
const target = resolve('dist');

await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });

console.log('Copied frontend assets to dist/.');
console.log('Open dist/index.html directly if you cannot access http://localhost.');
console.log('Use `npm run preview` to serve the static build when a local server is available.');

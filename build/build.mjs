// Builds the deployable site into _site/: copies the static files and pre-renders
// goals/<year>.md into HTML pages. Run with `npm run build`.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { buildGoalsPages, parseGoalsFile } from './goals.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');

// Only these are published. Anything else in the repo (backups, notes, sources) stays out.
const STATIC_FILES = ['index.html', 'styles.css', 'goals.css', 'scripts.js', 'CNAME', 'images'];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const file of STATIC_FILES) {
  await cp(join(root, file), join(out, file), { recursive: true });
}

const goalsDir = join(root, 'goals');
const files = (await readdir(goalsDir)).filter((name) => name.endsWith('.md'));
const posts = await Promise.all(
  files.map(async (name) => parseGoalsFile(name, await readFile(join(goalsDir, name), 'utf8'))),
);

for (const page of buildGoalsPages(posts, (markdown) => marked.parse(markdown))) {
  const target = join(out, page.path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, page.contents);
}

console.log(`Built ${posts.length} goals posts into ${out}`);

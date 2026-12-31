import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoalsPages,
  escapeHtml,
  excerpt,
  parseGoalsFile,
  renderPage,
  renderPrevNext,
  renderYearNav,
  sortPosts,
  yearPath,
} from './goals.mjs';

const post = (year, title = `Goals ${year}`, body = `Intro for ${year}.\n`) => ({ year, title, body });
const fakeMarkdown = (md) => `<p>${md.trim()}</p>`;

test('escapeHtml escapes markup and quotes', () => {
  assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
});

test('parseGoalsFile takes the year from the filename and the title from the first heading', () => {
  const parsed = parseGoalsFile('2026.md', '\n# 2026: Go-aling home\n\nIntro.\n\n## Last Year\'s Goals\n');
  assert.deepEqual(parsed, {
    year: 2026,
    title: '2026: Go-aling home',
    body: 'Intro.\n\n## Last Year\'s Goals\n',
  });
});

test('parseGoalsFile handles CRLF line endings and closing hashes', () => {
  const parsed = parseGoalsFile('2010.md', '# 2010 Resolutions #\r\n\r\nBody\r\n');
  assert.equal(parsed.title, '2010 Resolutions');
  assert.equal(parsed.body, 'Body\n');
});

test('parseGoalsFile rejects files not named <year>.md', () => {
  assert.throws(() => parseGoalsFile('goals-2026.md', '# T\n'), /must be named <year>\.md/);
  assert.throws(() => parseGoalsFile('26.md', '# T\n'), /must be named <year>\.md/);
});

test('parseGoalsFile requires a leading # title', () => {
  assert.throws(() => parseGoalsFile('2026.md', 'No heading here\n'), /must start with a "# Title"/);
  assert.throws(() => parseGoalsFile('2026.md', '## Subheading first\n'), /must start with a "# Title"/);
  assert.throws(() => parseGoalsFile('2026.md', ''), /must start with a "# Title"/);
});

test('sortPosts orders newest first without mutating its input', () => {
  const input = [post(2010), post(2026), post(2015)];
  assert.deepEqual(sortPosts(input).map((p) => p.year), [2026, 2015, 2010]);
  assert.deepEqual(input.map((p) => p.year), [2010, 2026, 2015]);
});

test('sortPosts rejects duplicate years', () => {
  assert.throws(() => sortPosts([post(2020), post(2020)]), /Duplicate goals post for 2020/);
});

test('excerpt uses the first prose paragraph as plain text', () => {
  const md = '![Boston](/images/x.jpg)\n\nIt was *quite* a [year](https://example.com), **really**.\n\n## Next\n';
  assert.equal(excerpt(md), 'It was quite a year, really.');
});

test('excerpt skips headings and lists', () => {
  assert.equal(excerpt('## Heading\n\n1. one\n2. two\n\n- bullet\n\nProse.\n'), 'Prose.');
  assert.equal(excerpt('## Only a heading\n'), '');
});

test('excerpt truncates at a word boundary with an ellipsis', () => {
  const text = 'word '.repeat(50);
  const result = excerpt(text, 23);
  assert.equal(result, 'word word word word…');
  assert.ok(result.length <= 23);
});

test('excerpt truncates a single long word', () => {
  assert.equal(excerpt('a'.repeat(30), 10), `${'a'.repeat(9)}…`);
});

test('renderYearNav links every year and marks the current one', () => {
  const html = renderYearNav(sortPosts([post(2025), post(2026, 'Home & "away"')]), 2025);
  assert.match(html, /<a href="\/goals\/2026\/" title="Home &amp; &quot;away&quot;">2026<\/a>/);
  assert.match(html, /<a href="\/goals\/2025\/" title="Goals 2025" aria-current="page">2025<\/a>/);
  assert.ok(html.indexOf('2026') < html.indexOf('2025'), 'newest first');
});

test('renderPrevNext links older and newer years', () => {
  const sorted = sortPosts([post(2024), post(2025), post(2026)]);
  const html = renderPrevNext(sorted, 2025);
  assert.match(html, /href="\/goals\/2024\/" rel="prev"><span class="pager-label">← 2024<\/span>/);
  assert.match(html, /href="\/goals\/2026\/" rel="next"><span class="pager-label">2026 →<\/span>/);
});

test('renderPrevNext omits links past either end', () => {
  const sorted = sortPosts([post(2024), post(2026)]);
  assert.doesNotMatch(renderPrevNext(sorted, 2026), /rel="next"/);
  assert.match(renderPrevNext(sorted, 2026), /rel="prev"/);
  assert.doesNotMatch(renderPrevNext(sorted, 2024), /rel="prev"/);
});

test('renderPrevNext rejects an unknown year', () => {
  assert.throws(() => renderPrevNext(sortPosts([post(2026)]), 1999), /No goals post for 1999/);
});

test('renderPage includes title, content, navigation and metadata', () => {
  const p = post(2026, 'Go-aling <home>', 'First paragraph here.\n');
  const html = renderPage({ post: p, sortedPosts: [p], contentHtml: '<p>Body</p>', canonicalPath: '/goals/2026/' });
  assert.match(html, /<title>Go-aling &lt;home&gt; — Jessica Janiuk&#39;s 2026 Goals<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/jessicajaniuk.com\/goals\/2026\/" \/>/);
  assert.match(html, /<meta name="description" content="First paragraph here." \/>/);
  assert.match(html, /<h1>Go-aling &lt;home&gt;<\/h1>/);
  assert.match(html, /<p>Body<\/p>/);
  assert.match(html, /class="year-nav"/);
  assert.match(html, /class="pager"/);
  assert.match(html, /href="\/styles.css"/);
});

test('renderPage includes the large share image and card tags', () => {
  const p = post(2026);
  const html = renderPage({ post: p, sortedPosts: [p], contentHtml: '', canonicalPath: '/goals/2026/' });
  assert.match(html, /<meta property="og:site_name" content="Jessica Janiuk" \/>/);
  assert.match(html, /<meta property="og:image" content="https:\/\/jessicajaniuk\.com\/images\/social-card\.jpg" \/>/);
  assert.match(html, /<meta property="og:image:width" content="1200" \/>/);
  assert.match(html, /<meta property="og:image:height" content="630" \/>/);
  assert.match(html, /<meta property="og:image:alt" content="[^"]+" \/>/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/);
});

test('renderPage falls back to a generic description', () => {
  const p = post(2026, 'T', '## Only headings\n');
  const html = renderPage({ post: p, sortedPosts: [p], contentHtml: '', canonicalPath: '/goals/2026/' });
  assert.match(html, /<meta name="description" content="Jessica Janiuk&#39;s goals for 2026." \/>/);
});

test('buildGoalsPages writes one page per year plus /goals/ showing the latest', () => {
  const pages = buildGoalsPages([post(2010), post(2026), post(2025)], fakeMarkdown);
  assert.deepEqual(pages.map((p) => p.path), [
    'goals/index.html',
    'goals/2026/index.html',
    'goals/2025/index.html',
    'goals/2010/index.html',
  ]);
  assert.equal(pages[0].contents, pages[1].contents);
  assert.match(pages[0].contents, /<p>Intro for 2026.<\/p>/);
  assert.match(pages[3].contents, /<p>Intro for 2010.<\/p>/);
  assert.match(pages[3].contents, /aria-current="page">2010</);
});

test('buildGoalsPages requires at least one post', () => {
  assert.throws(() => buildGoalsPages([], fakeMarkdown), /No goals posts found/);
});

test('yearPath builds the per-year URL', () => {
  assert.equal(yearPath(2026), '/goals/2026/');
});

// Pure logic for the /goals section: parsing Markdown sources and rendering pages.
// No file system access here, so everything is unit-testable; see build.mjs for I/O.

const SITE_URL = 'https://jessicajaniuk.com';
const FILENAME_RE = /^(\d{4})\.md$/;

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Parse one goals source file. The year comes from the filename (e.g. `2026.md`);
 * the title is the first `# ` heading, which is removed from the returned body.
 */
export function parseGoalsFile(filename, markdown) {
  const match = FILENAME_RE.exec(filename);
  if (!match) {
    throw new Error(`Goals file "${filename}" must be named <year>.md, e.g. 2026.md`);
  }
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const titleIndex = lines.findIndex((line) => line.trim() !== '');
  const titleMatch = titleIndex === -1 ? null : /^#\s+(.+?)\s*#*\s*$/.exec(lines[titleIndex]);
  if (!titleMatch) {
    throw new Error(`Goals file "${filename}" must start with a "# Title" heading`);
  }
  const body = lines.slice(titleIndex + 1).join('\n').trim() + '\n';
  return { year: Number(match[1]), title: titleMatch[1], body };
}

/** Newest first. Throws if two files claim the same year. */
export function sortPosts(posts) {
  const seen = new Set();
  for (const post of posts) {
    if (seen.has(post.year)) throw new Error(`Duplicate goals post for ${post.year}`);
    seen.add(post.year);
  }
  return [...posts].sort((a, b) => b.year - a.year);
}

/** Plain-text summary of the first paragraph, for meta descriptions. */
export function excerpt(markdown, maxLength = 160) {
  const paragraph = markdown
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !/^(#|!\[|\[!\[|\d+\.\s|-\s)/.test(block));
  if (!paragraph) return '';
  const text = paragraph
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, '')}…`;
}

export function yearPath(year) {
  return `/goals/${year}/`;
}

/** Links to every year, newest first, marking the one being viewed. */
export function renderYearNav(sortedPosts, currentYear) {
  const items = sortedPosts
    .map(({ year, title }) => {
      const current = year === currentYear ? ' aria-current="page"' : '';
      return `        <li><a href="${yearPath(year)}" title="${escapeHtml(title)}"${current}>${year}</a></li>`;
    })
    .join('\n');
  return `<nav class="year-nav" aria-label="Goals by year">
      <ol>
${items}
      </ol>
    </nav>`;
}

/** "Older" / "Newer" links relative to the current year; omits whichever doesn't exist. */
export function renderPrevNext(sortedPosts, currentYear) {
  const index = sortedPosts.findIndex((post) => post.year === currentYear);
  if (index === -1) throw new Error(`No goals post for ${currentYear}`);
  const newer = sortedPosts[index - 1];
  const older = sortedPosts[index + 1];
  const link = (post, rel, label) =>
    `<a class="pager-link pager-${rel}" href="${yearPath(post.year)}" rel="${rel}">` +
    `<span class="pager-label">${label}</span>` +
    `<span class="pager-title">${escapeHtml(post.title)}</span></a>`;
  const parts = [
    older ? link(older, 'prev', `← ${older.year}`) : '<span></span>',
    newer ? link(newer, 'next', `${newer.year} →`) : '<span></span>',
  ];
  return `<nav class="pager" aria-label="Older and newer goals">
      ${parts.join('\n      ')}
    </nav>`;
}

/** A complete HTML document for one year's goals post. */
export function renderPage({ post, sortedPosts, contentHtml, canonicalPath }) {
  const pageTitle = `${post.title} — Jessica Janiuk's ${post.year} Goals`;
  const description = excerpt(post.body) || `Jessica Janiuk's goals for ${post.year}.`;
  const url = `${SITE_URL}${canonicalPath}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <link rel="canonical" href="${url}" />
  <link rel="icon" href="/images/favicon.svg" type="image/svg+xml" />

  <meta property="og:type" content="article" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:site_name" content="Jessica Janiuk" />
  <meta property="og:image" content="${SITE_URL}/images/social-card.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Jessica Janiuk, @thePunderWoman" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="theme-color" content="#1e1a3a" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/styles.css" />
  <link rel="stylesheet" href="/goals.css" />
</head>
<body>
  <div class="container goals-container">

    <header class="goals-header">
      <a class="home-link" href="/">← Jessica Janiuk</a>
      <p class="section-label">Annual goals</p>
    </header>

    ${renderYearNav(sortedPosts, post.year)}

    <article class="goals-post">
      <p class="goals-year">${post.year}</p>
      <h1>${escapeHtml(post.title)}</h1>
${contentHtml.trim().replace(/^/gm, '      ')}
    </article>

    ${renderPrevNext(sortedPosts, post.year)}

    <footer>
      <p>Made with ☕ &amp; solder in the Bay Area</p>
    </footer>

  </div>
</body>
</html>
`;
}

/**
 * Every output file for the goals section: one page per year, plus /goals/
 * showing the most recent year. `renderMarkdown` turns a Markdown body into HTML.
 */
export function buildGoalsPages(posts, renderMarkdown) {
  const sortedPosts = sortPosts(posts);
  if (sortedPosts.length === 0) throw new Error('No goals posts found');
  const pages = sortedPosts.map((post) => ({
    path: `goals/${post.year}/index.html`,
    contents: renderPage({
      post,
      sortedPosts,
      contentHtml: renderMarkdown(post.body),
      canonicalPath: yearPath(post.year),
    }),
  }));
  const latest = pages[0];
  return [{ path: 'goals/index.html', contents: latest.contents }, ...pages];
}

# jessicajaniuk.com

A static site deployed to GitHub Pages by [.github/workflows/deploy.yml](.github/workflows/deploy.yml).

## Annual goals

Each year's goals post is a Markdown file in [goals/](goals/), named for the year it sets goals for
(`goals/2027.md`). CI pre-renders them to `/goals/<year>/`, and `/goals/` shows the newest year.

Start the file with the post title as a `#` heading, then follow the format of the recent posts:

```markdown
# 2027: A punny title

Intro paragraph.

## Last Year's Goals

*1. Goal name* - **Success**

How it went.

### Final Verdict on 2026 Goals

Summary.

## 2027 Goals

*1. New goal*

Why it matters.

## Closing thoughts

Sign-off.
```

Images go in `images/goals/` and are referenced as `/images/goals/<file>`.

## Local development

```sh
npm install
npm test          # unit tests
npm run coverage  # unit tests with coverage
npm run build     # writes the deployable site to _site/
python3 -m http.server -d _site   # preview at http://localhost:8000
```

Only the files listed in `STATIC_FILES` in [build/build.mjs](build/build.mjs) are deployed; add new
top-level assets there.

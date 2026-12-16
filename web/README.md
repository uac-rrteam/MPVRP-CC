# MPVRP-CC website

The public site is one Eleventy page rebuilt on [Eleventy Excellent](https://github.com/madrilene/eleventy-excellent) 4.9.1. It uses the starter's design tokens, Red Hat Display and Atkinson Hyperlegible fonts, CUBE CSS compositions, and PostCSS/Tailwind build pipeline. The demo blog and extra pages were removed. The upstream license is in `licenses/eleventy-excellent.md`. `src/pages/index.njk` holds the page structure, `src/_includes/copy/*.md` holds the Markdown text, and `src/assets/css/local/benchmark.css` customizes the starter. The existing canvas visualizer is copied from `../pages/` and remains available at `/visualizer/`.

```bash
npm ci
npm run dev
npm run build
```

`npm run build` writes `dist/`. For GitHub Pages at the project path, run `PAGES_BASE=/MPVRP-CC/ npm run build`. The build prepares public assets and two download archives: an instances ZIP and a reference-solutions ZIP. Each archive contains `official/` and `zero-cost/` folders with 100 files apiece. It also renders the leaderboard from `../leaderboard/runs.json` with the same ranking function used by the scorer checks. `src/_data/site.js` sets the public links and Pages base path.

Set `PROBLEM_PDF_URL` to the published Google Drive PDF containing the problem statement and submission instructions. Until it is set, the card links to the repository's problem definition and provides a separate submission-guide link. Set `UTILITIES_REPOSITORY_URL` to the dedicated startup-kit repository; until then, Utilities links to this repository, which contains the Python kit. The two deployment workflows read these values from GitHub Actions repository variables with the same names.

The official scorer remains TypeScript in `src/scoring/` and `scripts/`. Run `npm run check:references` after scorer or benchmark changes and `npm run check:leaderboard` after ranking changes. The scoring contract is in `../docs/scoring-v1.md`.

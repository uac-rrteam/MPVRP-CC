# MPVRP-CC

A research benchmark for **multi-product vehicle routing with changeover costs**. The one-page site is rebuilt on [Eleventy Excellent](https://github.com/madrilene/eleventy-excellent) with Markdown content and is published by GitHub Pages. GitHub Actions checks pull-request submissions and publishes accepted leaderboard results. No running server or Notion database is required.

## Benchmark and scoring

`data/instances/in/` contains the 100 official instances with changeover costs; `data/instances/out/` contains matched zero-cost variants. Reference solutions are in `data/solutions/in/` and `data/solutions/out/`. Downloadable benchmark ZIPs are in `data/zips/`. The official scorer uses the 100 `in/` instances and frozen reference objectives in `data/reference_scores.v1.json`.

A feasible solution is scored by its recomputed distance plus changeover cost. Each official instance receives a percentage gap from its reference. Complete runs (100 feasible solutions) are ranked by mean gap. Partial runs appear in a separate table, ordered by feasible count and then mean gap. Each team's best run sets its rank; the site can also display its latest run. See [scoring rules](docs/scoring-v1.md), [problem statement](docs/problem.md), [instance format](docs/instance_format.md), and [solution format](docs/solution_format.md).

## Site development

Requires Node.js 24 and npm.

```bash
cd web
npm ci
npm run dev
```

`npm run build` produces `web/dist/`. For the project Pages URL, build with `PAGES_BASE=/MPVRP-CC/ npm run build`. The visualizer is a standalone static page at `/visualizer/` within the Pages base path. Entering an official instance number (1–100) loads its network and paired reference solution; a visitor can then upload their own solution. `web/scripts/prepare-assets.mjs` copies visualizer files, benchmark data, and the startup kit into generated public assets, and creates downloadable ZIPs of the reference solutions. Commit source assets when updating the site; do not edit `web/public/` directly.

Set `PROBLEM_PDF_URL` to the published Google Drive PDF containing the problem statement and submission instructions, and `UTILITIES_REPOSITORY_URL` to the startup-kit GitHub repository. Until those URLs are supplied, the site links to the existing repository documentation and source tools. The Python startup ZIP remains in the repository.

## Submissions and publication

Read [SUBMITTING.md](SUBMITTING.md) to create a pull request containing only `submission.json` and `solutions.zip` under `submissions/GITHUB_LOGIN/RUN_ID/`. The read-only `score-submission.yml` workflow checks it using trusted code from the base branch and uploads a JSON report. A maintainer reviews the result, then runs the **Publish accepted submission** workflow with the pull request number. That workflow rechecks the submission, appends a public run to `leaderboard/runs.json`, commits it to `main`, builds the site, and deploys it. Submitted ZIPs remain in the pull request branch and are not copied to Pages.

To check the official references and leaderboard locally:

```bash
cd web
npm run check:references
npm run check:leaderboard
npm run build
```

Repository maintainers must select **GitHub Actions** as the Pages build source in repository settings. The `deploy.yml` workflow builds and deploys on pushes to `main`. A custom-domain root deployment requires changing `PAGES_BASE` in both deployment workflows to `/`.

## Local Python tools

`src/mpvrp/` and `src/tools/` are local participant and benchmark tools, separate from the site. They are also packaged in `mpvrp-cc-startup.zip`. Python 3.12 and `uv sync` install their dependencies. The Python checker is a local convenience; the TypeScript GitHub Action is authoritative for public submissions.

## Repository map

- `web/`: Eleventy site, TypeScript scorer, asset preparation scripts.
- `images/plots/`: example instance and solution plots selected by `images/selected_solution_images.txt`.
- `data/`: benchmark instances, reference solutions and objectives, download ZIPs.
- `leaderboard/runs.json`: versioned public accepted-run history.
- `.github/workflows/`: read-only PR scoring, trusted publication, and Pages deployment.
- `src/`: local Python startup tools.
- `MIGRATION_PLAN.md`: migration decisions and progress.

## License

- **Code** (Python tools, TypeScript scorer, website code, workflows): [Apache License 2.0](LICENSE).
- **Data and content** (instances, reference solutions, documentation, website text and figures): [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE-DATA). Please credit the work as described in the "How to cite" section of the [website](https://uac-rrteam.github.io/MPVRP-CC).
- Institution logos remain the property of their owners. Fonts and other third-party components keep their own licences; see [`web/licenses/`](web/licenses/).

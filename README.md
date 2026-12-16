# MPVRP-CC: the Multi-Product Vehicle Routing Problem with Changeover Costs

[![Website](https://img.shields.io/badge/website-uac--rrteam.github.io%2FMPVRP--CC-4467dd)](https://uac-rrteam.github.io/MPVRP-CC)
[![Code: Apache 2.0](https://img.shields.io/badge/code-Apache%202.0-blue)](LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey)](LICENSE-DATA)

The **MPVRP-CC** is a vehicle routing problem in which a shared, heterogeneous fleet delivers several products from capacity-limited depots to customers. A vehicle may perform several trips during its schedule, and every time it loads it pays a **changeover cost** that depends on the product it carried before. This repository contains the problem definition, a benchmark of **100 instances** with reference solutions, Python tools to generate instances and check solutions, a browser-based route visualiser, and the code of the public leaderboard.

Website: **<https://uac-rrteam.github.io/MPVRP-CC>**

![The route visualiser replaying the reference solution of instance 3](images/visualizer.jpg)

*The [route visualiser](https://uac-rrteam.github.io/MPVRP-CC/visualizer/) replaying the reference solution of instance 3: vehicle routes, depot stocks and mini-trips, step by step.*

## The problem

The network has four kinds of resources:

- **vehicles**, each with a capacity, a home garage and an initial product configuration;
- **garages**, where vehicles start and end their schedules;
- **depots**, which store products with limited stock;
- **stations** (customers), each with a demand for one or more products.

A vehicle leaves its garage, performs a sequence of **mini-trips**, and returns to the same garage. A mini-trip is one loading of a single product at a depot, followed by one or more deliveries. Every loading pays a cost from a **directed changeover matrix** indexed by the previous and the new product, including the first loading of the day. A station's demand may be **split** between several vehicles, but a vehicle serves each station at most once per product.

The objective is to minimise the total travel distance plus the total changeover cost, while meeting every demand exactly without exceeding depot stocks or vehicle capacities.

The full specification (problem statement, benchmark instances, file formats and evaluation) is in [**the MPVRP-CC specification (PDF)**](docs/specification/main.pdf), built from [`docs/specification/`](docs/specification/). The same content is also available as Markdown in [`docs/problem.md`](docs/problem.md), [`docs/instance_format.md`](docs/instance_format.md) and [`docs/solution_format.md`](docs/solution_format.md). The mathematical model is in [`docs/lp_model.tex`](docs/lp_model.tex).

## The benchmark

The 100 instances were produced by our instance generator and vary in size and structure:

| Dimension | Range |
| --- | --- |
| Customers (stations) | 3 – 50 |
| Vehicles | 1 – 10 |
| Depots | 1 – 8 |
| Products | 2 – 6 |
| Garages | 1 – 5 |
| Requests (positive customer–product demands) | 5 – 265 |

Five generation factors control the character of each instance:

| Factor | Levels (number of instances) |
| --- | --- |
| Changeover cost | Normal (34), Mixed (33), High (33) |
| Fleet capacity | Low (23), Medium (23), Large (23), Mixed (31) |
| Demand | Low (19), Medium (30), High (26), Mixed (25) |
| Depot stock | Low (28), Medium (24), High (25), Mixed (23) |
| Topology | Uniform (37), Clustered (24), Corridor (39) |

Each instance exists in two versions with the same fleet, locations, stocks and demands:

| Folder | Content |
| --- | --- |
| `data/instances/in/` | the 100 **official** instances, with changeover costs |
| `data/instances/out/` | the matching **zero-cost** instances, for comparison |
| `data/solutions/in/`, `data/solutions/out/` | a feasible **reference solution** for every instance (not proven optimal) |
| `data/reference_scores.v1.json` | the frozen reference objectives used for scoring |
| `data/zips/` | the downloadable archives |

File formats: [instances](docs/instance_format.md) · [solutions](docs/solution_format.md).

## Tools

The Python tools need Python 3.12 and [uv](https://docs.astral.sh/uv/). Clone the repository, then install the dependencies:

```bash
git clone https://github.com/uac-rrteam/MPVRP-CC.git
cd MPVRP-CC
uv sync
```

**Check a solution.** The checker verifies routes, loads, stocks, capacities, demands and services, and recomputes the cost without trusting the values written in the file:

```bash
uv run python -m tools.check_solution \
  --instance-path data/instances/in/MPVRP_001_s36_d8_p3.dat \
  --solution-path data/solutions/in/Sol_001_s36_d8_p3.dat
```

**Generate an instance** with a chosen number of vehicles (`-v`), depots (`-d`), garages (`-g`), stations (`-s`) and products (`-p`). Run with `--help` for the generation levels:

```bash
uv run python -m tools.instances.generate -v 3 -d 2 -g 1 -s 10 -p 2 --seed 42 -o my-instances
```

**Plot an instance** as a PNG:

```bash
uv run python -m tools.plot --scenario 1 --inst 003 --output instance_003.png
```

**Visualise in the browser.** The [route visualiser](https://uac-rrteam.github.io/MPVRP-CC/visualizer/) loads any official instance with its reference solution, and accepts your own solution files.

## Leaderboard and submissions

Submissions are scored on the 100 official instances. For each feasible solution, the scorer computes the percentage gap of its cost from the reference; a lower mean gap is better. Runs that solve all 100 instances are ranked in the *complete* table, the others in the *partial* table. The rules are in [`docs/scoring-v1.md`](docs/scoring-v1.md).

To take part, open a pull request as described in [`SUBMITTING.md`](SUBMITTING.md). A GitHub Actions workflow checks the submission with trusted code, and maintainers publish accepted runs to the leaderboard on the website.

## Research work

- R. Behoundja, R. Houndji, J.-E. Codo, G. Adohounblessi, F. Folly and M.-A. Akouete (2026, Aug.). *A MILP Framework for Multi-Product Vehicle Routing Problem with Changeover Costs*. Research poster, Deep Learning Indaba, Lagos, Nigeria. [PDF](https://rosasbehoundja.github.io/assets/media/pdfs/DLI2026_X_MPVRP-CC.pdf)
- R. Behoundja and R. Houndji (2026). *Exact and hybrid methods to solve the multi-product vehicle routing problem with changeover costs*. Bachelor's thesis, Institut de Formation et de Recherche en Informatique, Université d'Abomey-Calavi. [PDF](https://drive.google.com/file/d/1jv42BepCdC1Rve_ceZQTBvj8YgkfQ1c7/view?usp=sharing)

## How to cite

If you use the MPVRP-CC, its instances or its tools, please cite the website and the related research work:

```bibtex
@misc{houndji2026mpvrpcc,
  author       = {Houndji, R. and Behoundja, R.},
  title        = {{MPVRP-CC}: The Multi-Product Vehicle Routing Problem with Changeover Costs},
  howpublished = {Benchmark website},
  year         = {2026},
  url          = {https://uac-rrteam.github.io/MPVRP-CC}
}

@misc{houndji2026milp,
  author       = {Houndji, R. and Behoundja, R. and Codo, J.-E. and Adohounblessi, G. and Folly, F. and Akouete, M.-A.},
  title        = {A {MILP} Framework for Multi-Product Vehicle Routing Problem with Changeover Costs},
  howpublished = {Poster, Deep Learning Indaba},
  address      = {Lagos, Nigeria},
  month        = aug,
  year         = {2026},
  url          = {https://rosasbehoundja.github.io/assets/media/pdfs/DLI2026_X_MPVRP-CC.pdf}
}

@thesis{behoundja2026thesis,
  author      = {Behoundja, R. and Houndji, R.},
  title       = {Exact and hybrid methods to solve the multi-product vehicle routing problem with changeover costs},
  type        = {Bachelor's thesis},
  institution = {Institut de Formation et de Recherche en Informatique, Universit{\'e} d'Abomey-Calavi},
  year        = {2026},
  url         = {https://drive.google.com/file/d/1jv42BepCdC1Rve_ceZQTBvj8YgkfQ1c7/view?usp=sharing}
}
```

## Team and contact

The MPVRP-CC is maintained by [Ratheil Houndji](https://ratheil.info/) and [Rosas Behoundja](https://rosasbehoundja.github.io/) of the [RR team](https://uac-rrteam.github.io/), at IFRI, Université d'Abomey-Calavi. We welcome questions, corrections and collaboration with research teams and industrial partners, for example on a real-world case study.

- Ratheil Houndji: vratheilhoundji@gmail.com
- Rosas Behoundja: perrierosas@gmail.com

## Repository structure

| Path | Content |
| --- | --- |
| `docs/` | specification (`docs/specification/`), problem statement, model, file formats and scoring rules |
| `data/` | instances, reference solutions, reference objectives, download archives |
| `src/mpvrp/` | instance and solution parsing, solution checker |
| `src/tools/` | instance generator, plotting, changeover scenarios, checker command |
| `pages/` | standalone route visualiser |
| `web/` | Eleventy website, TypeScript scorer, asset preparation scripts |
| `leaderboard/runs.json` | history of accepted public runs |
| `images/` | plots and screenshots |
| `.github/workflows/` | submission scoring, publication and website deployment |

## Website development

The website needs Node.js 24 and npm:

```bash
cd web
npm ci
npm run dev      # local server at http://localhost:8080/
npm run build    # production build in web/dist/
```

For the GitHub Pages project URL, build with `PAGES_BASE=/MPVRP-CC/ npm run build`. `web/scripts/prepare-assets.mjs` copies the visualiser, the benchmark data and the startup kit into generated public assets and builds the download archives; edit the sources, not `web/public/`. The page content is in `web/src/pages/index.njk`.

Optional build variables: `PROBLEM_PDF_URL` (another location for the specification PDF, which the site otherwise serves from `docs/specification/main.pdf`) and `UTILITIES_REPOSITORY_URL` (separate startup-kit repository). Without them, the site links to the documents and tools in this repository.

To check the references and the leaderboard locally:

```bash
cd web
npm run check:references
npm run check:leaderboard
```

Deployment: select **GitHub Actions** as the Pages source in the repository settings. `deploy.yml` builds and deploys on every push to `main`. A custom domain at the root requires setting `PAGES_BASE` to `/` in both deployment workflows.

## License

- **Code** (Python tools, TypeScript scorer, website code, workflows): [Apache License 2.0](LICENSE).
- **Data and content** (instances, reference solutions, documentation, website text and figures): [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE-DATA). Please credit the work as described in [How to cite](#how-to-cite).
- Institution logos remain the property of their owners. Fonts and other third-party components keep their own licences; see [`web/licenses/`](web/licenses/).

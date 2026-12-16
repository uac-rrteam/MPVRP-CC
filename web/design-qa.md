# Design QA

The latest implementation is captured in `design-qa/implementation-desktop.png`, `design-qa/implementation-mobile.png`, and `design-qa/implementation-full.png`. The source and comparison screenshots in that directory document the earlier Eleventy Excellent migration; they predate the truck hero and download-card changes.

- The welcome hero uses `truck.jpeg` with a dark overlay so its white heading remains readable. The wave leads into the centered page content.
- The resources form a two-by-two grid on desktop and stack on mobile. The single Download data card links to separate instances and reference-solutions ZIPs. Each ZIP contains 100 official and 100 zero-cost `.dat` files.
- The Visualisation tool card has no plot thumbnail or preview dialog. Its link still opens the standalone visualizer.
- The leaderboard, team, and footer remain below the resources.

The `npm run build` check passed. The combined ZIPs were inspected for file counts and folder names. Desktop and mobile browser views were inspected at `http://localhost:8082/`.

The published Google Drive problem-statement PDF and dedicated Utilities repository URL still need to be supplied through `PROBLEM_PDF_URL` and `UTILITIES_REPOSITORY_URL`.

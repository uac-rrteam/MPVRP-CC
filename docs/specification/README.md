# MPVRP-CC specification

`main.pdf` is the reference document of the MPVRP-CC: problem statement, benchmark instances, instance and solution file formats, and evaluation. It uses the RR team document template (`rrteam-document.sty`, Roboto Slab fonts, institution logos).

Build it with LuaLaTeX from this folder:

```bash
latexmk -lualatex -interaction=nonstopmode main.tex
```

On Overleaf, upload this folder, set **Main document** to `main.tex` and **Compiler** to **LuaLaTeX**.

The table of Appendix A (`instances-table.tex`) is generated from `data/instances/in/manifest.csv`. Regenerate it when the benchmark changes:

```bash
python make_instances_table.py
```

The figure `figures/example-schedules.png` is Figure 2.1 of the bachelor's thesis.

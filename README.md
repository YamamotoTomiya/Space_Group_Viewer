# The 230 Space Groups in 3D

An interactive, static web page that shows the symmetry elements, equivalent positions and example crystal structures of all 230 crystallographic space groups, in the unit cell and in 3D. The interface is available in English and Japanese.

**Live site:** [English](https://yamamototomiya.github.io/Space_Group_Viewer/?lang=en) · [日本語](https://yamamototomiya.github.io/Space_Group_Viewer/?lang=ja)

It was inspired by [The 32 Crystal Classes in 3D](https://crystalsymmetry.github.io/morphology/) by Frank Hoffmann, which covers crystal habits and point groups, and is meant as its counterpart for crystal structures and space groups. The code and design are an independent implementation.

## Features

- **Space-group basics** — the start page carries a short lesson in ten steps: what a space group is, how a symbol is built, the lattice letters, the crystal systems and their symmetry directions, the symbols of axes and planes, short symbols and point groups, Wyckoff positions and their degrees of freedom, t- and k-subgroups, and a practice round that asks for the crystal system and lattice of random symbols. Each step is shown in the 3D view with real structures — a rotation or glide of rock salt, quartz or diamond is played as an animation, the parts of a symbol show their own elements, and the inversion of diamond or the centring shift of copper is played again on zinc blende or Cu₃Au, where it no longer maps the crystal onto itself.
- **A gallery of 50 real crystal structures** — the start page opens on rock salt in the 3D view, above a row of cards with a small 3D picture of every structure: diamond, α-quartz, rutile, perovskite, calcite, garnet, urea and others. Clicking the *Real structures* tab a second time opens all 50 as a grid, and the page title leads back to the start.
- **All 230 space groups** — pick one from the crystal-system tabs (grouped by point group), search by number or symbol (`62`, `Pnma`, `P21/c`, `D2h`), or step through with the ← → keys.
- **Symmetry elements in 3D** — rotation axes, screw axes (dashed), rotoinversion axes, mirror planes, glide planes (dashed edge, with an arrow for the glide vector) and inversion centres. Each kind can be switched on and off, labelled, and viewed along the axis or edge-on.
- **General and special positions** — move a test atom with the x, y, z sliders and all equivalent positions follow; on a symmetry element the copies merge. A table lists the Wyckoff positions of the group with multiplicity, site symmetry, coordinates and degrees of freedom; clicking one puts the test atom there, and only its free coordinates can be moved. For real structures, the atom table marks the free coordinates and counts the free parameters of the structure (lattice constants + coordinates).
- **Subgroups and supergroups** — every group lists its maximal t-subgroups (same translations, lower point group) and maximal non-isomorphic k-subgroups (same point group; IIa: centring lost, IIb: larger cell) with index, number of conjugates and the cell of the subgroup, and its minimal supergroups. ◐ shows the symmetry elements of a t- or IIa-subgroup in the 3D view in place of those of the group.
- **Animated symmetry operations** — click an operation (or the ▶ of a symmetry element) and a copy of the structure is carried continuously onto the original by the screw motion, reflection, inversion and so on. The lattice translations a, b, c can be played as well.
- **Supercells** — the *Cells* menu shows a block of 2×2×2, 3×3×3, 1×1×3 or 3×3×1 unit cells, with the structure and the symmetry elements repeated in every cell. An operation then carries the whole block onto itself: a screw axis visibly turns the crystal and moves it on by a fraction of a cell, a lattice translation shifts it by one cell. A played element is taken from the middle of the block.
- **Reading the symbol** — every symbol is taken apart: the lattice letter, and for each symmetry direction the axis along it and the plane perpendicular to it, with their screw and glide shifts and the other elements that share the direction. Clicking a direction shows only its elements in 3D, seen along it or with its planes edge-on. The panel also derives the short symbol, the point group and the meaning of the Schoenflies symbol.
- **Notation guide** — the *Notation* button explains how space-group symbols are written: the lattice letters P, A, B, C, I, F and R (with drawings, and why R occurs only in the trigonal system), the 14 Bravais lattices, the symmetry directions of each crystal system, the symbols of the symmetry elements, full and short symbols, which element a symbol names, reading the point group, and Schoenflies symbols.
- **Projections** — 2D diagrams along a, b and c with symbols modelled on *International Tables for Crystallography*, Vol. A (ITA), including heights and handedness.
- **Quiz** — identify the space group of a pattern whose symmetry elements are hidden.
- Light and dark themes; works on phones.

## Language

The page opens in Japanese for browsers set to Japanese and in English for everyone else. The switch in the header changes the language and remembers the choice. A link can also fix the language with a URL parameter:

| Link | Language |
| --- | --- |
| `index.html?lang=en` | English |
| `index.html?lang=ja` | Japanese |

The parameter can be combined with a space group or example, for instance `?lang=en#62` or `?lang=en#227/diamond`.

## Run locally

Open `index.html` in a browser. There is no build step and the page makes no network requests. To serve it instead:

```sh
python3 -m http.server 8000   # then open http://localhost:8000/
```

On a remote machine (SSH), forward the port first — in VS Code, *Ports → Forward a Port → 8000* — and open http://localhost:8000/ in the local browser.

## Host your own copy on GitHub Pages

1. Fork this repository, or push a copy of it to a repository of your own.
2. In that repository, open **Settings → Pages → Build and deployment**, choose *Deploy from a branch*, and select branch `main` and folder `/ (root)`.
3. After a few minutes the site is available at `https://<user>.github.io/<repository>/`.

All paths are relative, so the repository can have any name.

The scripts and the stylesheet are loaded with a version parameter (`?v=…` in `index.html`). Bump it whenever any of these files change: GitHub Pages lets browsers cache files for ten minutes, and without a new version number a browser may combine a new page with old scripts or the other way round. Should the page still meet older scripts, it reloads itself once and otherwise asks for a reload.

## Layout

| Path | Contents |
| --- | --- |
| `index.html`, `css/style.css` | The page and its styles |
| `js/core.js` | Space-group computations: analysis of the operations, derivation of the symmetry elements, orbits, site symmetry, Wyckoff-position identification |
| `js/viewer.js` | 3D view, animation and the gallery thumbnails (three.js) |
| `js/diagram.js` | 2D projection (SVG) |
| `js/app.js`, `js/i18n.js` | Interface logic; English and Japanese strings |
| `js/notation.js` | Reading Hermann–Mauguin symbols: the parts of a symbol and their directions, lattice drawings, and the notation guide (English and Japanese) |
| `js/learn.js` | The lesson on the start page (English and Japanese) |
| `js/examples.js` | Example crystal structures |
| `data/spacegroups.js` | Symmetry operations, symbols and Wyckoff positions of the 230 space groups (generated) |
| `data/subgroups.js` | Maximal t- and k-subgroups of the 230 space groups (generated) |
| `tools/build_data.py`, `tools/build_subgroups.py` | Generators for the two files above |
| `vendor/three.min.js` | three.js r149 |

## About the data

- **Settings.** Every group is shown in the standard setting of ITA: unique axis b for monoclinic groups, origin choice 2 where two origins exist, and hexagonal axes for rhombohedral groups. Other settings are not available.
- **Sources.** Symmetry operations and symbols come from the Hall-symbol database of [spglib](https://spglib.readthedocs.io/), and Wyckoff positions from the tables of [PyXtal](https://github.com/MaterSim/PyXtal). The generator cross-checks the two: the general positions must agree, and the orbit of every special position must have the listed multiplicity.
- **Subgroups.** `tools/build_subgroups.py` derives the maximal subgroups from the operations in `data/spacegroups.js`: t-subgroups from the maximal subgroups of the point group, k-subgroups from the maximal invariant sublattices (index 2, 3, 4, 8 and 9 are searched) and every consistent choice of translation parts. Subgroups conjugate under the group form one entry. spglib names the type of each and gives the basis and origin of its cell, and the generator checks that the operations, written in that basis and origin, are exactly those of the type in the setting used here. Isomorphic subgroups (type IIc) are not listed.
- **Computed in the browser.** The positions of the symmetry elements, their screw and glide components, the glide-plane names (a, b, c, n, d, e, g) and the site symmetries are derived from the operations at run time.
- **Example structures.** Lattice parameters and atomic coordinates are rounded literature values, checked so that bond lengths and coordination numbers match the known ones. Use the original papers or a structure database when exact values matter.
- **Lattice parameters of the general view** are arbitrary values that satisfy the constraints of the crystal system.

## Limitations

- Groups with very many symmetry elements (mostly cubic ones) start with only some kinds of element shown, and real structures in such groups — including rock salt on the start page — start with none. The toolbar, or the badge in the 3D view, switches them on.
- The 2D projection omits elements that are inclined to the viewing direction, such as the body-diagonal axes of cubic groups.
- There are no example structures for the triclinic system.

## Regenerating the data

```sh
pip install spglib numpy
curl -LO https://raw.githubusercontent.com/MaterSim/PyXtal/master/pyxtal/database/wyckoff_list.csv
python tools/build_data.py wyckoff_list.csv
python tools/build_subgroups.py      # after build_data.py; takes a few minutes
```

## Credits

- Inspiration: Frank Hoffmann, [The 32 Crystal Classes in 3D](https://crystalsymmetry.github.io/morphology/)
- [three.js](https://threejs.org/) (MIT License, see `vendor/three.LICENSE.txt`)
- [spglib](https://spglib.readthedocs.io/) (BSD-3-Clause) and [PyXtal](https://github.com/MaterSim/PyXtal) (MIT License)

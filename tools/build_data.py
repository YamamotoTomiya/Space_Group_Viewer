#!/usr/bin/env python3
"""Generate data/spacegroups.js for the space-group viewer.

Sources
-------
* spglib (pip install spglib)  -> symmetry operations, symbols (Hall database)
* PyXtal  wyckoff_list.csv     -> Wyckoff positions (MIT licence)
  https://github.com/MaterSim/PyXtal/blob/master/pyxtal/database/wyckoff_list.csv

Both sources are cross-checked against each other: for every space group the
general position of the Wyckoff table must be exactly the set of operations
from spglib, and every special position must generate an orbit of the listed
multiplicity.

Settings: ITA standard (unique axis b / cell choice 1 for monoclinic,
origin choice 2 where two origins exist, hexagonal axes for R groups).

Usage:  python tools/build_data.py path/to/wyckoff_list.csv
"""
import ast
import csv
import json
import random
import re
import sys
from fractions import Fraction
from pathlib import Path

import numpy as np
import spglib

OUT = Path(__file__).resolve().parent.parent / "data" / "spacegroups.js"


# ---------------------------------------------------------------- helpers
def fr(x):
    return Fraction(float(x)).limit_denominator(48)


def fmt_frac(q):
    return str(q.numerator) if q.denominator == 1 else f"{q.numerator}/{q.denominator}"


def op_to_str(W, w):
    """Integer matrix + rational translation -> 'x-y,x,z+1/6'."""
    parts = []
    for i in range(3):
        s = ""
        for j, name in enumerate("xyz"):
            c = int(W[i][j])
            if c == 0:
                continue
            sign = "-" if c < 0 else ("+" if s else "")
            mag = "" if abs(c) == 1 else str(abs(c))
            s += f"{sign}{mag}{name}"
        t = fr(w[i]) % 1
        if t != 0:
            s += ("+" if s else "") + fmt_frac(t)
        parts.append(s or "0")
    return ",".join(parts)


TERM = re.compile(r"([+-]?)\s*(\d+(?:/\d+)?)?\s*\*?\s*([xyz])?")


def parse_triplet(text):
    """'x+1/2, 2x, -z' -> (3x3 Fraction matrix, 3-vector) (affine map of x,y,z)."""
    M, v = [], []
    for comp in text.replace(" ", "").split(","):
        row = [Fraction(0)] * 3
        const = Fraction(0)
        pos = 0
        while pos < len(comp):
            m = TERM.match(comp, pos)
            if not m or m.end() == pos:
                raise ValueError(f"cannot parse {text!r}")
            sign = -1 if m.group(1) == "-" else 1
            num = Fraction(m.group(2)) if m.group(2) else Fraction(1)
            if m.group(3):
                row["xyz".index(m.group(3))] += sign * num
            else:
                const += sign * num
            pos = m.end()
        M.append(row)
        v.append(const)
    return M, v


def apply(M, v, p):
    return tuple(sum(M[i][j] * p[j] for j in range(3)) + v[i] for i in range(3))


def modkey(p):
    # exact arithmetic: the test point is rational, so no rounding here
    return tuple(Fraction(c) % 1 for c in p)


def pick_standard_hall():
    by_num = {}
    for h in range(1, 531):
        t = spglib.get_spacegroup_type(h)
        by_num.setdefault(t.number, []).append((h, t))
    chosen = {}
    for n, lst in by_num.items():
        pick = None
        for want in ("H", "2", "b", "b1", ""):
            for h, t in lst:
                if t.choice == want:
                    pick = (h, t)
                    break
            if pick:
                break
        chosen[n] = pick or lst[0]
    return chosen


def rot_type(W):
    d = round(np.linalg.det(W))
    tr = int(np.trace(W))
    table = {(1, 3): "1", (1, -1): "2", (1, 0): "3", (1, 1): "4", (1, 2): "6",
             (-1, -3): "-1", (-1, 1): "m", (-1, 0): "-3", (-1, -1): "-4", (-1, -2): "-6"}
    return table[(d, tr)]


TYPE_ORDER = ["1", "2", "3", "4", "6", "-1", "m", "-3", "-4", "-6"]


# ---------------------------------------------------------------- main
def main():
    wy_path = Path(sys.argv[1])
    wy_raw = {}
    with open(wy_path, newline="") as f:
        for row in csv.reader(f):
            if len(row) == 2 and row[0].isdigit() and int(row[0]) > 0:
                wy_raw[int(row[0])] = ast.literal_eval(row[1])
    assert len(wy_raw) == 230, len(wy_raw)

    chosen = pick_standard_hall()
    groups = []
    pg_census = {}
    rng = random.Random(7)
    problems = []

    for n in range(1, 231):
        hall, t = chosen[n]
        sym = spglib.get_symmetry_from_database(hall)
        rots = [np.array(r, dtype=int) for r in sym["rotations"]]
        trs = [[fr(x) % 1 for x in tr] for tr in sym["translations"]]
        allops = {(tuple(map(tuple, r)), tuple(tr)) for r, tr in zip(rots, trs)}

        # centring vectors = translations that go with the identity
        ident = ((1, 0, 0), (0, 1, 0), (0, 0, 1))
        cen = sorted({tr for (r, tr) in allops if r == ident})
        ncen = len(cen)
        order = len(allops)
        npg = order // ncen

        # ---- Wyckoff table, cross-check general position against spglib
        wy = wy_raw[n]
        gen = [parse_triplet(s) for s in wy[0]]
        gen_set = set()
        for M, v in gen:
            key = (tuple(tuple(int(c) for c in row) for row in M), tuple(c % 1 for c in v))
            gen_set.add(key)
        if gen_set != allops:
            problems.append(f"#{n}: general position differs from spglib ({len(gen_set)} vs {order})")
            reps = None
        else:
            reps = wy[0][:npg]
            ws = {tuple(tuple(int(c) for c in row) for row in parse_triplet(s)[0]) for s in reps}
            if len(ws) != npg:
                problems.append(f"#{n}: first {npg} triplets are not a transversal")
                reps = None
        if reps is None:
            seen, reps = set(), []
            for r, tr in zip(rots, trs):
                k = tuple(map(tuple, r))
                if k not in seen:
                    seen.add(k)
                    reps.append(op_to_str(r, tr))
        else:
            reps = [s.replace(" ", "") for s in reps]

        # ---- special positions: orbit size must equal listed multiplicity
        ops_frac = [([[Fraction(int(c)) for c in row] for row in r], list(tr)) for r, tr in allops]
        wy_out = []
        nletters = len(wy)
        for idx, pos in enumerate(wy):
            letter_i = nletters - 1 - idx
            letter = "abcdefghijklmnopqrstuvwxyzA"[letter_i]
            M, v = parse_triplet(pos[0])
            xyz = tuple(Fraction(rng.randint(1, 9973), 10007) for _ in range(3))
            p = apply(M, v, xyz)
            orbit = {modkey(apply(R, tr, p)) for R, tr in ops_frac}
            listed = {modkey(apply(*parse_triplet(s), xyz)) for s in pos}
            if len(orbit) != len(pos) or orbit != listed:
                problems.append(f"#{n} {len(pos)}{letter}: orbit {len(orbit)} != listed {len(pos)}")
            wy_out.append([len(pos), letter, pos[0].replace(" ", "")])

        pg = t.pointgroup_international
        census = [0] * len(TYPE_ORDER)
        for k in {tuple(map(tuple, r)) for r in rots}:
            census[TYPE_ORDER.index(rot_type(np.array(k)))] += 1
        if pg in pg_census and pg_census[pg] != census:
            problems.append(f"#{n}: census mismatch for point group {pg}")
        pg_census[pg] = census

        groups.append({
            "n": n,
            "hm": t.international_short,
            "full": t.international_full,
            "sch": t.schoenflies,
            "hall": t.hall_symbol,
            "pg": pg,
            "cen": [",".join(fmt_frac(c) for c in tr) for tr in cen],
            "ops": reps,
            "wy": wy_out,
        })

    if problems:
        print("\n".join(problems))
        sys.exit(f"{len(problems)} consistency problem(s) - data not written")

    assert len(pg_census) == 32
    assert len({tuple(v) for v in pg_census.values()}) == 32, "census must identify the class"

    data = {
        "source": f"spglib {spglib.__version__} (Hall database) + PyXtal Wyckoff table",
        "typeOrder": TYPE_ORDER,
        "pgCensus": pg_census,
        "groups": groups,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    js = ("/* Generated by tools/build_data.py - do not edit by hand.\n"
          " * Symmetry operations and symbols: spglib (BSD-3-Clause), https://spglib.readthedocs.io\n"
          " * Wyckoff positions: PyXtal database (MIT), https://github.com/MaterSim/PyXtal\n"
          " * ITA standard settings: unique axis b, origin choice 2, hexagonal axes for R groups. */\n")
    js += "window.SG_DATA=" + json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ";\n"
    OUT.write_text(js, encoding="utf-8")
    nops = sum(len(g["ops"]) for g in groups)
    nwy = sum(len(g["wy"]) for g in groups)
    print(f"wrote {OUT}  ({len(js)/1024:.0f} kB, {nops} operations, {nwy} Wyckoff positions)")


if __name__ == "__main__":
    main()

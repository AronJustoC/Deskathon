#!/usr/bin/env python3
"""Índice y correlación de ADR (stdlib, sin dependencias).

Uso:
  python3 docs/adr/adr.py --check          valida front matter y enlaces; sale con 1 si falla
  python3 docs/adr/adr.py --index          reescribe la tabla entre los marcadores de docs/adr/README.md
  python3 docs/adr/adr.py --new "Título"   crea el siguiente ADR desde la plantilla
"""
import datetime as dt
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
README = HERE / "README.md"
START, END = "<!-- adr-index:start -->", "<!-- adr-index:end -->"
ESTADOS = {"propuesta", "aceptada", "reemplazada", "rechazada"}
FM = re.compile(r"\A---\n(.*?)\n---\n", re.S)


def parse(path):
    m = FM.match(path.read_text(encoding="utf-8"))
    if not m:
        raise ValueError(f"{path.name}: falta front matter")
    data = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(":")
        data[k.strip()] = v.strip().strip('"')
    data["relacionados"] = re.findall(r"\d{4}", data.get("relacionados", ""))
    data["file"] = path.name
    return data


def load():
    adrs = [parse(p) for p in sorted(HERE.glob("[0-9][0-9][0-9][0-9]-*.md"))]
    return sorted(adrs, key=lambda a: (a["fecha"], a["adr"]))


def errors(adrs):
    errs, ids = [], {}
    for a in adrs:
        if a["adr"] in ids:
            errs.append(f"id duplicado {a['adr']}: {ids[a['adr']]} y {a['file']}")
        ids[a["adr"]] = a["file"]
        if not a["file"].startswith(a["adr"] + "-"):
            errs.append(f"{a['file']}: el nombre no empieza con {a['adr']}-")
        try:
            dt.date.fromisoformat(a["fecha"])
        except ValueError:
            errs.append(f"{a['file']}: fecha inválida {a['fecha']!r}")
        if a["estado"] not in ESTADOS:
            errs.append(f"{a['file']}: estado {a['estado']!r} no válido")
    for a in adrs:
        for r in a["relacionados"]:
            if r not in ids:
                errs.append(f"{a['file']}: relaciona con {r}, que no existe")
            if r == a["adr"]:
                errs.append(f"{a['file']}: se relaciona consigo mismo")
    return errs


def backlinks(adrs):
    back = {a["adr"]: [] for a in adrs}
    for a in adrs:
        for r in a["relacionados"]:
            if r in back:
                back[r].append(a["adr"])
    return back


def table(adrs):
    back = backlinks(adrs)
    rows = ["| ADR | Fecha | Estado | Título | Relacionados | Referenciado por |",
            "|---|---|---|---|---|---|"]
    for a in adrs:
        rel = ", ".join(a["relacionados"]) or "—"
        ref = ", ".join(back[a["adr"]]) or "—"
        link = f"[{a['adr']}]({a['file']})"
        rows.append(f"| {link} | {a['fecha']} | {a['estado']} | {a['titulo']} | {rel} | {ref} |")
    return "\n".join(rows)


def write_index(adrs):
    text = README.read_text(encoding="utf-8")
    block = f"{START}\n{table(adrs)}\n{END}"
    new, n = re.subn(re.escape(START) + ".*?" + re.escape(END), lambda _: block, text, flags=re.S)
    if n != 1:
        raise SystemExit("README.md sin marcadores del índice")
    README.write_text(new, encoding="utf-8")


def new(title):
    adrs = load()
    nxt = max((int(a["adr"]) for a in adrs), default=0) + 1
    ascii_title = title.lower().translate(str.maketrans("áéíóúñ", "aeioun"))
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_title).strip("-")
    num = f"{nxt:04d}"
    path = HERE / f"{num}-{slug}.md"
    tpl = (HERE / "plantilla.md").read_text(encoding="utf-8")
    body = (tpl.replace("{{adr}}", num)
               .replace("{{titulo}}", title)
               .replace("{{fecha}}", dt.date.today().isoformat()))
    path.write_text(body, encoding="utf-8")
    print(path)
    return 0


def main(argv):
    if len(argv) == 2 and argv[0] == "--new":
        return new(argv[1])
    adrs = load()
    errs = errors(adrs)
    if errs:
        print("\n".join(errs))
        return 1
    if argv == ["--index"]:
        write_index(adrs)
        print(f"índice actualizado: {len(adrs)} ADR")
    elif argv == ["--check"]:
        print(f"ok: {len(adrs)} ADR válidos")
    else:
        print(__doc__)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

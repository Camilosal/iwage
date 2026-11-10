#!/usr/bin/env python3
"""
generate-agent-config.py — Iwagé Meliponario

Empaqueta las skills de cada Waker como zip base64 (`data:application/zip;base64,...`)
para los templates de agente de Qoder Wake. Produce los valores `installUrl` que se pegan
en la plataforma al publicar una definición "en firme".

Uso:
    python3 wakers/generate-agent-config.py            # todos los wakers de la tanda 1
    python3 wakers/generate-agent-config.py coordinador meliponario

Salida: JSON por waker con el installUrl y las skills incluidas (para copiar/pegar).
"""
import zipfile, base64, io, json, os, sys, glob

WAKERS_DIR = os.path.dirname(os.path.abspath(__file__))

# Wakers de la tanda 1. Añadir los de tanda 2/3 cuando existan sus skills.
DEFAULT_WAKERS = ["coordinador", "meliponario", "editorial", "sostenibilidad"]


def make_skill_zip(skill_files):
    """Zip (deflate) de las skills indicadas -> cadena base64 con prefijo installUrl."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for fpath in skill_files:
            zf.writestr(os.path.basename(fpath), open(fpath, "r", encoding="utf-8").read())
    return "data:application/zip;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def waker_skills(waker):
    skills_dir = os.path.join(WAKERS_DIR, waker, "skills")
    return sorted(glob.glob(os.path.join(skills_dir, "*.md")))


def build(wakers):
    result = {}
    for w in wakers:
        files = waker_skills(w)
        if not files:
            result[w] = {"installUrl": None, "skills": [], "note": "sin skills en skills/*.md"}
            continue
        result[w] = {
            "installUrl": make_skill_zip(files),
            "skills": [os.path.basename(f) for f in files],
        }
    return result


if __name__ == "__main__":
    selected = sys.argv[1:] or DEFAULT_WAKERS
    print(json.dumps(build(selected), ensure_ascii=False, indent=2))

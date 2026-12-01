"""Copy the project's pitch_media folder into media/, compress, rebuild media/manifest.json. Idempotent."""
import json, shutil, sys
from pathlib import Path
from PIL import Image
SRC = Path("/data/nfs/ruggsea/historical-omr/docs/pitch_media")
DST = Path(__file__).parent / "media"
SKIP = ["olimpic_o0049"]  # its line is the third system of olimpic_page_6404150_p8, which replaces it
ARCH_KEEP = ["N_V_31_08", "N_LE_31_10"]  # printed piano reductions, Public Domain Mark on image and record (archive_thomas); the Luehl manuscript pages have an In Copyright record, so they stay out of the public deck
_OLD =  # the two pages the archive worker judged readable; the others are weak, one is a copyrighted print
FALLBACK = {"olimpic_page_6404150_p8": "A whole OLiMPiC page: four systems of one song", "lieder_p008": "A whole page, camera-set scan (OpenScore Lieder)", "o0255": "Grazioso, with lyrics between the staves", "o0300": "Repeated chords under a vocal line", "o0474": "Dense sixteenths, pedal marks"}
def png(src, dst):
    im = Image.open(src)
    if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(dst, optimize=True)
def copy_dir(s, d):
    d.mkdir(parents=True, exist_ok=True)
    for f in s.iterdir():
        if not f.is_file() or f.suffix in (".musicxml", ".md") or "by_hand" in f.name: continue
        t = d / f.name
        if t.exists() and t.stat().st_mtime >= f.stat().st_mtime: continue
        if f.suffix.lower() in (".png", ".jpg"): png(f, t)
        else: shutil.copy2(f, t)
if not SRC.exists(): sys.exit("pitch_media not there yet")
examples, archive = [], []
for p in sorted(SRC.iterdir()):
    if p.is_file():
        if p.name in ("benchmarks.json", "benchmarks.md"): shutil.copy2(p, DST / p.name)
        continue
    if p.name.startswith("_") or p.name in SKIP: continue
    if p.name in ("archive", "archive_thomas"):
        for a in sorted(p.iterdir()):
            if a.is_dir() and a.name in ARCH_KEEP:
                copy_dir(a, DST / "archive" / a.name)
                try: title = json.load(open(a / "source.json")).get("source_title", a.name)
                except Exception: title = a.name
                archive.append({"id": a.name, "title": title})
        continue
    try: lic = json.load(open(p / "numbers.json")).get("licence", "")
    except Exception: lic = ""
    if "not redistributed" in lic or "NC" in lic: print("skipped (licence):", p.name); continue
    copy_dir(p, DST / p.name)
    if p.name == "trust": continue
    try: title = json.load(open(p / "numbers.json")).get("title") or "OLiMPiC scanned, line " + json.load(open(p / "numbers.json"))["line_id"]
    except Exception: title = None
    examples.append({"page": p.name.startswith(("lieder_", "olimpic_page")), "id": p.name, "title": title or FALLBACK.get(p.name, p.name), "src": "OLiMPiC scanned (CC BY-SA 4.0)"})
examples.sort(key=lambda e: (e["id"].startswith("lieder_"), not e["id"].startswith("olimpic_page"), e["id"]))
man = {"examples": examples or None, "archive": archive}
json.dump(man, open(DST / "manifest.json", "w"), indent=1)
print(len(examples), "examples,", len(archive), "archive items")

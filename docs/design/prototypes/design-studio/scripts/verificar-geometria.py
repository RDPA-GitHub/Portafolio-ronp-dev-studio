#!/usr/bin/env python3
"""Compara la geometría maestra del isotipo con REF-001 (coincidencia de siluetas, IoU).

Uso: python3 -I verificar-geometria.py <repo>
Escribe docs/design/prototypes/evidencias/geometria-superposicion.png e imprime el IoU.
"""
import subprocess, sys, pathlib
from PIL import Image, ImageChops, ImageFilter

repo = pathlib.Path(sys.argv[1])
ref = Image.open(repo / "docs/design/references/REF-001-logo-original.png").convert("RGB")
# Silueta de REF-001: píxeles con color (el fondo es negro). Se quitan los puntos sueltos de ruido del borde.
# Umbral por el canal más brillante (el índigo oscuro del borde inferior derecho tiene luminancia baja).
r_, g_, b_ = ref.split()
gray = ImageChops.lighter(ImageChops.lighter(r_, g_), b_).point(lambda v: 255 if v > 45 else 0)
gray = gray.filter(ImageFilter.MedianFilter(5))          # elimina el ruido de puntos del fondo
core = gray.filter(ImageFilter.MinFilter(9))              # el recorte se calcula sin los puntos sueltos
bx = core.getbbox(); bx = (bx[0]-4, bx[1]-4, bx[2]+4, bx[3]+4)
mask_ref = gray.crop(bx)
mask_ref = mask_ref.crop(mask_ref.getbbox())
w, h = mask_ref.size

svg = repo / "docs/design/branding/logos/source/isotipo-geometria.svg"
png = subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), "--keep-aspect-ratio", str(svg)],
                     check=True, capture_output=True).stdout
out = pathlib.Path("/tmp/ronp-geom.png"); out.write_bytes(png)
vec = Image.open(out).convert("RGBA").split()[-1].point(lambda v: 255 if v > 127 else 0)
vec = vec.crop(vec.getbbox()).resize((w, h), Image.NEAREST)

inter = ImageChops.multiply(mask_ref, vec)
union = ImageChops.lighter(mask_ref, vec)
count = lambda im: sum(1 for p in im.get_flattened_data() if p)
iou = count(inter) / count(union)

# Superposición: verde = coincide, rojo = solo REF-001, azul = solo vector.
over = Image.new("RGB", (w, h), (5, 13, 25))
px = over.load(); r = mask_ref.load(); v = vec.load()
for y in range(h):
    for x in range(w):
        a, b = r[x, y], v[x, y]
        if a and b: px[x, y] = (40, 200, 120)
        elif a: px[x, y] = (230, 60, 60)
        elif b: px[x, y] = (60, 120, 255)
dest = repo / "docs/design/prototypes/evidencias"; dest.mkdir(parents=True, exist_ok=True)
over.save(dest / "geometria-superposicion.png")
print(f"REF-001 silueta {w}x{h} · IoU vector vs original = {iou:.4f}")

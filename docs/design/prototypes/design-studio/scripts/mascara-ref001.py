#!/usr/bin/env python3
"""Genera una máscara limpia y ampliada de la silueta de REF-001 para vectorizarla.

Uso: python3 -I mascara-ref001.py <repo> <salida.png>
- Umbral sobre el canal más brillante (funciona igual para el rojo, el magenta y el índigo).
- Ampliación ×4 bicúbica antes del umbral: bordes suaves y precisos.
- Se conservan solo las 2 piezas más grandes (cuerpo + pierna suelta); se descarta el ruido del fondo.
"""
import sys, pathlib
from PIL import Image, ImageChops, ImageFilter

repo = pathlib.Path(sys.argv[1]); dest = pathlib.Path(sys.argv[2])
ref = Image.open(repo / "docs/design/references/REF-001-logo-original.png").convert("RGB")
r, g, b = ref.split()
mx = ImageChops.lighter(ImageChops.lighter(r, g), b)
S = 4
big = mx.resize((mx.width * S, mx.height * S), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
mask = big.point(lambda v: 255 if v > 80 else 0)

# Componentes conexas (relleno por inundación) → quedarse con las 2 más grandes.
w, h = mask.size
px = mask.load()
seen = bytearray(w * h)
comps = []
for y in range(0, h, 2):
    for x in range(0, w, 2):
        i = y * w + x
        if px[x, y] and not seen[i]:
            stack = [(x, y)]; seen[i] = 1; pts = []
            while stack:
                cx, cy = stack.pop(); pts.append((cx, cy))
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        j = ny * w + nx
                        if not seen[j] and px[nx, ny]:
                            seen[j] = 1; stack.append((nx, ny))
            comps.append(pts)
comps.sort(key=len, reverse=True)
out = Image.new("L", (w, h), 255)       # potrace traza lo negro
op = out.load()
for pts in comps[:2]:
    for x, y in pts:
        op[x, y] = 0
bbox = ImageChops.invert(out).getbbox()
pad = 8 * S
out = out.crop((bbox[0]-pad, bbox[1]-pad, bbox[2]+pad, bbox[3]+pad))
out.save(dest)
print(f"piezas={len(comps)} (se usan 2: {len(comps[0])} y {len(comps[1])} px) · máscara {out.size}")

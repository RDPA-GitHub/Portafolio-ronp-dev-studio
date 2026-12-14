#!/bin/bash
# Capturas de evidencia del Design Studio con Chromium headless (requiere la vista previa en :8321).
# Uso: scripts/capturas.sh [destino]
set -u
E=${1:-$(cd "$(dirname "$0")/../.." && pwd)/evidencias}; mkdir -p "$E"
shot() { # nombre ruta ancho alto esquema(0=oscuro,1=claro)
  timeout 90 chromium --headless=new --no-sandbox --disable-gpu --hide-scrollbars --virtual-time-budget=9000 \
    --blink-settings=preferredColorScheme=$5 --window-size=$3,$4 --screenshot="$E/$1.png" "http://127.0.0.1:8321/#/$2" >/dev/null 2>&1
  echo "$1 $(stat -c %s "$E/$1.png" 2>/dev/null)"
}
shot inicio-1920-oscuro inicio-full 1920 1080 0
shot inicio-1440-oscuro inicio-full 1440 900 0
shot inicio-1440-claro inicio-full 1440 900 1
shot inicio-1280-claro inicio-full 1280 800 1
shot inicio-1024-oscuro inicio-full 1024 768 0
shot inicio-768-claro inicio-full 768 1024 1
shot inicio-390-oscuro inicio-full 390 844 0
shot inicio-390-claro inicio-full 390 844 1
shot inicio-320-oscuro inicio-full 320 640 0
shot inicio-1440-completa-oscuro inicio-full 1440 1900 0
shot inicio-1440-completa-claro inicio-full 1440 1900 1
shot revision-oscuro revision 1440 1300 0
shot marca-oscuro marca 1440 3600 0
shot color-claro color 1440 2400 1
shot tipografia-oscuro tipografia 1440 2200 0
shot layout-claro layout 1440 2200 1
shot componentes-oscuro componentes 1440 6200 0
shot componentes-claro componentes 1440 6200 1
shot movimiento-oscuro movimiento 1440 1800 0
shot accesibilidad-claro accesibilidad 1440 1300 1

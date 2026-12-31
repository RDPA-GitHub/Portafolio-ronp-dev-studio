import type { LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import styles from '../Cad3dApp.module.css';
import { DEAD_ZONE, sectorOf } from '../lib/marking';

/*
 * Menú circular del clic derecho (como el «marking menu» de los CAD mecánicos): hasta ocho comandos
 * alrededor del puntero y una lista con el resto debajo. Basta con mover el ratón hacia un comando y
 * hacer clic (no hace falta acertar al botón); con el teclado, las flechas recorren los comandos.
 */

export interface MenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly shortcut?: string;
  readonly disabled?: boolean;
  readonly danger?: boolean;
  readonly run: () => void;
}

export interface MarkingMenuSpec {
  readonly x: number;
  readonly y: number;
  /** Posiciones N, NE, E, SE, S, SO, O, NO (null = vacía). */
  readonly radial: readonly (MenuItem | null)[];
  readonly list: readonly MenuItem[];
}

const RADIUS = 96;
const SLOTS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;

export function MarkingMenu({
  spec,
  label,
  moreLabel,
  onClose,
}: {
  readonly spec: MarkingMenuSpec;
  readonly label: string;
  readonly moreLabel: string;
  readonly onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState(-1);
  // El menú se cierra al cambiar el tamaño de la ventana: basta con medirla al abrir.
  const [view] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));

  // Centro ajustado para que el anillo y la lista quepan en la ventana.
  const listH = spec.list.length * 34 + 14;
  const cx = Math.min(Math.max(spec.x, RADIUS + 110), Math.max(RADIUS + 110, view.w - RADIUS - 110));
  const cy = Math.min(Math.max(spec.y, RADIUS + 40), Math.max(RADIUS + 40, view.h - RADIUS - 40));
  const listBelow = cy + RADIUS + 36 + listH <= view.h - 8;

  useLayoutEffect(() => {
    const first = root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)');
    first?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const close = () => {
      onClose();
    };
    window.addEventListener('resize', close);
    window.addEventListener('blur', close);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('blur', close);
    };
  }, [onClose]);

  const run = (item: MenuItem | null | undefined) => {
    if (!item || item.disabled) return;
    onClose();
    item.run();
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = sectorOf(e.clientX - cx, e.clientY - cy);
    setHot(s >= 0 && spec.radial[s] && !spec.radial[s].disabled ? s : -1);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab'].includes(e.key)) return;
    const items = [
      ...(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []),
    ];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const back = e.key === 'ArrowUp' || e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey);
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? items.length - 1
          : (i + (back ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
    e.preventDefault();
  };

  // En pantalla completa solo se ve lo que está dentro de ese elemento: el menú va ahí, no en el body.
  // En un portal: un ancestro con transform convertiría «position: fixed» en relativo a él.
  return createPortal(
    <div
      ref={root}
      className={styles.markLayer}
      role="menu"
      aria-label={label}
      data-marking-menu
      onPointerMove={onMove}
      onPointerDown={(e) => {
        // Clic fuera de los botones: ejecuta el comando hacia el que apunta el ratón o cierra.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (hot >= 0) run(spec.radial[hot]);
        else onClose();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={onKey}
    >
      <svg className={styles.markRing} style={{ left: cx, top: cy }} aria-hidden="true" width="1" height="1">
        <circle cx="0" cy="0" r={DEAD_ZONE} />
        {hot >= 0 && (
          <line
            x1="0"
            y1="0"
            x2={Math.sin((hot * Math.PI) / 4) * (RADIUS - 18)}
            y2={-Math.cos((hot * Math.PI) / 4) * (RADIUS - 18)}
          />
        )}
        <circle cx="0" cy="0" r="3.5" data-dot />
      </svg>
      {spec.radial.map((item, i) => {
        if (!item) return null;
        const a = (i * Math.PI) / 4;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className={styles.markItem}
            data-slot={SLOTS[i]}
            data-hot={hot === i || undefined}
            data-danger={item.danger === true || undefined}
            disabled={item.disabled}
            style={{ left: cx + Math.sin(a) * RADIUS, top: cy - Math.cos(a) * RADIUS }}
            onClick={() => {
              run(item);
            }}
            onPointerEnter={() => {
              setHot(i);
            }}
          >
            <Icon aria-hidden="true" />
            <span>{item.label}</span>
            {item.shortcut && <kbd>{item.shortcut}</kbd>}
          </button>
        );
      })}
      {spec.list.length > 0 && (
        <div
          className={styles.markList}
          role="group"
          aria-label={moreLabel}
          style={{
            left: cx,
            top: listBelow ? cy + RADIUS + 36 : Math.max(8, cy - RADIUS - 36 - listH),
          }}
        >
          {spec.list.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                data-danger={item.danger === true || undefined}
                onClick={() => {
                  run(item);
                }}
              >
                <Icon aria-hidden="true" />
                <span>{item.label}</span>
                {item.shortcut && <kbd>{item.shortcut}</kbd>}
              </button>
            );
          })}
        </div>
      )}
    </div>,
    document.fullscreenElement ?? document.body,
  );
}

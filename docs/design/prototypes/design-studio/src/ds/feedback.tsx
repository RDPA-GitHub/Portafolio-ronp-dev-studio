import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, LoaderCircle, X, XCircle } from 'lucide-react';
import s from './ds.module.css';

type Tone = 'info' | 'success' | 'warning' | 'error';
const ToneIcon = ({ tone }: { tone: Tone }) =>
  tone === 'success' ? <CheckCircle2 aria-hidden="true" /> : tone === 'error' ? <XCircle aria-hidden="true" /> : tone === 'warning' ? <AlertTriangle aria-hidden="true" /> : <Info aria-hidden="true" />;

export function Callout({ tone = 'info', title, children }: { tone?: Tone; title: string; children?: ReactNode }) {
  return <div className={s.callout} data-tone={tone} role={tone === 'error' ? 'alert' : 'note'}><ToneIcon tone={tone} /><div><strong>{title}</strong>{children}</div></div>;
}

/** Modal sobre <dialog> nativo: atrapa el foco, Esc cierra, devuelve el foco al disparador. */
export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className={s.dialog} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-labelledby="modal-title">
      <div className={s.dialogHead}>
        <h3 id="modal-title" className="t-h4">{title}</h3>
        <button className={`${s.btn} ${s.ghost} ${s.iconBtn} ${s.sm}`} onClick={onClose} aria-label="Cerrar"><X aria-hidden="true" /></button>
      </div>
      <div className={s.dialogBody}>{children}</div>
      {footer && <div className={s.dialogFoot}>{footer}</div>}
    </dialog>
  );
}

export function Drawer({ open, onClose, title, side = 'right', children }: { open: boolean; onClose: () => void; title: string; side?: 'right' | 'bottom'; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className={s.drawer} data-side={side} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}>
      {side === 'bottom' && <div className={s.grabber} aria-hidden="true" />}
      <div className={s.dialogHead}>
        <h3 className="t-h4">{title}</h3>
        <button className={`${s.btn} ${s.ghost} ${s.iconBtn} ${s.sm}`} onClick={onClose} aria-label="Cerrar"><X aria-hidden="true" /></button>
      </div>
      <div className={s.dialogBody}>{children}</div>
    </dialog>
  );
}

// ── Toasts ──────────────────────────────────────────────────────────
interface ToastItem { id: number; tone: Tone; title: string; text?: string }
const ToastCtx = createContext<(t: Omit<ToastItem, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { ...t, id }]);
    window.setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className={s.toastRegion} role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={s.toast} data-tone={t.tone}>
            <ToneIcon tone={t.tone} />
            <div style={{ flex: 1 }}><strong>{t.title}</strong>{t.text && <p>{t.text}</p>}</div>
            <button className={`${s.btn} ${s.ghost} ${s.iconBtn} ${s.sm}`} aria-label="Cerrar aviso" onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))}><X aria-hidden="true" /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export function StaticToast({ tone, title, text }: { tone: Tone; title: string; text?: string }) {
  return <div className={s.toast} data-tone={tone} style={{ animation: 'none' }}><ToneIcon tone={tone} /><div style={{ flex: 1 }}><strong>{title}</strong>{text && <p>{text}</p>}</div></div>;
}

export const Skeleton = ({ w = '100%', h = 14, r }: { w?: string | number; h?: string | number; r?: number }) =>
  <span className={s.skeleton} style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />;

export const Spinner = ({ label = 'Cargando…' }: { label?: string }) =>
  <span className={s.spinner} role="status"><LoaderCircle aria-hidden="true" />{label}</span>;

export function Progress({ value, label }: { value?: number; label: string }) {
  return (
    <div className={s.progress}>
      <div className={s.progressMeta}><span>{label}</span>{value !== undefined && <span>{value}%</span>}</div>
      <div className={s.progressTrack} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}
           data-indeterminate={value === undefined || undefined}>
        <span className={s.progressBar} style={value !== undefined ? { width: `${value}%` } : undefined} />
      </div>
    </div>
  );
}

export function StateView({ icon, title, text, action, tone }: { icon: ReactNode; title: string; text: string; action?: ReactNode; tone?: 'error' }) {
  return <div className={s.state} data-tone={tone} role={tone === 'error' ? 'alert' : undefined}><span className={s.stateIcon}>{icon}</span><h4>{title}</h4><p>{text}</p>{action}</div>;
}

import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpDown,
  ArrowUpFromLine,
  Check,
  Minus,
  MousePointerClick,
  Plus,
  SquaresIntersect,
  X,
} from 'lucide-react';
import { useId } from 'react';
import { format } from '../../../../../i18n/config';
import type { FeatureIssue } from '../lib/kernel';
import { num, type Feature, type Params } from '../lib/model';
import { draftReady, type FeatureDraft } from '../lib/workflow';
import type { CadTexts } from '../texts';
import { FEATURE_ICONS } from './Ribbon';
import { NumberField, PanelSection, ToggleField } from './fields';
import styles from '../Cad3dApp.module.css';

/*
 * Panel de propiedades de una extrusión o revolución en curso (como el de Inventor): entrada (perfil),
 * comportamiento (dirección y distancia), salida (unión, corte, intersección) y Aceptar / Cancelar.
 * Mientras está abierto, la vista 3D muestra el resultado en vivo; nada entra al historial hasta Aceptar.
 */

type Direction = 'normal' | 'flipped' | 'symmetric';

const draftDirection = (p: Params): Direction =>
  p.symmetric === true ? 'symmetric' : p.flip === true ? 'flipped' : 'normal';

const OP_ICONS = { add: Plus, cut: Minus, intersect: SquaresIntersect } as const;
const OP_LABEL = { add: 'join', cut: 'cut', intersect: 'intersect' } as const;

export function FeatureDialog({
  tx,
  draft,
  sketches,
  issue,
  profileName,
  reusable,
  zones,
  onProfile,
  onAllZones,
  onChange,
  onOk,
  onCancel,
}: {
  readonly tx: CadTexts;
  readonly draft: FeatureDraft;
  /** Croquis sin usar que pueden servir de perfil (al crear). */
  readonly sketches: readonly Feature[];
  readonly issue: FeatureIssue | undefined;
  /** Nombre del croquis (al editar una operación ya creada). */
  readonly profileName?: string;
  /** Croquis ya usados por otra operación: se puede extruir una copia. */
  readonly reusable: readonly { readonly id: string; readonly name: string }[];
  /** Zonas del croquis: cuántas hay y cuántas se usan (null si solo hay una). */
  readonly zones: { readonly total: number; readonly chosen: number } | null;
  readonly onProfile: (id: string) => void;
  readonly onAllZones: () => void;
  readonly onChange: (draft: FeatureDraft) => void;
  readonly onOk: () => void;
  readonly onCancel: () => void;
}) {
  const t = tx.featureDialog;
  const Icon = FEATURE_ICONS[draft.kind];
  const nameId = useId();
  const profileId = useId();
  const p = draft.params;
  const extrude = draft.kind === 'extrude';
  const dir = draftDirection(p);
  const through = extrude && p.extent === 'through';
  const set = (patch: Params, extra: Partial<FeatureDraft> = {}) => {
    onChange({ ...draft, ...extra, params: { ...draft.params, ...patch } });
  };
  const directions: readonly Direction[] = extrude
    ? ['normal', 'flipped', 'symmetric']
    : ['normal', 'flipped'];
  const DIR_ICONS = { normal: ArrowUpFromLine, flipped: ArrowDownToLine, symmetric: ArrowUpDown } as const;

  return (
    <form
      className={styles.panelScroll}
      data-feature-dialog
      aria-label={format(t.create, { kind: tx.kinds[draft.kind] })}
      onSubmit={(e) => {
        e.preventDefault();
        onOk();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      <header className={styles.panelHeader}>
        <span className={styles.panelIcon} aria-hidden="true">
          <Icon />
        </span>
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>
            {draft.mode === 'create'
              ? format(t.create, { kind: tx.kinds[draft.kind] })
              : format(tx.menu.edit, { kind: tx.kinds[draft.kind] })}
          </span>
          <label htmlFor={nameId} className={styles.srOnly}>
            {tx.feature.name}
          </label>
          <input
            id={nameId}
            className={styles.nameInput}
            value={draft.name}
            maxLength={60}
            onChange={(e) => {
              onChange({ ...draft, name: e.target.value });
            }}
          />
        </div>
      </header>

      {issue && draftReady(draft) && (
        <p className={styles.issueBanner} role="status">
          <AlertTriangle aria-hidden="true" />
          {tx.issues[issue]}
        </p>
      )}

      <PanelSection title={t.input}>
        {draft.mode === 'create' ? (
          <div className={styles.field}>
            <label htmlFor={profileId} className={styles.fieldLabel}>
              {t.profile}
            </label>
            <select
              id={profileId}
              className={styles.select}
              value={draft.targetId}
              onChange={(e) => {
                onProfile(e.target.value);
              }}
            >
              {sketches.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              {reusable.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className={styles.fieldHint}>
            {t.profile}: <strong>{profileName ?? draft.name}</strong>
          </p>
        )}
        {zones && (
          <>
            <div className={styles.pickCount} data-empty={zones.chosen === 0 || undefined}>
              <MousePointerClick aria-hidden="true" />
              <strong role="status">
                {format(tx.modify.zones, { n: zones.chosen, total: zones.total })}
              </strong>
              {draft.regions && (
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => {
                    onAllZones();
                  }}
                >
                  {tx.modify.allZones}
                </button>
              )}
            </div>
            <p className={styles.fieldHint}>{tx.modify.zonesHint}</p>
          </>
        )}
        {!extrude && <p className={styles.fieldHint}>{t.axisHint}</p>}
      </PanelSection>

      <PanelSection title={t.behavior}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t.direction}</span>
          <div className={styles.segmented} data-full role="group" aria-label={t.direction}>
            {directions.map((d) => {
              const DirIcon = DIR_ICONS[d];
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={dir === d}
                  title={t[d]}
                  onClick={() => {
                    set(
                      { flip: d === 'flipped', ...(extrude ? { symmetric: d === 'symmetric' } : {}) },
                      { directionSet: true },
                    );
                  }}
                >
                  <DirIcon aria-hidden="true" />
                  {t[d]}
                </button>
              );
            })}
          </div>
        </div>
        {extrude ? (
          <>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>{t.extent}</span>
              <div className={styles.segmented} data-full role="group" aria-label={t.extent}>
                {(['distance', 'through'] as const).map((x) => (
                  <button
                    key={x}
                    type="button"
                    aria-pressed={(p.extent ?? 'distance') === x}
                    disabled={x === 'through' && draft.op === 'add'}
                    onClick={() => {
                      set({ extent: x });
                    }}
                  >
                    {t[x]}
                  </button>
                ))}
              </div>
              {draft.op === 'add' && <p className={styles.fieldHint}>{t.throughHint}</p>}
            </div>
            {!through && (
              <NumberField
                label={t.distance}
                value={num(p.depth, 10)}
                min={0.05}
                max={2000}
                unit="mm"
                onChange={(v) => {
                  set({ depth: v });
                }}
              />
            )}
          </>
        ) : (
          <>
            <NumberField
              label={t.angle}
              value={num(p.angle, 360)}
              min={1}
              max={360}
              unit="°"
              onChange={(v) => {
                set({ angle: v });
              }}
            />
            <ToggleField
              label={`${t.full} (360°)`}
              checked={num(p.angle, 360) >= 360}
              onChange={(full) => {
                set({ angle: full ? 360 : 180 });
              }}
            />
          </>
        )}
      </PanelSection>

      <PanelSection title={t.output}>
        <div className={styles.segmented} data-full role="group" aria-label={t.output}>
          {(['add', 'cut', 'intersect'] as const).map((op) => {
            const OpIcon = OP_ICONS[op];
            return (
              <button
                key={op}
                type="button"
                aria-pressed={draft.op === op}
                onClick={() => {
                  // «A través de todo» no aplica al unir: vuelve a distancia.
                  onChange({
                    ...draft,
                    op,
                    params: op === 'add' && p.extent === 'through' ? { ...p, extent: 'distance' } : p,
                  });
                }}
              >
                <OpIcon aria-hidden="true" />
                {t[OP_LABEL[op]]}
              </button>
            );
          })}
        </div>
      </PanelSection>

      {extrude && (
        <PanelSection title={t.advanced} defaultOpen={false}>
          <div className={styles.fieldGrid}>
            <NumberField
              label={tx.params.topScale ?? 'topScale'}
              value={num(p.topScale, 100)}
              min={0}
              max={400}
              step={5}
              unit="%"
              onChange={(v) => {
                set({ topScale: v });
              }}
            />
            <NumberField
              label={tx.params.twist ?? 'twist'}
              value={num(p.twist, 0)}
              min={-720}
              max={720}
              step={5}
              unit="°"
              onChange={(v) => {
                set({ twist: v });
              }}
            />
          </div>
        </PanelSection>
      )}

      {extrude && !through && <p className={styles.fieldHint}>{t.dragHint}</p>}

      <div className={styles.dialogActions}>
        <button type="submit" className={styles.primaryButton} title={t.okHint} disabled={!draftReady(draft)}>
          <Check aria-hidden="true" />
          {t.ok}
        </button>
        <button type="button" className={styles.ghostButton} title={t.cancelHint} onClick={onCancel}>
          <X aria-hidden="true" />
          {t.cancel}
        </button>
      </div>
    </form>
  );
}

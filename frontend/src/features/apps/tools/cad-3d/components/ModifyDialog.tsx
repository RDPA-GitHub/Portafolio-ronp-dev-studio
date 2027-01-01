import { AlertTriangle, ArrowLeftRight, Check, MousePointerClick, X } from 'lucide-react';
import { useId } from 'react';
import { format } from '../../../../../i18n/config';
import type { FeatureIssue } from '../lib/kernel';
import { FEATURE_SPECS, num } from '../lib/model';
import { draftReady, picksEdges, type FeatureDraft } from '../lib/workflow';
import type { CadTexts } from '../texts';
import { FEATURE_ICONS } from './Ribbon';
import { NumberField, PanelSection, ToggleField } from './fields';
import styles from '../Cad3dApp.module.css';

/*
 * Panel de las operaciones sobre el sólido (redondeo, chaflán, vaciado, empujar cara) y del nervio:
 * qué está elegido, la medida y Aceptar / Cancelar. La vista 3D muestra el resultado en vivo.
 */
export function ModifyDialog({
  tx,
  draft,
  issue,
  onChange,
  onOk,
  onCancel,
}: {
  readonly tx: CadTexts;
  readonly draft: FeatureDraft;
  readonly issue: FeatureIssue | undefined;
  readonly onChange: (draft: FeatureDraft) => void;
  readonly onOk: () => void;
  readonly onCancel: () => void;
}) {
  const t = tx.featureDialog;
  const m = tx.modify;
  const Icon = FEATURE_ICONS[draft.kind];
  const nameId = useId();
  const rib = draft.kind === 'rib';
  const edges = picksEdges(draft.kind);
  const count = (edges ? draft.edges : draft.faces)?.length ?? 0;
  const title = format(draft.mode === 'create' ? t.create : tx.menu.edit, { kind: tx.kinds[draft.kind] });
  const set = (key: string, value: number | boolean) => {
    onChange({ ...draft, params: { ...draft.params, [key]: value } });
  };
  const chosen =
    count === 0
      ? draft.kind === 'shell'
        ? m.shellClosed
        : m.none
      : count === 1
        ? edges
          ? m.edge
          : m.face
        : format(edges ? m.edges : m.faces, { n: count });

  return (
    <form
      className={styles.panelScroll}
      data-feature-dialog
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        onOk();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }}
    >
      <header className={styles.panelHeader}>
        <span className={styles.panelIcon} aria-hidden="true">
          <Icon />
        </span>
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{title}</span>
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

      {issue && (rib || count > 0) && (
        <p className={styles.issueBanner} role="status">
          <AlertTriangle aria-hidden="true" />
          {tx.issues[issue]}
        </p>
      )}

      {!rib && (
        <PanelSection title={m.selection}>
          <div className={styles.pickCount} data-empty={count === 0 || undefined}>
            <MousePointerClick aria-hidden="true" />
            <strong role="status">{chosen}</strong>
            {count > 0 && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={m.clear}
                title={m.clear}
                onClick={() => {
                  onChange({ ...draft, edges: [], faces: [] });
                }}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
          <p className={styles.fieldHint}>{m.hints[draft.kind]}</p>
        </PanelSection>
      )}

      <PanelSection title={t.behavior}>
        {FEATURE_SPECS[draft.kind].params.map((ps) =>
          ps.kind === 'length' ? (
            <NumberField
              key={ps.key}
              label={tx.params[ps.key] ?? ps.key}
              value={num(draft.params[ps.key], 0)}
              min={ps.min}
              max={ps.max}
              step={ps.step}
              unit="mm"
              onChange={(v) => {
                set(ps.key, v);
              }}
            />
          ) : ps.kind === 'bool' ? (
            <ToggleField
              key={ps.key}
              label={tx.params[ps.key] ?? ps.key}
              checked={draft.params[ps.key] === true}
              onChange={(v) => {
                set(ps.key, v);
              }}
            />
          ) : null,
        )}
        {draft.kind === 'moveFace' && (
          <button
            type="button"
            className={styles.ghostButton}
            data-full
            onClick={() => {
              set('shift', -num(draft.params.shift, 5));
            }}
          >
            <ArrowLeftRight aria-hidden="true" />
            {tx.menu.flip}
          </button>
        )}
        {rib && <p className={styles.fieldHint}>{m.hints.rib}</p>}
      </PanelSection>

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

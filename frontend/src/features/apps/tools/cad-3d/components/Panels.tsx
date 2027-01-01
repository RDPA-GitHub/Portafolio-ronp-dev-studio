import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Image,
  Info,
  Loader2,
  Minus,
  Pause,
  PenTool,
  Play,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  SquaresIntersect,
  Trash,
} from 'lucide-react';
import { useId, useState } from 'react';
import { format } from '../../../../../i18n/config';
import { STANDARD_SCALES, scaleLabel } from '../lib/drawing';
import type { FeatureIssue, Interference, PartMesh } from '../lib/kernel';
import {
  isRepeatable,
  AXES,
  FEATURE_SPECS,
  MATERIAL_IDS,
  MATERIALS,
  QUALITIES,
  gearDims,
  holeDims,
  type Axis,
  type BoolOp,
  type CadDocument,
  type DrawingSettings,
  type Feature,
  type Instance,
  type MotionType,
  type ParamSpec,
  type Part,
  type Quality,
} from '../lib/model';
import type { Environment, RenderSettings } from '../lib/viewer';
import { hasDraft } from '../lib/workflow';
import type { CadTexts } from '../texts';
import { must } from '../lib/document';
import { formatNumber } from '../lib/numbers';
import { NumberField, PanelSection, SelectField, ToggleField, Vec3Field } from './fields';
import { FEATURE_ICONS } from './Ribbon';
import styles from '../Cad3dApp.module.css';

const OP_ICONS = { add: Plus, cut: Minus, intersect: SquaresIntersect } as const;
const UNIT: Readonly<Record<string, string>> = { length: 'mm', angle: '°', percent: '%', count: '' };

function TextField({
  label,
  value,
  onChange,
  max = 60,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.fieldLabel}>
        {label}
      </label>
      <input
        id={id}
        className={styles.textInput}
        value={value}
        maxLength={max}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      />
    </div>
  );
}

/* ── Operación ───────────────────────────────────────────────────────────────────────────── */

interface FeaturePanelProps {
  readonly tx: CadTexts;
  readonly feature: Feature;
  readonly features: readonly Feature[];
  readonly issue: FeatureIssue | undefined;
  readonly onChange: (fn: (f: Feature) => Feature, key: string) => void;
  readonly onEditSketch: () => void;
  /** Abre el panel de la operación (zonas, aristas o caras elegidas). */
  readonly onEditOperation: () => void;
  readonly onDuplicate: () => void;
  readonly onRemove: () => void;
  readonly onMove: (direction: -1 | 1) => void;
  readonly onToggleSuppress: () => void;
}

function visible(spec: ParamSpec, f: Feature): boolean {
  const p = f.params;
  const custom = p.size === 'custom';
  switch (`${f.kind}.${spec.key}`) {
    case 'box.edgeMode':
      return Number(p.edgeRadius) > 0;
    case 'box.openTop':
    case 'cylinder.openTop':
      return Number(p.shell) > 0;
    case 'hole.diameter':
      return custom;
    case 'hole.depth':
      return p.through === false;
    case 'hole.headDiameter':
    case 'hole.headDepth':
      return custom && p.head !== 'none';
    case 'linearPattern.axis2':
    case 'linearPattern.spacing2':
      return Number(p.count2) > 1;
    default:
      return true;
  }
}

export function FeaturePanel(p: FeaturePanelProps) {
  const { tx, feature: f } = p;
  const spec = FEATURE_SPECS[f.kind];
  const Icon = FEATURE_ICONS[f.kind];
  const index = p.features.findIndex((x) => x.id === f.id);
  const nameId = useId();
  const setParam = (key: string, value: number | boolean | string) => {
    p.onChange((x) => ({ ...x, params: { ...x.params, [key]: value } }), `param-${f.id}-${key}`);
  };
  const centerLabel = (key: 'centerA' | 'centerB') => {
    const axis = String(f.params.axis ?? 'z');
    const pair = axis === 'x' ? ['Y', 'Z'] : axis === 'y' ? ['X', 'Z'] : ['X', 'Y'];
    return format(tx.params[key] ?? key, { axis: pair[key === 'centerA' ? 0 : 1] ?? '' });
  };

  return (
    <div className={styles.panelScroll}>
      <header className={styles.panelHeader}>
        <span className={styles.panelIcon} aria-hidden="true">
          <Icon />
        </span>
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{tx.kinds[f.kind]}</span>
          <label htmlFor={nameId} className={styles.srOnly}>
            {tx.feature.name}
          </label>
          <input
            id={nameId}
            className={styles.nameInput}
            value={f.name}
            maxLength={60}
            onChange={(e) => {
              const name = e.target.value;
              p.onChange((x) => ({ ...x, name }), `name-${f.id}`);
            }}
          />
        </div>
      </header>

      {p.issue && (
        <p className={styles.issueBanner} role="status">
          <AlertTriangle aria-hidden="true" />
          {tx.issues[p.issue]}
        </p>
      )}

      {spec.ops.length > 1 ? (
        <div className={styles.segmented} data-full role="group" aria-label={tx.ops.label}>
          {spec.ops.map((op: BoolOp) => {
            const OpIcon = OP_ICONS[op];
            return (
              <button
                key={op}
                type="button"
                aria-pressed={f.op === op}
                onClick={() => {
                  p.onChange((x) => ({ ...x, op }), `op-${f.id}`);
                }}
              >
                <OpIcon aria-hidden="true" />
                {tx.ops[op]}
              </button>
            );
          })}
        </div>
      ) : spec.group === 'pattern' ? (
        <p className={styles.fieldHint}>{tx.ops.inherited}</p>
      ) : null}

      {hasDraft(f.kind) && (
        <button
          type="button"
          className={spec.group === 'modify' ? styles.primaryButton : styles.ghostButton}
          data-full
          onClick={p.onEditOperation}
        >
          <Icon aria-hidden="true" />
          {spec.group === 'modify'
            ? tx.modify.editSelection
            : format(tx.menu.edit, { kind: tx.kinds[f.kind] })}
        </button>
      )}
      {spec.profile && (
        <button type="button" className={styles.primaryButton} data-full onClick={p.onEditSketch}>
          <PenTool aria-hidden="true" />
          {tx.feature.editSketch}
        </button>
      )}

      <PanelSection title={tx.feature.parameters}>
        <div className={styles.fieldGrid}>
          {spec.params
            .filter((ps) => visible(ps, f))
            .map((ps) => {
              const label =
                ps.key === 'centerA' || ps.key === 'centerB'
                  ? centerLabel(ps.key)
                  : (tx.params[ps.key] ?? ps.key);
              const value = f.params[ps.key];
              if (ps.kind === 'bool')
                return (
                  <ToggleField
                    key={ps.key}
                    label={label}
                    checked={value === true}
                    onChange={(v) => {
                      setParam(ps.key, v);
                    }}
                  />
                );
              if (ps.kind === 'select')
                return (
                  <SelectField
                    key={ps.key}
                    label={label}
                    value={String(value)}
                    options={ps.options.map((o) => ({ value: o, label: tx.options[o] ?? o }))}
                    onChange={(v) => {
                      setParam(ps.key, v);
                    }}
                  />
                );
              if (ps.kind === 'source') {
                const options = p.features
                  .slice(0, index)
                  .filter((x) => isRepeatable(x.kind) && !x.suppressed)
                  .map((x) => ({ value: x.id, label: x.name }));
                return (
                  <SelectField
                    key={ps.key}
                    label={label}
                    value={String(value ?? '')}
                    options={[{ value: '', label: tx.options.sourceNone ?? '' }, ...options]}
                    onChange={(v) => {
                      setParam(ps.key, v);
                    }}
                  />
                );
              }
              return (
                <NumberField
                  key={ps.key}
                  label={label}
                  value={typeof value === 'number' ? value : 0}
                  min={ps.min}
                  max={ps.max}
                  step={ps.step}
                  integer={ps.kind === 'count'}
                  unit={UNIT[ps.kind] ?? ''}
                  onChange={(v) => {
                    setParam(ps.key, v);
                  }}
                />
              );
            })}
        </div>
        {f.kind === 'gear' && (
          <p className={styles.infoLine}>
            <Info aria-hidden="true" />
            <span>
              {format(tx.feature.gearInfo, {
                pitch: formatNumber(gearDims(f.params).pitch, 2),
                outer: formatNumber(gearDims(f.params).outer, 2),
              })}
              <br />
              {tx.feature.gearHint}
            </span>
          </p>
        )}
        {f.kind === 'hole' && (
          <p className={styles.infoLine}>
            <Info aria-hidden="true" />
            <span>
              {(() => {
                const d = holeDims(f.params);
                return f.params.head === 'none' || d.headDepth <= 0
                  ? format(tx.feature.holeInfoPlain, { d: formatNumber(d.d, 2) })
                  : format(tx.feature.holeInfo, {
                      d: formatNumber(d.d, 2),
                      headD: formatNumber(d.headD, 2),
                      headDepth: formatNumber(d.headDepth, 2),
                    });
              })()}
              <br />
              {tx.feature.holeHint}
            </span>
          </p>
        )}
        {spec.group === 'pattern' && <p className={styles.fieldHint}>{tx.feature.patternHint}</p>}
      </PanelSection>

      {spec.placed && (
        <PanelSection title={tx.feature.placement}>
          <Vec3Field
            label={tx.feature.position}
            unit="mm"
            value={f.position}
            onChange={(v) => {
              p.onChange((x) => ({ ...x, position: v }), `pos-${f.id}`);
            }}
          />
          <Vec3Field
            label={tx.feature.rotation}
            unit="°"
            step={15}
            min={-360}
            max={360}
            value={f.rotation}
            onChange={(v) => {
              p.onChange((x) => ({ ...x, rotation: v }), `rot-${f.id}`);
            }}
          />
        </PanelSection>
      )}

      <div className={styles.panelActions}>
        <button type="button" className={styles.ghostButton} onClick={p.onToggleSuppress}>
          {f.suppressed ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          {f.suppressed ? tx.feature.unsuppress : tx.feature.suppress}
        </button>
        <button type="button" className={styles.ghostButton} onClick={p.onDuplicate}>
          <Copy aria-hidden="true" />
          {tx.feature.duplicate}
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => {
            p.onMove(-1);
          }}
          disabled={index <= 0}
          aria-label={tx.feature.moveUp}
          title={tx.feature.moveUp}
        >
          <ArrowUp aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => {
            p.onMove(1);
          }}
          disabled={index >= p.features.length - 1}
          aria-label={tx.feature.moveDown}
          title={tx.feature.moveDown}
        >
          <ArrowDown aria-hidden="true" />
        </button>
        <button type="button" className={styles.dangerButton} onClick={p.onRemove}>
          <Trash aria-hidden="true" />
          {tx.feature.remove}
        </button>
      </div>
    </div>
  );
}

/* ── Pieza ───────────────────────────────────────────────────────────────────────────────── */

const PALETTE = ['#2f7cf6', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#0ea5e9', '#e2e8f0', '#334155'];
const BEDS: readonly (readonly [number, number, number])[] = [
  [180, 180, 180],
  [220, 220, 250],
  [256, 256, 256],
  [300, 300, 400],
];

export function PartPanel({
  tx,
  part,
  mesh,
  quality,
  onChange,
  onQuality,
}: {
  readonly tx: CadTexts;
  readonly part: Part;
  readonly mesh: PartMesh | undefined;
  readonly quality: Quality;
  readonly onChange: (fn: (p: Part) => Part, key: string) => void;
  readonly onQuality: (q: Quality) => void;
}) {
  const [bed, setBed] = useState(1);
  const mat = MATERIALS[part.material];
  const st = mesh?.stats;
  const vol = st ? st.volume / 1000 : 0; // cm³
  const mass = vol * mat.density;
  const bb = st?.bbox ?? null;
  const size = bb ? bb.max.map((v, i) => v - (bb.min[i] ?? 0)) : null;
  const b = BEDS[bed] ?? [0, 0, 0];
  const bedSorted = [...b].sort((x, y) => x - y);
  const fits = size ? [...size].sort((x, y) => x - y).every((v, i) => v <= (bedSorted[i] ?? 0)) : false;
  const filamentM = (vol * 1000) / (Math.PI * 0.875 ** 2) / 1000;
  const fmtMass = (g: number) => (g >= 1000 ? `${formatNumber(g / 1000, 3)} kg` : `${formatNumber(g, 1)} g`);

  return (
    <div className={styles.panelScroll}>
      <header className={styles.panelHeader}>
        <span className={styles.panelSwatch} style={{ background: part.color }} aria-hidden="true" />
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{tx.part.properties}</span>
          <strong className={styles.panelTitle}>{part.name}</strong>
        </div>
      </header>

      <PanelSection title={tx.part.material}>
        <SelectField
          label={tx.part.material}
          value={part.material}
          options={MATERIAL_IDS.map((m) => ({
            value: m,
            label: `${tx.materials[m]} · ${format(tx.part.density, { d: MATERIALS[m].density })}`,
          }))}
          onChange={(m) => {
            onChange((x) => ({ ...x, material: m, color: MATERIALS[m].color }), `material-${part.id}`);
          }}
        />
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{tx.part.color}</span>
          <div className={styles.swatches}>
            {[mat.color, ...PALETTE.filter((c) => c !== mat.color)].map((c, i) => (
              <button
                key={c}
                type="button"
                className={styles.swatchButton}
                style={{ background: c }}
                aria-pressed={part.color.toLowerCase() === c.toLowerCase()}
                aria-label={i === 0 ? tx.part.resetColor : c}
                title={i === 0 ? tx.part.resetColor : c}
                onClick={() => {
                  onChange((x) => ({ ...x, color: c }), `color-${part.id}`);
                }}
              />
            ))}
            <input
              type="color"
              className={styles.colorInput}
              value={part.color}
              aria-label={tx.part.color}
              onChange={(e) => {
                const color = e.target.value;
                onChange((x) => ({ ...x, color }), `color-${part.id}`);
              }}
            />
          </div>
        </div>
      </PanelSection>

      <PanelSection title={tx.part.physical}>
        {st && st.volume > 0 ? (
          <dl className={styles.stats}>
            <div>
              <dt>{tx.part.volume}</dt>
              <dd>{formatNumber(vol, 3)} cm³</dd>
            </div>
            <div>
              <dt>{tx.part.mass}</dt>
              <dd>{fmtMass(mass)}</dd>
            </div>
            <div>
              <dt>{tx.part.area}</dt>
              <dd>{formatNumber(st.area / 100, 2)} cm²</dd>
            </div>
            {size && (
              <div data-wide>
                <dt>{tx.part.size}</dt>
                <dd>{size.map((v) => formatNumber(v, 2)).join(' × ')} mm</dd>
              </div>
            )}
            {st.centroid && (
              <div data-wide>
                <dt>{tx.part.centroid}</dt>
                <dd>({st.centroid.map((v) => formatNumber(v, 2)).join(', ')}) mm</dd>
              </div>
            )}
            <div>
              <dt>{tx.part.triangles}</dt>
              <dd>{st.triangles.toLocaleString(tx.numberLocale)}</dd>
            </div>
          </dl>
        ) : (
          <p className={styles.fieldHint}>{tx.part.empty}</p>
        )}
      </PanelSection>

      <PanelSection title={tx.part.printing} defaultOpen={mat.printable}>
        {!mat.printable ? (
          <p className={styles.fieldHint}>{tx.part.notPrintable}</p>
        ) : (
          st &&
          st.volume > 0 && (
            <dl className={styles.stats}>
              <div data-wide>
                <dt>{tx.part.filament}</dt>
                <dd>
                  {format(tx.part.filamentValue, { m: formatNumber(filamentM, 2), g: formatNumber(mass, 1) })}
                </dd>
              </div>
            </dl>
          )
        )}
        <SelectField
          label={tx.part.bed}
          value={String(bed)}
          options={BEDS.map((d, i) => ({ value: String(i), label: d.join(' × ') + ' mm' }))}
          onChange={(v) => {
            setBed(Number(v));
          }}
        />
        {size && (
          <p className={styles.infoLine} data-tone={fits ? 'ok' : 'warn'}>
            {fits ? <CheckCircle2 aria-hidden="true" /> : <Printer aria-hidden="true" />}
            <span>{format(fits ? tx.part.fits : tx.part.notFits, { bed: b.join(' × ') })}</span>
          </p>
        )}
      </PanelSection>

      <PanelSection title={tx.part.quality}>
        <div className={styles.segmented} data-full role="group" aria-label={tx.part.quality}>
          {QUALITIES.map((q) => (
            <button
              key={q}
              type="button"
              aria-pressed={quality === q}
              onClick={() => {
                onQuality(q);
              }}
            >
              {tx.qualities[q]}
            </button>
          ))}
        </div>
        <p className={styles.fieldHint}>{tx.part.qualityHint}</p>
      </PanelSection>
    </div>
  );
}

/* ── Componente del ensamblaje ───────────────────────────────────────────────────────────── */

export function InstancePanel({
  tx,
  instance: inst,
  parts,
  onChange,
  onDuplicate,
  onRemove,
}: {
  readonly tx: CadTexts;
  readonly instance: Instance;
  readonly parts: readonly Part[];
  readonly onChange: (fn: (i: Instance) => Instance, key: string) => void;
  readonly onDuplicate: () => void;
  readonly onRemove: () => void;
}) {
  const m = inst.motion;
  const setMotion = (patch: Partial<Instance['motion']>, key: string) => {
    onChange((x) => ({ ...x, motion: { ...x.motion, ...patch } }), `motion-${inst.id}-${key}`);
  };
  return (
    <div className={styles.panelScroll}>
      <header className={styles.panelHeader}>
        <span
          className={styles.panelSwatch}
          style={{ background: parts.find((x) => x.id === inst.partId)?.color }}
          aria-hidden="true"
        />
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{tx.assembly.properties}</span>
          <TextField
            label={tx.feature.name}
            value={inst.name}
            onChange={(name) => {
              onChange((x) => ({ ...x, name }), `iname-${inst.id}`);
            }}
          />
        </div>
      </header>
      <SelectField
        label={tx.assembly.part}
        value={inst.partId}
        options={parts.map((x) => ({ value: x.id, label: x.name }))}
        onChange={(partId) => {
          onChange((x) => ({ ...x, partId }), `ipart-${inst.id}`);
        }}
      />
      <PanelSection title={tx.feature.placement}>
        <Vec3Field
          label={tx.feature.position}
          unit="mm"
          value={inst.position}
          onChange={(v) => {
            onChange((x) => ({ ...x, position: v }), `ipos-${inst.id}`);
          }}
        />
        <Vec3Field
          label={tx.feature.rotation}
          unit="°"
          step={15}
          min={-360}
          max={360}
          value={inst.rotation}
          onChange={(v) => {
            onChange((x) => ({ ...x, rotation: v }), `irot-${inst.id}`);
          }}
        />
      </PanelSection>
      <PanelSection title={tx.assembly.motion}>
        <div className={styles.segmented} data-full role="group" aria-label={tx.assembly.motion}>
          {(['none', 'rotate', 'slide'] as MotionType[]).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={m.type === t}
              onClick={() => {
                setMotion({ type: t }, 'type');
              }}
            >
              {t === 'none' ? tx.assembly.motionNone : tx.assembly[t]}
            </button>
          ))}
        </div>
        {m.type !== 'none' && (
          <div className={styles.fieldGrid}>
            <SelectField
              label={tx.assembly.axis}
              value={m.axis}
              options={AXES.map((a) => ({ value: a, label: tx.options[a] ?? a }))}
              onChange={(a: Axis) => {
                setMotion({ axis: a }, 'axis');
              }}
            />
            <NumberField
              label={m.type === 'rotate' ? tx.assembly.rpm : tx.assembly.mms}
              value={m.speed}
              min={-600}
              max={600}
              step={m.type === 'rotate' ? 5 : 1}
              onChange={(v) => {
                setMotion({ speed: v }, 'speed');
              }}
            />
            {m.type === 'slide' && (
              <NumberField
                label={tx.assembly.range}
                value={m.range}
                min={0}
                unit="mm"
                onChange={(v) => {
                  setMotion({ range: v }, 'range');
                }}
              />
            )}
            <NumberField
              label={tx.assembly.phase}
              value={m.phase}
              min={-360}
              max={360}
              step={0.5}
              unit="°"
              onChange={(v) => {
                setMotion({ phase: v }, 'phase');
              }}
            />
          </div>
        )}
      </PanelSection>
      <div className={styles.panelActions}>
        <button
          type="button"
          className={styles.ghostButton}
          onClick={() => {
            onChange((x) => ({ ...x, hidden: !x.hidden }), `ihide-${inst.id}`);
          }}
        >
          {inst.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          {inst.hidden ? tx.assembly.show : tx.assembly.hidden}
        </button>
        <button type="button" className={styles.ghostButton} onClick={onDuplicate}>
          <Copy aria-hidden="true" />
          {tx.assembly.duplicate}
        </button>
        <button type="button" className={styles.dangerButton} onClick={onRemove}>
          <Trash aria-hidden="true" />
          {tx.assembly.remove}
        </button>
      </div>
    </div>
  );
}

/* ── Vista general del ensamblaje ────────────────────────────────────────────────────────── */

export interface BomRow {
  readonly part: Part;
  readonly count: number;
  readonly unitMass: number;
}

export function AssemblyPanel({
  tx,
  explode,
  onExplode,
  playing,
  onPlay,
  onRestart,
  speed,
  onSpeed,
  interference,
  checking,
  onCheck,
  instances,
  bom,
  onBom,
}: {
  readonly tx: CadTexts;
  readonly explode: number;
  readonly onExplode: (v: number) => void;
  readonly playing: boolean;
  readonly onPlay: () => void;
  readonly onRestart: () => void;
  readonly speed: number;
  readonly onSpeed: (v: number) => void;
  readonly interference: readonly Interference[] | null;
  readonly checking: boolean;
  readonly onCheck: () => void;
  readonly instances: readonly Instance[];
  readonly bom: readonly BomRow[];
  readonly onBom: () => void;
}) {
  const names = new Map(instances.map((i) => [i.id, i.name]));
  const fmtMass = (g: number) => (g >= 1000 ? `${formatNumber(g / 1000, 3)} kg` : `${formatNumber(g, 1)} g`);
  const total = bom.reduce((n, r) => n + r.unitMass * r.count, 0);
  return (
    <div className={styles.panelScroll}>
      <header className={styles.panelHeader}>
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{tx.modes.assembly}</span>
          <strong className={styles.panelTitle}>{tx.assembly.overview}</strong>
        </div>
      </header>
      <PanelSection title={tx.assembly.explode}>
        <label className={styles.rangeField}>
          <span>{tx.assembly.explode}</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => {
              onExplode(Number(e.target.value));
            }}
          />
          <output>{Math.round(explode * 100)} %</output>
        </label>
      </PanelSection>
      <PanelSection title={tx.assembly.simulate}>
        <div className={styles.panelActions}>
          <button type="button" className={styles.primaryButton} onClick={onPlay}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? tx.assembly.pause : tx.assembly.play}
          </button>
          <button type="button" className={styles.ghostButton} onClick={onRestart}>
            <RefreshCw aria-hidden="true" />
            {tx.assembly.restart}
          </button>
        </div>
        <label className={styles.rangeField}>
          <span>{tx.assembly.speed}</span>
          <input
            type="range"
            min={0.1}
            max={4}
            step={0.1}
            value={speed}
            onChange={(e) => {
              onSpeed(Number(e.target.value));
            }}
          />
          <output>{formatNumber(speed, 1)}×</output>
        </label>
        <p className={styles.fieldHint}>{tx.assembly.motionHint}</p>
      </PanelSection>
      <PanelSection title={tx.assembly.interference}>
        <button type="button" className={styles.ghostButton} data-full onClick={onCheck} disabled={checking}>
          {checking ? (
            <Loader2 aria-hidden="true" className={styles.spin} />
          ) : (
            <ShieldAlert aria-hidden="true" />
          )}
          {checking ? tx.assembly.checking : tx.assembly.check}
        </button>
        {interference && (
          <div role="status">
            {interference.length === 0 ? (
              <p className={styles.infoLine} data-tone="ok">
                <CheckCircle2 aria-hidden="true" />
                <span>{tx.assembly.none}</span>
              </p>
            ) : (
              <>
                <p className={styles.infoLine} data-tone="warn">
                  <AlertTriangle aria-hidden="true" />
                  <span>{format(tx.assembly.found, { n: interference.length })}</span>
                </p>
                <ul className={styles.plainList}>
                  {interference.map((it) => (
                    <li key={`${it.a}-${it.b}`}>
                      {format(tx.assembly.pair, {
                        a: names.get(it.a) ?? '?',
                        b: names.get(it.b) ?? '?',
                        v: formatNumber(it.volume, 2),
                      })}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </PanelSection>
      <PanelSection title={tx.assembly.bom}>
        <div className={styles.tableWrap}>
          <table className={styles.bom}>
            <thead>
              <tr>
                {tx.assembly.bomCols.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bom.map((r, i) => (
                <tr key={r.part.id}>
                  <td>{i + 1}</td>
                  <td>
                    <span className={styles.swatch} style={{ background: r.part.color }} aria-hidden="true" />{' '}
                    {r.part.name}
                  </td>
                  <td>{r.count}</td>
                  <td>{tx.materials[r.part.material]}</td>
                  <td>{fmtMass(r.unitMass)}</td>
                  <td>{fmtMass(r.unitMass * r.count)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={5}>
                  {tx.assembly.total}
                </th>
                <td>{fmtMass(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <button type="button" className={styles.ghostButton} data-full onClick={onBom} disabled={!bom.length}>
          <Download aria-hidden="true" />
          {tx.assembly.bomDownload}
        </button>
      </PanelSection>
    </div>
  );
}

/* ── Render ──────────────────────────────────────────────────────────────────────────────── */

export function RenderPanel({
  tx,
  settings,
  onChange,
  onCapture,
  busy,
}: {
  readonly tx: CadTexts;
  readonly settings: RenderSettings;
  readonly onChange: (s: RenderSettings) => void;
  readonly onCapture: () => void;
  readonly busy: boolean;
}) {
  return (
    <div className={styles.panelScroll}>
      <header className={styles.panelHeader}>
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{tx.modes.render}</span>
          <strong className={styles.panelTitle}>{tx.render.title}</strong>
        </div>
      </header>
      <p className={styles.fieldHint}>{tx.render.hint}</p>
      <SelectField
        label={tx.render.environment}
        value={settings.environment}
        options={(['studio', 'dark', 'neutral'] as Environment[]).map((e) => ({
          value: e,
          label: tx.render[e],
        }))}
        onChange={(environment) => {
          onChange({ ...settings, environment });
        }}
      />
      <label className={styles.rangeField}>
        <span>{tx.render.exposure}</span>
        <input
          type="range"
          min={0.4}
          max={2}
          step={0.05}
          value={settings.exposure}
          onChange={(e) => {
            onChange({ ...settings, exposure: Number(e.target.value) });
          }}
        />
        <output>{formatNumber(settings.exposure, 2)}</output>
      </label>
      <ToggleField
        label={tx.render.shadows}
        checked={settings.shadows}
        onChange={(shadows) => {
          onChange({ ...settings, shadows });
        }}
      />
      <ToggleField
        label={tx.render.turntable}
        checked={settings.turntable}
        onChange={(turntable) => {
          onChange({ ...settings, turntable });
        }}
      />
      <button type="button" className={styles.primaryButton} data-full onClick={onCapture} disabled={busy}>
        {busy ? <Loader2 aria-hidden="true" className={styles.spin} /> : <Camera aria-hidden="true" />}
        {busy ? tx.render.capturing : tx.render.capture}
      </button>
    </div>
  );
}

/* ── Plano ───────────────────────────────────────────────────────────────────────────────── */

export function DrawingPanel({
  tx,
  doc,
  autoScale,
  onChange,
  onExport,
  busy,
}: {
  readonly tx: CadTexts;
  readonly doc: CadDocument;
  readonly autoScale: number | null;
  readonly onChange: (fn: (d: DrawingSettings) => DrawingSettings, key: string) => void;
  readonly onExport: (format: 'pdf' | 'png') => void;
  readonly busy: boolean;
}) {
  const d = doc.drawing;
  const targets = [
    ...doc.parts.map((p) => ({ value: p.id, label: p.name })),
    ...(doc.instances.length ? [{ value: 'assembly', label: tx.drawing.assembly }] : []),
  ];
  return (
    <div className={styles.panelScroll}>
      <header className={styles.panelHeader}>
        <div className={styles.panelHeaderText}>
          <span className={styles.eyebrow}>{tx.modes.drawing}</span>
          <strong className={styles.panelTitle}>{tx.drawing.title}</strong>
        </div>
      </header>
      <SelectField
        label={tx.drawing.target}
        value={d.target || must(doc.parts[0]).id}
        options={targets}
        onChange={(target) => {
          onChange((x) => ({ ...x, target }), 'dtarget');
        }}
      />
      <div className={styles.segmented} data-full role="group" aria-label={tx.drawing.sheet}>
        {(['A4', 'A3'] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={d.sheet === s}
            onClick={() => {
              onChange((x) => ({ ...x, sheet: s }), 'dsheet');
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <SelectField
        label={tx.drawing.scale}
        value={String(d.scale)}
        options={[
          { value: '0', label: format(tx.drawing.auto, { s: autoScale ? scaleLabel(autoScale) : '—' }) },
          ...STANDARD_SCALES.map((s) => ({ value: String(s), label: scaleLabel(s) })),
        ]}
        onChange={(v) => {
          onChange((x) => ({ ...x, scale: Number(v) }), 'dscale');
        }}
      />
      <SelectField
        label={tx.drawing.projection}
        value={d.projection}
        options={[
          { value: 'first', label: tx.drawing.first },
          { value: 'third', label: tx.drawing.third },
        ]}
        onChange={(projection) => {
          onChange((x) => ({ ...x, projection }), 'dproj');
        }}
      />
      <TextField
        label={tx.drawing.author}
        value={d.author}
        onChange={(author) => {
          onChange((x) => ({ ...x, author }), 'dauthor');
        }}
      />
      <TextField
        label={tx.drawing.number}
        value={d.number}
        onChange={(number) => {
          onChange((x) => ({ ...x, number }), 'dnumber');
        }}
      />
      <ToggleField
        label={tx.drawing.dimensions}
        checked={d.dimensions}
        onChange={(dimensions) => {
          onChange((x) => ({ ...x, dimensions }), 'ddims');
        }}
      />
      <div className={styles.panelActions}>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => {
            onExport('pdf');
          }}
          disabled={busy}
        >
          <FileDown aria-hidden="true" />
          {tx.drawing.pdf}
        </button>
        <button
          type="button"
          className={styles.ghostButton}
          onClick={() => {
            onExport('png');
          }}
          disabled={busy}
        >
          <Image aria-hidden="true" />
          {tx.drawing.png}
        </button>
      </div>
    </div>
  );
}

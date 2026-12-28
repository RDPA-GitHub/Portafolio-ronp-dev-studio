import { Check, Lock, Wifi } from 'lucide-react';
import { useState } from 'react';
import type { ServiceId } from '../data/servicesCatalog';
import type { PreviewStage } from './model';
import type { PortalProjectTexts, PortalTexts } from './texts';
import styles from './PortalPreview.module.css';

interface Props {
  readonly service: ServiceId;
  readonly stage: PreviewStage;
  readonly texts: PortalTexts;
  readonly project: PortalProjectTexts;
}

/**
 * Vista previa del producto según el avance: bocetos → diseño aprobado → versión funcional (se
 * puede tocar) → en línea. Mientras no funciona es decorativa (inerte y oculta a lectores de
 * pantalla: la etapa ya se anuncia en el rótulo).
 */
export function PortalPreview({ service, stage, texts, project }: Props) {
  const [picked, setPicked] = useState<readonly number[]>([]);
  const working = stage >= 3;
  const p = project.preview;

  return (
    <figure className={styles.preview}>
      <figcaption className={styles.caption}>
        <span className={styles.label}>{texts.preview.label}</span>
        <span className={styles.stage} data-stage={stage}>
          {texts.preview.stages[stage]}
        </span>
      </figcaption>
      <div
        key={stage}
        className={styles.device}
        data-kind={service}
        data-stage={stage}
        inert={!working}
        aria-hidden={!working || undefined}
        aria-label={working ? `${texts.preview.version}: ${p.app}` : undefined}
        role={working ? 'group' : undefined}
      >
        {stage === 0 ? (
          <p className={styles.empty}>{texts.preview.empty}</p>
        ) : (
          <>
            <div className={styles.chrome}>
              {service === 'mobile' ? (
                <span className={styles.statusBar}>
                  <span>9:41</span>
                  <Wifi aria-hidden="true" focusable="false" />
                </span>
              ) : (
                <span className={styles.address}>
                  <Lock aria-hidden="true" focusable="false" />
                  {p.address}
                </span>
              )}
              {stage === 4 && <span className={styles.live}>{texts.preview.live}</span>}
            </div>
            <div className={styles.screen}>
              <div className={styles.appBar}>
                <span className={styles.appName}>{p.app}</span>
                <span className={styles.counter}>
                  {p.counter} <b>{picked.length}</b>
                </span>
              </div>
              {service === 'systems' && (
                <span className={styles.sideNav} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              )}
              <p className={styles.heading}>{p.heading}</p>
              <ul className={styles.items}>
                {p.items.map((item, i) => {
                  const on = picked.includes(i);
                  return (
                    <li key={item} className={styles.item} data-n={i}>
                      <span className={styles.thumb} aria-hidden="true" />
                      <span className={styles.itemName}>{item}</span>
                      <span className={styles.level} aria-hidden="true" />
                      {on && <span className={styles.done}>{p.actionDone}</span>}
                      <button
                        type="button"
                        className={styles.action}
                        aria-pressed={on}
                        aria-label={`${p.action} · ${item}`}
                        tabIndex={working ? undefined : -1}
                        onClick={() => {
                          setPicked(on ? picked.filter((x) => x !== i) : [...picked, i]);
                        }}
                      >
                        {on && <Check aria-hidden="true" focusable="false" />}
                        {p.action}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </div>
      <p className={styles.note}>{working ? texts.preview.tryIt : texts.preview.note}</p>
    </figure>
  );
}

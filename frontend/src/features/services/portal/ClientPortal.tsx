import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Gift,
  Hourglass,
  LoaderCircle,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  ThumbsUp,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Button, ButtonLink } from '../../../components/ui/Button/Button';
import { useSceneActivity } from '../../../hooks/useSceneActivity';
import { format, localePath } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { SERVICES } from '../data/servicesCatalog';
import {
  activity,
  approve,
  CHANGE_REASONS,
  changesFor,
  GROUPS,
  initialSim,
  MAX_CHANGES,
  moveTo,
  requestChange,
  snapshot,
  type GateId,
  type PortalEvent,
  type ScheduledTask,
  type Sim,
  type TaskState,
} from './model';
import { PortalPreview } from './PortalPreview';
import { PORTAL_TEXTS, type PortalProjectTexts, type PortalTexts } from './texts';
import styles from './ClientPortal.module.css';

type TabId = 'client' | 'pending' | 'phases' | 'done' | 'activity';
const TABS: readonly TabId[] = ['client', 'pending', 'phases', 'done', 'activity'];
const GATES: readonly GateId[] = ['proposal', 'design', 'final'];
/** Duración de cada paso al simular el avance. */
const STEP_MS = 1100;
/** Eventos visibles en «Actividad». */
const MAX_EVENTS = 12;

const reducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const STATE_ICON: Readonly<Record<TaskState, typeof Check>> = {
  done: Check,
  doing: LoaderCircle,
  todo: Circle,
  waiting: Hourglass,
};

function taskTitle(task: ScheduledTask, t: PortalTexts, project: PortalProjectTexts): string {
  if (task.id === 'adjustment') return format(t.adjustment, { reason: t.reasons[task.reason ?? 'look'] });
  if (task.gate) return t.gates[task.gate].title;
  const common = t.tasks as Readonly<Record<string, string>>;
  const own = project.tasks as Readonly<Record<string, string>>;
  return common[task.id] ?? own[task.id] ?? task.id;
}

/** Barra decorativa: el valor ya está escrito como texto al lado. */
const bar = (percent: number) => ({ '--value': String(percent / 100) }) as CSSProperties;

/**
 * Portal del cliente (simulación): la misma idea del monitoreo de proyectos llevada a la vista del
 * cliente. El visitante elige un tipo de proyecto, mueve la línea de tiempo (o simula el avance) y
 * responde las revisiones: aprobar deja seguir; pedir un cambio agrega un ajuste y corre el resto.
 *
 * - La simulación se detiene en cada revisión pendiente y espera al visitante (pestaña «Tu parte»).
 * - Sin reproducción automática; fuera de pantalla o con la pestaña oculta, la simulación espera.
 * - Movimiento reducido: sin transiciones; todo sigue funcionando a mano.
 */
export function ClientPortal() {
  const { locale } = useI18n();
  const t = PORTAL_TEXTS[locale];
  const ids = useId();
  const [reduced] = useState(reducedMotion);
  const [sim, setSim] = useState<Sim>(() => initialSim('web'));
  const [tab, setTab] = useState<TabId>('client');
  const [playing, setPlaying] = useState(false);
  /** Al detenerse en una revisión, responderla retoma la simulación. */
  const [resume, setResume] = useState(false);
  const [asking, setAsking] = useState<GateId | null>(null);
  const [openPhase, setOpenPhase] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  useSceneActivity(root);

  const project = t.projects[sim.service];
  const snap = useMemo(() => snapshot(sim), [sim]);
  const events = useMemo(() => activity(sim, snap.tasks), [sim, snap.tasks]);
  const stateOf = (task: ScheduledTask): TaskState => snap.states.get(task.key) ?? 'todo';
  const title = (task: ScheduledTask) => taskTitle(task, t, project);
  const waiting = snap.counts.waiting > 0;
  const eventText = (event: PortalEvent) => {
    if (event.kind === 'approved') return event.task.gate ? t.gates[event.task.gate].approved : '';
    if (event.kind === 'change') {
      return format(t.events.change, {
        phase: t.phases[event.task.phase],
        reason: t.reasons[event.task.reason ?? 'look'],
      });
    }
    return format(t.events[event.kind], { task: title(event.task) });
  };
  const latest = events[0];

  /** Un paso más; al llegar a una revisión pendiente (o al final) se detiene. */
  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      if (root.current && 'paused' in root.current.dataset) return;
      const next = moveTo(sim, sim.step + 1);
      const after = snapshot(next);
      setSim(next);
      if (next.step >= after.reachable) {
        setPlaying(false);
        if (!after.finished) {
          setResume(true);
          setTab('client');
        }
      }
    }, STEP_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [playing, sim]);

  const update = (next: Sim) => {
    setSim(next);
    setAsking(null);
  };

  const play = () => {
    if (snap.finished) {
      update({ ...initialSim(sim.service), step: 0, approved: [] });
      setPlaying(true);
      return;
    }
    if (sim.step >= snap.reachable) {
      setResume(true);
      setTab('client');
      return;
    }
    setPlaying(true);
  };

  const answer = (next: Sim) => {
    update(next);
    if (resume) {
      setResume(false);
      setPlaying(true);
    }
  };

  const selectTab = (id: TabId, focus = false) => {
    setTab(id);
    if (focus) tabRefs.current[id]?.focus();
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.indexOf(tab);
    const target =
      event.key === 'ArrowRight'
        ? TABS[(index + 1) % TABS.length]
        : event.key === 'ArrowLeft'
          ? TABS[(index - 1 + TABS.length) % TABS.length]
          : event.key === 'Home'
            ? TABS[0]
            : event.key === 'End'
              ? TABS[TABS.length - 1]
              : undefined;
    if (!target) return;
    event.preventDefault();
    selectTab(target, true);
  };

  const pending = snap.tasks
    .filter((task) => stateOf(task) !== 'done')
    .sort((a, b) => {
      const rank: Record<TaskState, number> = { waiting: 0, doing: 1, todo: 2, done: 3 };
      return rank[stateOf(a)] - rank[stateOf(b)] || a.start - b.start;
    });
  const done = snap.tasks.filter((task) => stateOf(task) === 'done').sort((a, b) => b.end - a.end);
  const phaseName = snap.current ? t.phases[snap.current] : t.timeline.finishedPhase;
  const expanded = openPhase ?? snap.current;

  const taskRow = (task: ScheduledTask) => {
    const state = stateOf(task);
    const Icon = STATE_ICON[state];
    return (
      <li key={task.key} className={styles.task} data-state={state}>
        <span className={styles.chip} data-state={state}>
          <Icon aria-hidden="true" focusable="false" />
          {t.states[state]}
        </span>
        <span className={styles.taskBody}>
          <span className={styles.taskTitle}>{title(task)}</span>
          <span className={styles.taskMeta}>
            {t.phases[task.phase]} · {t.who}:{' '}
            <strong>{task.gate && task.id !== 'adjustment' ? t.owners.client : t.owners.team}</strong>
            {task.deliverable && (
              <span className={styles.delivery}>
                <Gift aria-hidden="true" focusable="false" />
                {t.deliverable}
              </span>
            )}
          </span>
        </span>
        {state === 'waiting' && tab !== 'client' && (
          <Button
            size="sm"
            variant="primary"
            className={styles.taskAction}
            onClick={() => {
              selectTab('client');
            }}
          >
            {t.client.review}
          </Button>
        )}
      </li>
    );
  };

  const gateCard = (gate: GateId) => {
    const task = snap.tasks.find((x) => x.key === gate);
    if (!task) return null;
    const state = stateOf(task);
    const adjustments = snap.tasks.filter((x) => x.id === 'adjustment' && x.gate === gate);
    const adjusting = adjustments.find((x) => stateOf(x) !== 'done' && sim.step >= x.start);
    const count = changesFor(sim, gate);
    const status = adjusting
      ? t.client.adjusting
      : state === 'done'
        ? t.client.approved
        : state === 'waiting'
          ? t.gates[gate].review
          : t.client.upcoming;
    return (
      <li key={gate} className={styles.gate} data-state={adjusting ? 'doing' : state}>
        <span className={styles.gateIcon} aria-hidden="true">
          {state === 'done' ? (
            <Check />
          ) : adjusting ? (
            <Pencil />
          ) : state === 'waiting' ? (
            <Hourglass />
          ) : (
            <Circle />
          )}
        </span>
        <div className={styles.gateBody}>
          <h4 className={styles.gateTitle}>{t.gates[gate].title}</h4>
          <p className={styles.gateStatus}>{status}</p>
          {count > 0 && <p className={styles.gateMeta}>{format(t.client.changesMade, { n: count })}</p>}
          {state === 'waiting' && !adjusting && (
            <div className={styles.gateActions}>
              <Button
                size="sm"
                variant="primary"
                iconStart={<ThumbsUp aria-hidden="true" />}
                onClick={() => {
                  answer(approve(sim, gate));
                }}
              >
                {t.client.approve}
              </Button>
              <Button
                size="sm"
                iconStart={<Pencil aria-hidden="true" />}
                aria-expanded={asking === gate}
                aria-controls={`${ids}-reasons-${gate}`}
                disabled={count >= MAX_CHANGES}
                onClick={() => {
                  setAsking(asking === gate ? null : gate);
                }}
              >
                {t.client.requestChange}
              </Button>
              {count >= MAX_CHANGES && <p className={styles.gateMeta}>{t.client.limit}</p>}
            </div>
          )}
          {asking === gate && state === 'waiting' && (
            <div
              id={`${ids}-reasons-${gate}`}
              className={styles.reasons}
              role="group"
              aria-label={t.client.reasonsLabel}
            >
              <p className={styles.reasonsLabel}>{t.client.reasonsLabel}</p>
              {CHANGE_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className={styles.reason}
                  onClick={() => {
                    answer(requestChange(sim, gate, reason));
                  }}
                >
                  {t.reasons[reason]}
                </button>
              ))}
              <button
                type="button"
                className={styles.reasonCancel}
                onClick={() => {
                  setAsking(null);
                }}
              >
                {t.client.cancel}
              </button>
            </div>
          )}
        </div>
      </li>
    );
  };

  const panel = () => {
    switch (tab) {
      case 'client':
        return (
          <>
            <p className={styles.panelIntro}>{t.client.intro}</p>
            <ol className={styles.gates}>{GATES.map(gateCard)}</ol>
          </>
        );
      case 'pending':
        return pending.length ? (
          <ul className={styles.tasks}>{pending.map(taskRow)}</ul>
        ) : (
          <p className={styles.empty}>{t.empty.pending}</p>
        );
      case 'done':
        return done.length ? (
          <ul className={styles.tasks}>{done.map(taskRow)}</ul>
        ) : (
          <p className={styles.empty}>{t.empty.done}</p>
        );
      case 'phases':
        return (
          <ol className={styles.phases}>
            {snap.phases.map((phase) => {
              const open = expanded === phase.id;
              const listId = `${ids}-phase-${phase.id}`;
              return (
                <li key={phase.id} className={styles.phase} data-state={phase.state}>
                  <button
                    type="button"
                    className={styles.phaseHead}
                    aria-expanded={open}
                    aria-controls={listId}
                    onClick={() => {
                      setOpenPhase(open ? '' : phase.id);
                    }}
                  >
                    <span className={styles.phaseName}>
                      {t.phases[phase.id]}
                      {phase.group !== 'development' && (
                        <span className={styles.groupTag}>{t.groups[phase.group]}</span>
                      )}
                    </span>
                    <span className={styles.phaseMeta}>
                      {format(t.phaseCount, { done: phase.done, total: phase.total })} · {phase.percent} %
                    </span>
                    <span className={styles.chip} data-state={phase.state}>
                      {t.states[phase.state]}
                    </span>
                    <ChevronDown className={styles.phaseChevron} aria-hidden="true" focusable="false" />
                    <span className={styles.miniBar} style={bar(phase.percent)} aria-hidden="true" />
                  </button>
                  {open && (
                    <ul id={listId} className={styles.tasks}>
                      {phase.tasks.map(taskRow)}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        );
      case 'activity':
        return events.length ? (
          <ol className={styles.events}>
            {events.slice(0, MAX_EVENTS).map((event) => (
              <li key={event.key} className={styles.event} data-kind={event.kind}>
                <span className={styles.eventDot} aria-hidden="true" />
                <span className={styles.eventText}>{eventText(event)}</span>
                <span className={styles.eventStep}>{format(t.eventStep, { n: event.at })}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.empty}>{t.empty.activity}</p>
        );
    }
  };

  const kpis: readonly { id: keyof PortalTexts['kpis']; value: string; tab: TabId }[] = [
    { id: 'done', value: `${String(snap.counts.done)} / ${String(snap.counts.all)}`, tab: 'done' },
    { id: 'left', value: String(snap.counts.left), tab: 'pending' },
    { id: 'waiting', value: String(snap.counts.waiting), tab: 'client' },
    { id: 'deliverables', value: String(snap.counts.deliverables), tab: 'activity' },
  ];

  return (
    <div
      ref={root}
      className={styles.portal}
      data-playing={playing || undefined}
      data-reduced={reduced || undefined}
      data-finished={snap.finished || undefined}
    >
      <div className={styles.top}>
        <span className={styles.logo} aria-hidden="true">
          R
        </span>
        <p className={styles.portalName}>
          <strong>{t.portalLabel}</strong>
          <span>{t.brand}</span>
        </p>
        <span className={styles.sample}>{t.sampleBadge}</span>
        <div className={styles.switch} role="group" aria-label={t.serviceLabel}>
          {SERVICES.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={sim.service === id}
              className={styles.switchOption}
              onClick={() => {
                if (sim.service === id) return;
                setPlaying(false);
                setResume(false);
                setOpenPhase(null);
                setTab('client');
                update(initialSim(id));
              }}
            >
              <Icon aria-hidden="true" focusable="false" />
              {t.projects[id].tab}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.hero}>
        <div className={styles.heroText}>
          <h3 className={styles.project}>
            {project.project}
            <span className={styles.percent}>{snap.groups.development} %</span>
          </h3>
          <p className={styles.description}>{project.description}</p>
          <progress
            className={styles.progress}
            value={snap.groups.development}
            max={100}
            aria-label={t.progressLabel}
            aria-valuetext={format(t.progressValue, { n: snap.groups.development })}
          />
        </div>
        <ul className={styles.groups} aria-label={t.progressLabel}>
          {GROUPS.map((group) => (
            <li key={group} data-group={group}>
              <span className={styles.groupName}>{t.groups[group]}</span>
              <span className={styles.groupValue}>{snap.groups[group]} %</span>
              <span className={styles.miniBar} style={bar(snap.groups[group])} aria-hidden="true" />
            </li>
          ))}
        </ul>
        <p className={styles.note}>{t.progressNote}</p>
      </div>

      <ul className={styles.kpis} aria-label={t.kpiLabel}>
        {kpis.map((kpi) => (
          <li key={kpi.id}>
            <button
              type="button"
              className={styles.kpi}
              data-kpi={kpi.id}
              data-alert={(kpi.id === 'waiting' && waiting) || undefined}
              aria-pressed={tab === kpi.tab}
              onClick={() => {
                selectTab(kpi.tab);
              }}
            >
              <span key={kpi.value} className={styles.kpiValue}>
                {kpi.value}
              </span>
              <span className={styles.kpiLabel}>{t.kpis[kpi.id]}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className={styles.timeline}>
        <label className={styles.timelineLabel} htmlFor={`${ids}-time`}>
          {t.timeline.label}
        </label>
        <input
          id={`${ids}-time`}
          className={styles.range}
          type="range"
          min={0}
          max={snap.total}
          step={1}
          value={sim.step}
          aria-valuetext={`${format(t.timeline.step, { n: sim.step, total: snap.total })} · ${phaseName}`}
          style={
            {
              '--value': String(sim.step / snap.total),
              '--reach': String(snap.reachable / snap.total),
            } as CSSProperties
          }
          onChange={(event) => {
            setPlaying(false);
            update(moveTo(sim, Number(event.currentTarget.value)));
          }}
        />
        <div className={styles.controls} role="group" aria-label={t.timeline.controls}>
          <Button
            size="sm"
            aria-label={t.timeline.back}
            iconStart={<ChevronLeft aria-hidden="true" />}
            disabled={sim.step === 0}
            onClick={() => {
              setPlaying(false);
              update(moveTo(sim, sim.step - 1));
            }}
          >
            <span className={styles.srOnly}>{t.timeline.back}</span>
          </Button>
          <Button
            size="sm"
            variant="primary"
            iconStart={playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            onClick={() => {
              if (playing) {
                setPlaying(false);
                setResume(false);
              } else play();
            }}
          >
            {playing ? t.timeline.pause : t.timeline.play}
          </Button>
          <Button
            size="sm"
            aria-label={t.timeline.forward}
            iconStart={<ChevronRight aria-hidden="true" />}
            disabled={sim.step >= snap.reachable}
            onClick={() => {
              setPlaying(false);
              update(moveTo(sim, sim.step + 1));
            }}
          >
            <span className={styles.srOnly}>{t.timeline.forward}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            iconStart={<RotateCcw aria-hidden="true" />}
            onClick={() => {
              setPlaying(false);
              setResume(false);
              setOpenPhase(null);
              update({ ...initialSim(sim.service), step: 0, approved: [] });
            }}
          >
            {t.timeline.restart}
          </Button>
        </div>
        <p className={styles.status} aria-live={playing ? 'off' : 'polite'}>
          <span>{format(t.timeline.step, { n: sim.step, total: snap.total })}</span>
          <span>{snap.current ? format(t.timeline.phase, { phase: phaseName }) : phaseName}</span>
          {waiting && <strong className={styles.waitingNote}>{t.timeline.waiting}</strong>}
          {!waiting && !snap.finished && !playing && <span className={styles.hint}>{t.timeline.hint}</span>}
        </p>
      </div>

      <div className={styles.body}>
        <div className={styles.detail}>
          <div className={styles.tabs} role="tablist" aria-label={t.tabsLabel}>
            {TABS.map((id) => (
              <button
                key={id}
                ref={(node) => {
                  tabRefs.current[id] = node;
                }}
                type="button"
                role="tab"
                id={`${ids}-tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`${ids}-panel`}
                tabIndex={tab === id ? 0 : -1}
                className={styles.tab}
                onKeyDown={onTabKey}
                onClick={() => {
                  selectTab(id);
                }}
              >
                {t.tabs[id]}
                {id === 'client' && waiting && (
                  <span className={styles.badge} aria-hidden="true">
                    {snap.counts.waiting}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div
            id={`${ids}-panel`}
            className={styles.panel}
            role="tabpanel"
            aria-labelledby={`${ids}-tab-${tab}`}
            tabIndex={0}
          >
            {panel()}
          </div>
        </div>

        <div className={styles.side}>
          {latest?.at === sim.step && (
            <div key={latest.key} className={styles.toast} aria-hidden="true">
              <span className={styles.toastIcon}>R</span>
              <span className={styles.toastBody}>
                <strong>{t.brand}</strong>
                <span>{eventText(latest)}</span>
              </span>
            </div>
          )}
          <PortalPreview
            key={sim.service}
            service={sim.service}
            stage={snap.stage}
            texts={t}
            project={project}
          />
          {snap.finished && (
            <div className={styles.finished}>
              <p className={styles.finishedTitle}>{t.finished.title}</p>
              <p>{t.finished.text}</p>
            </div>
          )}
          <ButtonLink
            className={styles.cta}
            variant={snap.finished ? 'primary' : 'secondary'}
            to={localePath(locale, '/contacto')}
            iconEnd={<ArrowRight aria-hidden="true" />}
          >
            {t.cta}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

import type { ServiceId } from '../data/servicesCatalog';

/*
 * Modelo del portal del cliente (simulación). Sigue las reglas del monitoreo de proyectos:
 * - el % del proyecto mide SOLO el desarrollo; integraciones y publicación se informan aparte;
 * - cada tarea tiene estado (hecho · en curso · pendiente · espera respuesta) y responsable.
 *
 * El tiempo es un contador de «pasos» sin unidad: no promete plazos. Las aprobaciones del cliente
 * detienen el reloj hasta que el visitante responde, y pedir un cambio agrega una tarea de ajuste
 * y corre todo lo que viene después.
 */

export type Group = 'development' | 'integration' | 'deployment';
export type PhaseId = 'discovery' | 'design' | 'build' | 'integrations' | 'quality' | 'launch';
export type GateId = 'proposal' | 'design' | 'final';
export type ChangeReason = 'look' | 'texts' | 'feature';
export type TaskState = 'done' | 'doing' | 'todo' | 'waiting';
/** 0 sin versión · 1 bocetos · 2 diseño aprobado · 3 versión funcional · 4 en línea. */
export type PreviewStage = 0 | 1 | 2 | 3 | 4;

/** Tareas comunes a todo proyecto. */
export type CommonTaskId = 'kickoff' | 'scope' | 'wireframes' | 'visual' | 'firstVersion' | 'autoTests';
/** Tareas cuyo nombre depende del tipo de proyecto. */
export type ServiceTaskId = 'build1' | 'build2' | 'build3' | 'integration' | 'devices' | 'setup' | 'publish';
export type TaskId = CommonTaskId | ServiceTaskId | GateId;

export const PHASES: readonly { readonly id: PhaseId; readonly group: Group }[] = [
  { id: 'discovery', group: 'development' },
  { id: 'design', group: 'development' },
  { id: 'build', group: 'development' },
  { id: 'integrations', group: 'integration' },
  { id: 'quality', group: 'development' },
  { id: 'launch', group: 'deployment' },
];

export const GROUPS: readonly Group[] = ['development', 'integration', 'deployment'];
export const CHANGE_REASONS: readonly ChangeReason[] = ['look', 'texts', 'feature'];
/** Pasos que toma cada ajuste pedido. */
export const ADJUSTMENT_STEPS = 2;
/** Cambios que se pueden pedir por revisión dentro de la simulación (acota la línea de tiempo). */
export const MAX_CHANGES = 2;

export interface PlanTask {
  readonly id: TaskId;
  readonly phase: PhaseId;
  /** Aprobación del cliente: espera al visitante en lugar de avanzar sola. */
  readonly gate?: GateId;
  /** Paso en que empieza (en una aprobación: paso en que se pide). */
  readonly start: number;
  /** Paso en que termina (en una aprobación, igual a start). */
  readonly end: number;
  /** El cliente recibe algo al terminar (cuenta en «Entregas recibidas»). */
  readonly deliverable?: boolean;
  /** Etapa de la vista previa que habilita al terminar (o al aprobarse). */
  readonly unlocks?: PreviewStage;
}

/** Plan base: el mismo esqueleto para los tres tipos de proyecto (cambian los nombres). */
export const PLAN: readonly PlanTask[] = [
  { id: 'kickoff', phase: 'discovery', start: 0, end: 1 },
  { id: 'scope', phase: 'discovery', start: 1, end: 3, deliverable: true },
  { id: 'proposal', phase: 'discovery', gate: 'proposal', start: 3, end: 3 },
  { id: 'wireframes', phase: 'design', start: 3, end: 5, deliverable: true, unlocks: 1 },
  { id: 'visual', phase: 'design', start: 5, end: 7, deliverable: true },
  { id: 'design', phase: 'design', gate: 'design', start: 7, end: 7, unlocks: 2 },
  { id: 'build1', phase: 'build', start: 7, end: 10 },
  { id: 'build2', phase: 'build', start: 8, end: 11 },
  { id: 'build3', phase: 'build', start: 10, end: 13 },
  { id: 'firstVersion', phase: 'build', start: 12, end: 14, deliverable: true, unlocks: 3 },
  { id: 'integration', phase: 'integrations', start: 11, end: 14 },
  { id: 'autoTests', phase: 'quality', start: 12, end: 15 },
  { id: 'devices', phase: 'quality', start: 14, end: 16, deliverable: true },
  { id: 'final', phase: 'quality', gate: 'final', start: 16, end: 16 },
  { id: 'setup', phase: 'launch', start: 14, end: 16 },
  { id: 'publish', phase: 'launch', start: 16, end: 18, deliverable: true, unlocks: 4 },
];

export const PLAN_LENGTH = 18;
/** Paso inicial: la propuesta ya está aprobada y el diseño espera la revisión del visitante. */
export const INITIAL_STEP = 7;
export const INITIAL_APPROVED: readonly GateId[] = ['proposal'];

export interface Change {
  readonly gate: GateId;
  readonly reason: ChangeReason;
}

export interface Sim {
  readonly service: ServiceId;
  readonly step: number;
  readonly approved: readonly GateId[];
  readonly changes: readonly Change[];
}

export function initialSim(service: ServiceId): Sim {
  return { service, step: INITIAL_STEP, approved: INITIAL_APPROVED, changes: [] };
}

export interface ScheduledTask {
  /** Id único (los ajustes: `adjust-<gate>-<n>`). */
  readonly key: string;
  readonly id: TaskId | 'adjustment';
  readonly phase: PhaseId;
  readonly group: Group;
  readonly gate?: GateId;
  readonly reason?: ChangeReason;
  readonly start: number;
  readonly end: number;
  readonly deliverable: boolean;
  readonly unlocks: PreviewStage;
}

const groupOf = (phase: PhaseId): Group => PHASES.find((p) => p.id === phase)?.group ?? 'development';
const gatesOf = () => PLAN.filter((t) => t.gate);

/** Calendario efectivo: cada ajuste pedido corre lo que viene después de su revisión. */
export function schedule(changes: readonly Change[]): ScheduledTask[] {
  const count = (gate: GateId) => changes.filter((c) => c.gate === gate).length;
  /** Atraso acumulado por las revisiones anteriores (o iguales, si `inclusive`) a un paso. */
  const delayBefore = (at: number, inclusive: boolean) =>
    gatesOf()
      .filter((g) => (inclusive ? g.start <= at : g.start < at))
      .reduce((sum, g) => sum + (g.gate ? count(g.gate) : 0) * ADJUSTMENT_STEPS, 0);

  const tasks: ScheduledTask[] = [];
  for (const task of PLAN) {
    const base = {
      id: task.id,
      phase: task.phase,
      group: groupOf(task.phase),
      deliverable: task.deliverable ?? false,
      unlocks: task.unlocks ?? 0,
    } as const;
    if (task.gate) {
      const before = task.start + delayBefore(task.start, false);
      changes
        .filter((c) => c.gate === task.gate)
        .forEach((change, n) => {
          const start = before + n * ADJUSTMENT_STEPS;
          tasks.push({
            key: `adjust-${task.gate ?? ''}-${String(n + 1)}`,
            id: 'adjustment',
            phase: task.phase,
            group: groupOf(task.phase),
            gate: change.gate,
            reason: change.reason,
            start,
            end: start + ADJUSTMENT_STEPS,
            deliverable: false,
            unlocks: 0,
          });
        });
      const at = before + count(task.gate) * ADJUSTMENT_STEPS;
      tasks.push({ ...base, key: task.id, gate: task.gate, start: at, end: at });
    } else {
      const delay = delayBefore(task.start, true);
      tasks.push({ ...base, key: task.id, start: task.start + delay, end: task.end + delay });
    }
  }
  return tasks;
}

export const totalSteps = (changes: readonly Change[]) => PLAN_LENGTH + changes.length * ADJUSTMENT_STEPS;

/** Último paso al que puede llegar el reloj: la primera revisión sin aprobar lo detiene. */
export function reachableStep(sim: Sim, tasks: readonly ScheduledTask[] = schedule(sim.changes)) {
  const waiting = tasks
    .filter((t) => t.gate && t.id !== 'adjustment' && !sim.approved.includes(t.gate))
    .map((t) => t.start);
  return Math.min(totalSteps(sim.changes), ...waiting);
}

/** Fracción terminada de una tarea en un paso (0 a 1). */
export function fraction(task: ScheduledTask, sim: Sim): number {
  if (task.gate && task.id !== 'adjustment') return sim.approved.includes(task.gate) ? 1 : 0;
  if (task.end <= task.start) return sim.step >= task.end ? 1 : 0;
  return Math.min(1, Math.max(0, (sim.step - task.start) / (task.end - task.start)));
}

export function stateOf(task: ScheduledTask, sim: Sim): TaskState {
  if (task.gate && task.id !== 'adjustment') {
    if (sim.approved.includes(task.gate)) return 'done';
    return sim.step >= task.start ? 'waiting' : 'todo';
  }
  const f = fraction(task, sim);
  return f >= 1 ? 'done' : f > 0 ? 'doing' : 'todo';
}

export interface PhaseSummary {
  readonly id: PhaseId;
  readonly group: Group;
  readonly state: TaskState;
  readonly percent: number;
  readonly done: number;
  readonly total: number;
  readonly tasks: readonly ScheduledTask[];
}

export interface Snapshot {
  readonly tasks: readonly ScheduledTask[];
  readonly states: ReadonlyMap<string, TaskState>;
  readonly total: number;
  readonly reachable: number;
  /** % de cada grupo; el del proyecto es el de desarrollo. */
  readonly groups: Readonly<Record<Group, number>>;
  readonly counts: {
    readonly done: number;
    readonly left: number;
    readonly waiting: number;
    readonly deliverables: number;
    readonly all: number;
  };
  readonly phases: readonly PhaseSummary[];
  /** Fase actual: la primera sin terminar (null si el proyecto terminó). */
  readonly current: PhaseId | null;
  readonly stage: PreviewStage;
  readonly finished: boolean;
}

const percentOf = (values: readonly number[]) =>
  values.length === 0 ? 0 : Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100);

export function snapshot(sim: Sim): Snapshot {
  const tasks = schedule(sim.changes);
  const states = new Map(tasks.map((t) => [t.key, stateOf(t, sim)] as const));
  const state = (t: ScheduledTask) => states.get(t.key) ?? 'todo';
  const groups = Object.fromEntries(
    GROUPS.map((g) => [g, percentOf(tasks.filter((t) => t.group === g).map((t) => fraction(t, sim)))]),
  ) as Record<Group, number>;
  const phases = PHASES.map(({ id, group }): PhaseSummary => {
    const own = tasks.filter((t) => t.phase === id);
    const list = own.map(state);
    const done = list.filter((s) => s === 'done').length;
    const phaseState: TaskState =
      done === own.length
        ? 'done'
        : list.includes('waiting')
          ? 'waiting'
          : list.some((s) => s !== 'todo')
            ? 'doing'
            : 'todo';
    return {
      id,
      group,
      state: phaseState,
      percent: percentOf(own.map((t) => fraction(t, sim))),
      done,
      total: own.length,
      tasks: own,
    };
  });
  const all = [...states.values()];
  const doneTasks = tasks.filter((t) => state(t) === 'done');
  const finished = all.every((s) => s === 'done');
  return {
    tasks,
    states,
    total: totalSteps(sim.changes),
    reachable: reachableStep(sim, tasks),
    groups,
    counts: {
      done: doneTasks.length,
      left: all.length - doneTasks.length,
      waiting: all.filter((s) => s === 'waiting').length,
      deliverables: doneTasks.filter((t) => t.deliverable).length,
      all: all.length,
    },
    phases,
    current: phases.find((p) => p.state !== 'done')?.id ?? null,
    stage: doneTasks.reduce<PreviewStage>((max, t) => (t.unlocks > max ? t.unlocks : max), 0),
    finished,
  };
}

export type EventKind = 'started' | 'done' | 'waiting' | 'change' | 'approved';

export interface PortalEvent {
  readonly key: string;
  readonly at: number;
  readonly kind: EventKind;
  readonly task: ScheduledTask;
}

/** Actividad del proyecto hasta el paso actual, de la más reciente a la más antigua. */
export function activity(sim: Sim, tasks: readonly ScheduledTask[] = schedule(sim.changes)): PortalEvent[] {
  const events: PortalEvent[] = [];
  const add = (at: number, kind: EventKind, task: ScheduledTask) => {
    if (at <= sim.step) events.push({ key: `${task.key}-${kind}-${String(at)}`, at, kind, task });
  };
  for (const task of tasks) {
    if (task.gate && task.id !== 'adjustment') {
      const adjustments = tasks.filter((t) => t.id === 'adjustment' && t.gate === task.gate);
      // Cada ronda de revisión: se pide revisar, y el visitante pidió un cambio o aprobó.
      adjustments.forEach((adj) => {
        add(adj.start, 'waiting', task);
        add(adj.start, 'change', adj);
      });
      if (sim.step >= task.start) add(task.start, 'waiting', task);
      if (sim.approved.includes(task.gate)) add(task.start, 'approved', task);
      continue;
    }
    if (task.end - task.start >= 2 && sim.step > task.start) add(task.start, 'started', task);
    if (sim.step >= task.end) add(task.end, 'done', task);
  }
  const order: Record<EventKind, number> = { done: 0, started: 1, waiting: 2, change: 3, approved: 4 };
  return events.sort((a, b) => b.at - a.at || order[b.kind] - order[a.kind]);
}

/**
 * Mueve el reloj. Hacia adelante no pasa la primera revisión pendiente; hacia atrás deshace lo que
 * el visitante hizo después del paso de destino (aprobaciones y cambios pedidos).
 */
export function moveTo(sim: Sim, step: number): Sim {
  const target = Math.max(0, Math.min(Math.round(step), reachableStep(sim)));
  if (target >= sim.step) return { ...sim, step: target };
  const tasks = schedule(sim.changes);
  const seen = new Map<GateId, number>();
  const changes = sim.changes.filter((c) => {
    const n = (seen.get(c.gate) ?? 0) + 1;
    seen.set(c.gate, n);
    const adjustment = tasks.find((t) => t.key === `adjust-${c.gate}-${String(n)}`);
    return adjustment !== undefined && target >= adjustment.start;
  });
  const next = schedule(changes);
  const approved = sim.approved.filter(
    (gate) => target >= (next.find((t) => t.key === gate)?.start ?? Number.POSITIVE_INFINITY),
  );
  return { ...sim, step: target, changes, approved };
}

export function approve(sim: Sim, gate: GateId): Sim {
  if (sim.approved.includes(gate)) return sim;
  return { ...sim, approved: [...sim.approved, gate] };
}

export function changesFor(sim: Sim, gate: GateId) {
  return sim.changes.filter((c) => c.gate === gate).length;
}

export function requestChange(sim: Sim, gate: GateId, reason: ChangeReason): Sim {
  if (sim.approved.includes(gate) || changesFor(sim, gate) >= MAX_CHANGES) return sim;
  return { ...sim, changes: [...sim.changes, { gate, reason }] };
}

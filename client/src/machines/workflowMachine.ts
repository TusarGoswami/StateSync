import { setup, assign } from 'xstate';
import type { WorkflowStep } from '../types';

export interface WorkflowContext {
  templateId: string;
  targetMarginPct: number;
  taxRatePct: number;
  notes: string;
  publishedAt: string | null;
}

export type WorkflowEvent =
  | { type: 'SELECT_TEMPLATE'; templateId: string }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'GO_TO_STEP'; step: WorkflowStep }
  | { type: 'UPDATE_DRAFT'; patch: Partial<Omit<WorkflowContext, 'publishedAt'>> }
  | { type: 'MARK_PUBLISHED'; publishedAt: string };

/**
 * 4-step Dashboard Designer workflow state machine (XState v5).
 * Serialized via `actor.getPersistedSnapshot()` and rehydrated across devices.
 */
export const workflowMachine = setup({
  types: {
    context: {} as WorkflowContext,
    events: {} as WorkflowEvent,
  },
  actions: {
    setTemplate: assign(({ event }) =>
      event.type === 'SELECT_TEMPLATE' ? { templateId: event.templateId } : {}
    ),
    updateDraft: assign(({ context, event }) =>
      event.type === 'UPDATE_DRAFT' ? { ...context, ...event.patch } : {}
    ),
    setPublished: assign(({ event }) =>
      event.type === 'MARK_PUBLISHED' ? { publishedAt: event.publishedAt } : {}
    ),
  },
}).createMachine({
  id: 'dashboardWorkflow',
  initial: 'widgets',
  context: {
    templateId: 'sales-analytics',
    targetMarginPct: 28,
    taxRatePct: 8.5,
    notes: 'Q4 board review draft — verify APAC numbers before publish.',
    publishedAt: null,
  },
  on: {
    GO_TO_STEP: [
      { guard: ({ event }) => event.step === 'template', target: '.template' },
      { guard: ({ event }) => event.step === 'widgets', target: '.widgets' },
      { guard: ({ event }) => event.step === 'configure', target: '.configure' },
      { guard: ({ event }) => event.step === 'publish', target: '.publish' },
    ],
    UPDATE_DRAFT: { actions: 'updateDraft' },
    MARK_PUBLISHED: { target: '.publish', actions: 'setPublished' },
  },
  states: {
    template: {
      on: {
        SELECT_TEMPLATE: { actions: 'setTemplate' },
        NEXT_STEP: 'widgets',
      },
    },
    widgets: {
      on: {
        PREV_STEP: 'template',
        NEXT_STEP: 'configure',
      },
    },
    configure: {
      on: {
        PREV_STEP: 'widgets',
        NEXT_STEP: 'publish',
      },
    },
    publish: {
      on: {
        PREV_STEP: 'configure',
      },
    },
  },
});

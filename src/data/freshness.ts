import table from './freshness.json';

/** The states the app itself uses. */
export type State = 'high_recent_exposure' | 'recently_trained' | 'moderate' | 'fresh';

export interface Muscle {
  id: string;
  name: string;
  states: State[];
  daysSince: number[];
}

export const muscles = table.muscles as Muscle[];

export const stateLabel: Record<State, string> = {
  high_recent_exposure: 'Tired',
  recently_trained: 'Tired',
  moderate: 'Recovering',
  fresh: 'Fresh',
};

export const stateToken: Record<State, 'madder' | 'ochre' | 'verdigris'> = {
  high_recent_exposure: 'madder',
  recently_trained: 'madder',
  moderate: 'ochre',
  fresh: 'verdigris',
};

export function describe(muscle: Muscle, day: number): string {
  const state = muscle.states[day] ?? 'fresh';
  const days = muscle.daysSince[day] ?? 0;
  return `${stateLabel[state]}, trained ${days} ${days === 1 ? 'day' : 'days'} ago`;
}

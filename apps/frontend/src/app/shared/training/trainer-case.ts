import { EdgeShape } from './case-look';

// What a case's picture shows: every colour, only the yellow, or the cube with the pieces of its step.
export type CaseLook = 'permutation' | 'orientation' | 'cross' | 'first-layer' | 'two-layers';

export interface TrainerCase {
  // Stored with each drill: never rename one, and a case shared by two sets keeps one id.
  id: string;
  // Cubers use the English name in every language, except for the first steps of a beginner.
  name: string;
  // The name is then a key: trainer.lbl.<name>.
  translated?: boolean;
  // Another name it is searched by.
  alias?: string;
  // The first one is taught.
  algorithms: string[];
  // The corners do not matter yet: the picture greys them.
  edgesOnly?: boolean;
  // The corners only go to their places here: their yellow is greyed, a later step turns it up.
  turnedLater?: boolean;
  // Where it differs from the rest of its set.
  picture?: CaseLook;
}

// Cases of a long set that look alike.
export interface CaseGroup {
  shape: EdgeShape;
  cases: TrainerCase[];
}

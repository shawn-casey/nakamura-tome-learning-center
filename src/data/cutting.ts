// Stable ids for the Cutting lesson steps, used for progress marks (cut:<id>).
// The first seven lessons keep their original numeric ids so marks saved before
// the turret steps were added still count.
export const CUT_STEP_IDS = ['turret', 'drill', '0', '1', '2', '3', '4', '5', '6'] as const;
export type CutStepId = (typeof CUT_STEP_IDS)[number];

import { DEMO_PROFILES, demoData } from './features/settings/demo/demo-data';
import { ALGORITHM_SETS } from './features/trainer/algorithm-sets';

// Here, as a feature may not import another: the demo writes the trainer's case ids by hand.
it.each(DEMO_PROFILES)('trains cases the trainer knows: %s', (profile) => {
  const known = new Set(
    ALGORITHM_SETS.flatMap((set) => set.cases.map((each) => `${set.id} ${each.id}`)),
  );
  const drilled = demoData(profile, 'Demo', Date.now()).drills;

  expect(drilled.length).toBeGreaterThan(0);
  expect(drilled.filter(({ setId, caseId }) => !known.has(`${setId} ${caseId}`))).toEqual([]);
});

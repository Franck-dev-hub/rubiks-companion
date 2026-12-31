export interface DrillExit {
  // Where Quit leads.
  link: string[];
  params: { caseId: string } | null;
  title: string;
}

export function drillExit(set: string, caseId: string | undefined): DrillExit {
  if (set === 'due') {
    return { link: ['/trainer'], params: null, title: 'trainer.review' };
  }

  return {
    link: ['/trainer', set, ...(caseId === undefined ? [] : ['case'])],
    params: caseId === undefined ? null : { caseId },
    title: `trainer.sets.${set}.name`,
  };
}

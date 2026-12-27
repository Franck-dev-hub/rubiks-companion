// The user's own words on how to recognise a case. Same sync shape as a solve, keyed by the case.
export interface CaseNote {
  // The case's id: a case holds one note.
  id: string;
  text: string;
  createdAt: number;
  updatedAt: number;
  // Set when the user goes back to the app's words.
  deletedAt: number | null;
}

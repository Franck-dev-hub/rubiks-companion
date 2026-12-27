// The records the user keeps in an order of their own: cubes and sessions.
export interface Listed {
  deletedAt: number | null;
  createdAt: number;
  order: number;
}

export function alive<T extends Listed>(records: T[]): T[] {
  return records
    .filter((record) => record.deletedAt === null)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

// Records saved before the order existed keep their creation order.
export function withOrder<T extends Omit<Listed, 'order'> & { order?: number }>(
  records: T[],
): (T & Listed)[] {
  return records.map((record) => ({ ...record, order: record.order ?? record.createdAt }));
}

export function nextOrder(records: Listed[]): number {
  return Math.max(0, ...records.map((record) => record.order)) + 1;
}

export function fresh(now: number): Omit<Listed, 'order'> & { updatedAt: number } {
  return { createdAt: now, updatedAt: now, deletedAt: null };
}

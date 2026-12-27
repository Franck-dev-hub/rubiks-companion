import { Injectable, effect, signal } from '@angular/core';

const STORAGE_KEY = 'trainer-favourites';

// The methods and sets pinned on top of the path's lists, the first pinned first.
@Injectable({ providedIn: 'root' })
export class TrainerFavouritesService {
  private readonly ids = signal<readonly string[]>(stored());

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(this.ids())));
  }

  has(id: string): boolean {
    return this.ids().includes(id);
  }

  toggle(id: string): void {
    this.ids.update((ids) => (ids.includes(id) ? ids.filter((each) => each !== id) : [...ids, id]));
  }

  pinned<T>(items: readonly T[], idOf: (item: T) => string): T[] {
    const ids = this.ids();
    const rank = (item: T): number => {
      const index = ids.indexOf(idOf(item));

      return index === -1 ? ids.length : index;
    };

    return [...items].sort((a, b) => rank(a) - rank(b));
  }
}

function stored(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

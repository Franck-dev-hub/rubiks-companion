import { Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

/** Whether the current page asks for the whole main area, menus kept: `data: { flush: true }`. */
export function flushRoute(): Signal<boolean> {
  const router = inject(Router);

  return toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        let route = router.routerState.snapshot.root;
        while (route.firstChild) {
          route = route.firstChild;
        }

        return route.data['flush'] === true;
      }),
    ),
    { initialValue: false },
  );
}

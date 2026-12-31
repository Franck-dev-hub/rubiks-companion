import { Signal, computed, inject } from '@angular/core';
import { AppEnvironment, AppVersionService } from '../../core/version/app-version.service';

// Until 1.0.0 an update may wipe the data. In prod, `dev` means the version is not read yet: no warning.
// The site's version is the git tag, with its `v`; a native build's has none.
export function isBeforeV1(version: string, environment: AppEnvironment): boolean {
  return /^v?0\./.test(version) || (version === 'dev' && environment === 'dev');
}

export function beforeV1(): Signal<boolean> {
  const app = inject(AppVersionService);

  return computed(() => isBeforeV1(app.version(), app.environment()));
}

import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from './language.service';

// "/trainer" becomes "/fr/trainer". Impure: the link follows a change of language.
@Pipe({ name: 'appLink', pure: false })
export class AppLinkPipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(path: string): string {
    return `/${this.language.language()}${path}`;
  }
}

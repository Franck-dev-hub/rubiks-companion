import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { UndoToast } from '../../core/undo-toast';
import { CubeIcon } from '../../shared/cubes/cube-icon';
import { CubesService } from '../../shared/cubes/cubes.service';

// The picked cube and the way to time it, with the undo above, never over it.
@Component({
  selector: 'app-cubes-foot',
  imports: [AppLinkPipe, CubeIcon, RouterLink, TranslocoPipe, UndoToast],
  templateUrl: './cubes-foot.html',
  styleUrl: './cubes-foot.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubesFoot {
  protected readonly cubes = inject(CubesService);
}

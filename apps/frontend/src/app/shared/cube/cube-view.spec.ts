import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { CubeView } from './cube-view';

describe('CubeView', () => {
  let fixture: ComponentFixture<CubeView>;
  let element: HTMLElement;

  beforeAll(stubDialog);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [CubeView, ...translocoTesting()],
      providers: [...translocoTestingProviders, provideRouter([])],
    });
    fixture = TestBed.createComponent(CubeView);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    fixture.componentInstance.open();
    fixture.detectChanges();
  });

  it('shows the cube, and leads to its solving page', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    expect(element.querySelectorAll('.cube-net__sticker')).toHaveLength(54);

    (element.querySelector('.cube-view__primary') as HTMLButtonElement).click();

    expect(navigate).toHaveBeenCalledWith('/en-GB/solve');
    expect(element.querySelector('.cube-view')?.hasAttribute('open')).toBe(false);
  });
});

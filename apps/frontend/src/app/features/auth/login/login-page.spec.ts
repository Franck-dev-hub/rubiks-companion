import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService, LoginFailure } from '../../../core/auth/auth.service';
import { DEFAULT_LANGUAGE } from '../../../core/i18n/languages';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import auth from '../../../../../public/i18n/auth/en-GB.json';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  it('asks for the 2FA code after the right password, then sends it with the login', async () => {
    const answers: (LoginFailure | null)[] = ['code_required', null];
    const login = vi.fn(() => Promise.resolve(answers.shift() ?? null));
    TestBed.configureTestingModule({
      imports: [
        LoginPage,
        ...translocoTesting({ [DEFAULT_LANGUAGE]: {}, [`auth/${DEFAULT_LANGUAGE}`]: auth }),
      ],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        // The header asks who is signed in: no one.
        { provide: AuthService, useValue: { login, load: () => Promise.resolve(false) } },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.nativeElement as HTMLElement;
    const submit = async (): Promise<void> => {
      page.querySelector('form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const type = (autocomplete: string, value: string): void => {
      const input = page.querySelector<HTMLInputElement>(`input[autocomplete="${autocomplete}"]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    fixture.detectChanges();
    expect(page.querySelector('input[autocomplete="one-time-code"]')).toBeNull();

    await submit();
    expect(login).not.toHaveBeenCalled();
    expect(page.querySelectorAll('.field__error')).toHaveLength(2);

    type('username', 'user');
    type('current-password', 'secret');
    await submit();
    expect(page.querySelector('.field__error')).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    const code = page.querySelector<HTMLInputElement>('input[autocomplete="one-time-code"]');
    expect(code).not.toBeNull();

    type('one-time-code', ' 123456 ');
    await submit();
    expect(login).toHaveBeenLastCalledWith('user', 'secret', false, '123456', false);
    expect(navigate).toHaveBeenCalled();
  });
});

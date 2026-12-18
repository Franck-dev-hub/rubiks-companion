import { TestBed } from '@angular/core/testing';
import { AppVersionService } from './app-version.service';

describe('AppVersionService', () => {
  async function load(answer: () => Promise<Response>) {
    const fetchVersion = vi.fn(answer);
    vi.stubGlobal('fetch', fetchVersion);
    const service = TestBed.inject(AppVersionService);
    await new Promise((resolve) => setTimeout(resolve));

    return { service, fetchVersion };
  }

  afterEach(() => vi.unstubAllGlobals());

  it('reads the deployed version once, and its major part', async () => {
    const { service, fetchVersion } = await load(async () =>
      Response.json({ version: 'v0.1.2-rc.1' }),
    );

    expect(service.version()).toBe('v0.1.2-rc.1');
    expect(service.major()).toBe('v0');
    expect(fetchVersion).toHaveBeenCalledExactlyOnceWith('/version.json', { cache: 'no-store' });
  });

  it('falls back to dev when the answer has no version', async () => {
    const { service } = await load(async () => Response.json({}));

    expect(service.version()).toBe('dev');
    expect(service.major()).toBe('dev');
  });

  it('falls back to dev when the answer is not JSON', async () => {
    const { service } = await load(async () => new Response('<!doctype html>'));

    expect(service.version()).toBe('dev');
  });

  it('falls back to dev when the request fails', async () => {
    const { service } = await load(async () => {
      throw new TypeError('Failed to fetch');
    });

    expect(service.version()).toBe('dev');
  });

  it('falls back to dev on an error status', async () => {
    const { service } = await load(async () =>
      Response.json({ version: 'v9.9.9' }, { status: 404 }),
    );

    expect(service.version()).toBe('dev');
  });
});

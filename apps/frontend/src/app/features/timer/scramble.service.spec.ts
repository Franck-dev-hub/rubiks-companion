import { TestBed } from '@angular/core/testing';
import { SCRAMBLE_GENERATOR, ScrambleService } from './scramble.service';

describe('ScrambleService', () => {
  it('hands out scrambles in order, one ready in advance', async () => {
    let count = 0;
    const generator = vi.fn(async () => `scramble ${++count}`);
    TestBed.configureTestingModule({
      providers: [{ provide: SCRAMBLE_GENERATOR, useValue: generator }],
    });
    const service = TestBed.inject(ScrambleService);

    expect(await service.next('333')).toBe('scramble 1');
    expect(await service.next('333')).toBe('scramble 2');
    expect(generator).toHaveBeenCalledTimes(3);
  });

  it('replaces a prepared scramble that failed', async () => {
    let count = 0;
    const generator = vi.fn(async () => {
      count++;
      if (count === 2) {
        throw new Error('worker failed');
      }

      return `scramble ${count}`;
    });
    TestBed.configureTestingModule({
      providers: [{ provide: SCRAMBLE_GENERATOR, useValue: generator }],
    });
    const service = TestBed.inject(ScrambleService);

    expect(await service.next('333')).toBe('scramble 1');
    expect(await service.next('333')).toBe('scramble 4');
  });

  it('drops a scramble prepared for another event', async () => {
    const generator = vi.fn(async (event: string) => `${event} scramble`);
    TestBed.configureTestingModule({
      providers: [{ provide: SCRAMBLE_GENERATOR, useValue: generator }],
    });
    const service = TestBed.inject(ScrambleService);

    expect(await service.next('333')).toBe('333 scramble');
    expect(await service.next('pyram')).toBe('pyram scramble');
    expect(generator.mock.calls.map(([event]) => event)).toEqual(['333', '333', 'pyram', 'pyram']);
  });
});

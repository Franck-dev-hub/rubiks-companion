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

    expect(await service.next()).toBe('scramble 1');
    expect(await service.next()).toBe('scramble 2');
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

    expect(await service.next()).toBe('scramble 1');
    expect(await service.next()).toBe('scramble 4');
  });
});

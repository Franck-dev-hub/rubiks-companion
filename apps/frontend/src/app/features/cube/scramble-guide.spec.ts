import { TestBed } from '@angular/core/testing';
import { CUBE_SOLVER, CubeSolver } from './cube-pattern';
import { SOLVED_FACELETS, turn } from './facelets';
import { ScrambleGuide } from './scramble-guide';
import { SmartCubeService } from './smart-cube.service';

describe('ScrambleGuide', () => {
  let solver: ReturnType<typeof vi.fn<CubeSolver>>;
  let cube: SmartCubeService;
  let guide: ScrambleGuide;

  function play(move: string): void {
    cube.facelets.update((facelets) => turn(facelets, move));
    cube.moves.next({ move, hostMs: 0, cubeMs: null });
  }

  beforeEach(() => {
    solver = vi.fn<CubeSolver>(async () => ['D2', 'B']);
    TestBed.configureTestingModule({
      providers: [ScrambleGuide, { provide: CUBE_SOLVER, useValue: solver }],
    });
    cube = TestBed.inject(SmartCubeService);
    cube.status.set('connected');
    guide = TestBed.inject(ScrambleGuide);
  });

  it('follows the scramble from a solved cube, move by move', () => {
    guide.follow("R U2 F'");
    play('R');
    play('U');

    expect(guide.path()).toEqual(['U', "F'"]);
    play('U');
    play("F'");
    expect(guide.path()).toEqual([]);
    expect(solver).not.toHaveBeenCalled();
  });

  it('works the way out again after a wrong move', async () => {
    guide.follow("R U2 F'");
    play('L');

    await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
    expect(solver).toHaveBeenCalledWith(turn(SOLVED_FACELETS, 'L'), "R U2 F'");
  });

  it('works the way out from a cube that is not solved', async () => {
    cube.facelets.set(turn(SOLVED_FACELETS, 'F'));
    guide.follow("R U2 F'");

    await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
  });

  it('follows nothing without a connected cube', () => {
    cube.status.set('idle');
    guide.follow("R U2 F'");

    expect(guide.path()).toBeNull();
  });
});

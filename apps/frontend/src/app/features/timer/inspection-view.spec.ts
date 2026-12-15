import { inspectionView } from './inspection-view';

describe('inspectionView', () => {
  it('counts the seconds left with the countdown', () => {
    expect(inspectionView(6_000, true)).toMatchObject({
      stage: 'inspecting',
      secondsLeft: 9,
      call: null,
    });
    expect(inspectionView(14_001, true)).toMatchObject({ secondsLeft: 1 });
  });

  it('gives only the judge calls without the countdown', () => {
    expect(inspectionView(7_999, false)).toMatchObject({ secondsLeft: null, call: null });
    expect(inspectionView(8_000, false)).toMatchObject({ call: 8 });
    expect(inspectionView(12_500, false)).toMatchObject({ call: 12 });
  });

  it('turns to +2 at 15 seconds and DNF at 17, countdown or not', () => {
    expect(inspectionView(15_000, false).stage).toBe('plus-two');
    expect(inspectionView(16_999, true).stage).toBe('plus-two');
    expect(inspectionView(17_000, true)).toMatchObject({ stage: 'dnf', progress: 1 });
  });
});

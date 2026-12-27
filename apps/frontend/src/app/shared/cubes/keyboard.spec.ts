import { digitIndex, faceForKey, gridMove, iconColumns } from './keyboard';

describe('keyboard', () => {
  it('moves in a grid, wrapping left and right but not up and down', () => {
    expect(gridMove('ArrowRight', 3, 8, 4)).toBe(4);
    expect(gridMove('ArrowRight', 7, 8, 4)).toBe(0);
    expect(gridMove('ArrowLeft', 0, 8, 4)).toBe(7);
    expect(gridMove('ArrowDown', 1, 8, 4)).toBe(5);
    expect(gridMove('ArrowDown', 5, 8, 4)).toBe(5);
    expect(gridMove('ArrowUp', 1, 8, 4)).toBe(1);
    expect(gridMove('End', 1, 8, 4)).toBe(7);
    expect(gridMove('a', 1, 8, 4)).toBeNull();
  });

  it('reads an NxN icon as a square grid and any other shape as a line', () => {
    expect(iconColumns(9)).toBe(3);
    expect(iconColumns(49)).toBe(7);
    expect(iconColumns(5)).toBe(1);
  });

  it('picks a face by its letter, or by turning around the cube', () => {
    expect(faceForKey('b', 'F')).toBe('B');
    expect(faceForKey('U', 'D')).toBe('U');
    expect(faceForKey('ArrowRight', 'R')).toBe('B');
    expect(faceForKey('ArrowRight', 'B')).toBe('L');
    expect(faceForKey('ArrowUp', 'U')).toBe('B');
    expect(faceForKey('x', 'F')).toBeNull();
  });

  it('turns keys 1 to 9 into a place', () => {
    expect(digitIndex('1')).toBe(0);
    expect(digitIndex('9')).toBe(8);
    expect(digitIndex('0')).toBeNull();
  });
});

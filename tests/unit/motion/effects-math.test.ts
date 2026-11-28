import { describe, expect, it } from 'vitest';
import { clampProgress, parallaxRange, railFillValue, PARALLAX_PERCENT } from '../../../src/motion/effects/math';

describe('clampProgress', () => {
  it.each([
    [-0.5, 0],
    [0, 0],
    [0.42, 0.42],
    [1, 1],
    [3, 1],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
  ])('clamps %s to %s', (input, expected) => {
    expect(clampProgress(input)).toBe(expected);
  });
});

describe('railFillValue', () => {
  it('formats with 3 decimals and clamps', () => {
    expect(railFillValue(0.5)).toBe('0.500');
    expect(railFillValue(1.7)).toBe('1.000');
    expect(railFillValue(-1)).toBe('0.000');
  });
});

describe('parallaxRange', () => {
  it('is symmetric around rest and subtle by default', () => {
    expect(parallaxRange()).toEqual({ from: -PARALLAX_PERCENT, to: PARALLAX_PERCENT });
    expect(PARALLAX_PERCENT).toBeLessThanOrEqual(5);
  });
  it('treats negative input as magnitude', () => {
    expect(parallaxRange(-4)).toEqual({ from: -4, to: 4 });
  });
});

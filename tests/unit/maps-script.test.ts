import { describe, expect, it } from 'vitest';
import { stripStep, tabKeyTarget } from '../../src/scripts/maps';

describe('tabKeyTarget', () => {
  it('moves right and left with wrap-around', () => {
    expect(tabKeyTarget('ArrowRight', 0, 3)).toBe(1);
    expect(tabKeyTarget('ArrowRight', 2, 3)).toBe(0);
    expect(tabKeyTarget('ArrowLeft', 0, 3)).toBe(2);
    expect(tabKeyTarget('ArrowLeft', 2, 3)).toBe(1);
  });
  it('jumps to the ends with Home and End', () => {
    expect(tabKeyTarget('Home', 2, 3)).toBe(0);
    expect(tabKeyTarget('End', 0, 3)).toBe(2);
  });
  it('ignores other keys and empty tablists', () => {
    expect(tabKeyTarget('Enter', 1, 3)).toBeUndefined();
    expect(tabKeyTarget('ArrowRight', 0, 0)).toBeUndefined();
  });
});

describe('stripStep', () => {
  it('steps one card plus the gap, rounded', () => {
    expect(stripStep(300.4, 16)).toBe(316);
  });
  it('never steps less than 1px', () => {
    expect(stripStep(0, 0)).toBe(1);
  });
});

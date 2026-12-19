import { describe, expect, it } from 'vitest';
import { markDev } from '../../src/parsers/graph.js';

describe('markDev', () => {
  it('returns nodes reachable only from dev roots, and terminates on cycles', () => {
    const nodes = new Map<string, string[]>([
      ['a', ['b']],
      ['b', ['a']],
      ['d', ['e']],
      ['e', []],
    ]);
    expect(markDev(nodes, ['a'], ['d', 'b'])).toEqual(new Set(['d', 'e']));
  });

  it('ignores edges to unknown nodes', () => {
    const nodes = new Map<string, string[]>([['d', ['missing']]]);
    expect(markDev(nodes, [], ['d'])).toEqual(new Set(['d']));
  });
});

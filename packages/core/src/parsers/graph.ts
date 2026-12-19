/**
 * Returns the keys reachable from devRoots and not from prodRoots.
 * `nodes` maps a key (usually name@version) to the keys it depends on.
 */
export function markDev(nodes: Map<string, string[]>, prodRoots: string[], devRoots: string[]): Set<string> {
  const prod = reach(nodes, prodRoots);
  const dev = reach(nodes, devRoots);
  return new Set([...dev].filter((k) => !prod.has(k)));
}

function reach(nodes: Map<string, string[]>, roots: string[]): Set<string> {
  const seen = new Set<string>();
  const stack = roots.filter((r) => nodes.has(r));
  while (stack.length > 0) {
    const key = stack.pop()!;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const next of nodes.get(key) ?? []) {
      if (nodes.has(next) && !seen.has(next)) stack.push(next);
    }
  }
  return seen;
}

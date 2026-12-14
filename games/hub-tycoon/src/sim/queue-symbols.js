// A compact, bounded sample of destination blocks, without changing the actual queue.
export function queueSymbols(destinations, peoplePerSymbol, limit) {
  const groups = destinations.filter(([, count]) => count > 0)
    .map(([id, count]) => ({ id, blocks: Math.ceil(count / peoplePerSymbol) }));
  const symbols = [];
  while (symbols.length < limit && groups.some(group => group.blocks > 0)) {
    for (const group of groups) {
      if (symbols.length === limit) break;
      if (group.blocks > 0) { symbols.push(group.id); group.blocks--; }
    }
  }
  return { symbols, overflow: groups.some(group => group.blocks > 0) };
}

type Entity = { id: string; type: string; label: string };
type Arc = { source: string; target: string };

// Sort complete layers before applying visibility filters so hiding a neighbor
// never moves the remaining nodes into a different slot.
export function arrange(nodes: Entity[], edges: Arc[], types: string[]) {
  const neighbors = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    neighbors.get(e.source)?.push(e.target);
    neighbors.get(e.target)?.push(e.source);
  }
  const layers = types.map((t) =>
    nodes.filter((n) => n.type === t).sort((a, b) => a.id.localeCompare(b.id)),
  );
  const rank = new Map<string, number>();
  function index(layer: Entity[]) {
    layer.forEach((n, i) => rank.set(n.id, (i + 0.5) / layer.length));
  }
  layers.forEach(index);
  for (let pass = 0; pass < 4; pass++) {
    for (const layer of pass % 2 ? [...layers].reverse() : layers) {
      const score = new Map(
        layer.map((n) => {
          const links = neighbors.get(n.id) ?? [];
          return [
            n.id,
            links.length
              ? links.reduce((v, id) => v + (rank.get(id) ?? 0.5), 0) /
                links.length
              : rank.get(n.id)!,
          ];
        }),
      );
      layer.sort((a, b) => score.get(a.id)! - score.get(b.id)!);
      index(layer);
    }
  }
  const pos = new Map<string, [number, number]>();
  const height = Math.max(240, ...layers.map((c) => c.length * 100 + 30));
  const width = Math.max(172, layers.length * 172);
  layers.forEach((layer, i) =>
    layer.forEach((n, j) =>
      pos.set(n.id, [
        86 + i * 172,
        height / 2 + (j - (layer.length - 1) / 2) * 100 - 15,
      ]),
    ),
  );
  return { pos, width, height };
}

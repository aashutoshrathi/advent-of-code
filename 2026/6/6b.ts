const targetLightId = 2026;

const ptToCords = {
  1: [47, 30],
  2: [29, 59],
  3: [56, 35],
};

// const ptToCords = {
//   1: [11, 20],
//   2: [10, 22],
//   3: [12, 20]
// }

const parse = (path: string): Map<number, Set<number>> => {
  const graph = new Map<number, Set<number>>();

  const link = (a: number, b: number) => {
    if (!graph.has(a)) {
      graph.set(a, new Set());
    }
    graph.get(a)!.add(b);
  };

  const lines = Deno.readTextFileSync(path)
    .split("\n")
    .filter((l: string) => l.trim());

  for (const line of lines) {
    const [left, right] = line.split("-");
    const a = parseInt(left);
    for (const b of right.split(",").map(Number)) {
      link(a, b);
      link(b, a);
    }
  }
  return graph;
};

const bfs = (graph: Map<number, Set<number>>, start: number) => {
  const dist = new Map<number, number>([[start, 0]]);
  const queue: number[] = [start];
  let head = 0;
  while (head < queue.length) {
    const node = queue[head++];
    for (const next of graph.get(node) ?? []) {
      if (!dist.has(next)) {
        dist.set(next, dist.get(node)! + 1);
        queue.push(next);
      }
    }
  }
  return dist;
};

const main = () => {
  const graph = parse("input.txt");
  const n = Math.round(Math.sqrt(graph.size));

  const corners = [...graph]
    .filter(([, nb]) => nb.size === 2)
    .map(([id]) => id);
  const C = corners[0];
  const dC = bfs(graph, C);
  const D = corners.find((id) => dC.get(id) === n - 1)!;
  const dD = bfs(graph, D);

  const frame = (id: number): [number, number] => {
    const x = (dC.get(id)! - dD.get(id)! + n - 1) / 2;
    return [x, dC.get(id)! - x];
  };

  const ids = [1, 2, 3] as const;
  for (const swap of [false, true]) {
    for (const sx of [1, -1]) {
      for (const sy of [1, -1]) {
        const orient = (id: number): [number, number] => {
          const [x, y] = frame(id);
          const [u, v] = swap ? [y, x] : [x, y];
          return [sx * u, sy * v];
        };
        const [o1x, o1y] = orient(1);
        const tx = ptToCords[1][0] - o1x;
        const ty = ptToCords[1][1] - o1y;
        const fits = ids.every((id) => {
          const [ox, oy] = orient(id);
          return ox + tx === ptToCords[id][0] && oy + ty === ptToCords[id][1];
        });
        if (fits) {
          const [ox, oy] = orient(targetLightId);
          console.log(`${ox + tx},${oy + ty} `);
        }
      }
    }
  }
};

main();

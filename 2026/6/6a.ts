const processSquare = (
  connections: Record<number, Set<number>>,
  maxFreq: number,
) => {
  const nodesToRemove = new Set<number>();
  
  const nodesWithMaxFreq = Object.keys(connections).filter((key) => {
    if (connections[parseInt(key)].size === maxFreq) {
      return true;
    }
    nodesToRemove.add(parseInt(key));
    return false;
  });
  console.log("Nodes to remove:", nodesToRemove);
  console.log("Nodes with max frequency:", nodesWithMaxFreq);

  if (nodesWithMaxFreq.length > 1) {
    for (const node of nodesToRemove) {
      for (const neighbor of connections[node]) {
        connections[neighbor].delete(node);
      }
      delete connections[node];
    }

    console.log("Updated Connections", connections);
    return processSquare(connections, maxFreq);
  }
  return nodesWithMaxFreq;
};

const main = () => {
  const inputs = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  // console.log(inputs)

  const connections: Record<number, Set<number>> = {};

  let maxFreq = 0;
  for (const input of inputs) {
    const nodes = input.split("-");
    const a = parseInt(nodes[0]);
    const b = nodes[1].split(",").map(Number);
    if (!connections[a]) {
      connections[a] = new Set();
    }
    for (const bi of b) {
      if (!connections[bi]) {
        connections[bi] = new Set();
      }
      connections[a].add(bi);
      connections[bi].add(a);
      maxFreq = Math.max(maxFreq, connections[a].size, connections[bi].size);
    }
  }
  console.log("Max frequency:", maxFreq);
  console.log("Connections", connections);

  const totalNodes = Object.keys(connections).length;
  console.log("Total nodes:", totalNodes);

  const [result] = processSquare(connections, maxFreq);

  return result;
};

console.log(main());

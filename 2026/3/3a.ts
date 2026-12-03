type Cords = {
  x: number;
  y: number;
}

const makeOneKey = (cord: Cords) => `${cord.x},${cord.y}`;
const makeSqKey = (cord: Cords[]) => {
  cord.sort((a, b) => a.x - b.x || a.y - b.y);
  return cord.map(c => `${c.x},${c.y}`).join("|");
}

const main = () => {
  const input = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  const treesLoc: Cords[] = [];
  const treeSet: Set<string> = new Set();
  const dimension = input[0].length;
  const visitedSquare: Set<string> = new Set();
  for (let i = 0; i < input.length; i++) {
    for (let j = 0; j < input[i].length; j++) {
      if (input[i][j] === "#") {
        treesLoc.push({ x: j, y: i });
        treeSet.add(`${j},${i}`);
      }
    }
  }

  let res = 0;
  for (let loc in treesLoc) {
    const tree = treesLoc[loc];
    console.log(`Node at x: ${tree.x}, y: ${tree.y}`);
    const maxX = dimension - tree.x;
    const maxY = dimension - tree.y;

    const downRight = Math.min(maxX, maxY);

    console.log(`Down Right: ${downRight}`);
    for (let i = 1; i < downRight; i++) {
      const candidateDia = { x: tree.x + i, y: tree.y + i };
      const candidateRight = { x: tree.x + i, y: tree.y };
      const candidateDown = { x: tree.x, y: tree.y + i };

      const squareKey = makeSqKey([tree, candidateDia, candidateRight, candidateDown]);
      const isSquareVisited = visitedSquare.has(squareKey);
      console.log(`Square key: ${squareKey}, Is square visited: ${isSquareVisited}`);

      if (!isSquareVisited && treeSet.has(makeOneKey(candidateDia)) && treeSet.has(makeOneKey(candidateRight)) && treeSet.has(makeOneKey(candidateDown))) {
        console.log(`Found diagonal tree at x: ${candidateDia.x}, y: ${candidateDia.y}`);
        visitedSquare.add(squareKey);
        res++;
      }
    }
  }

  return res;
};

console.log(main());

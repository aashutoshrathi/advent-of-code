type Cords = {
  x: number;
  y: number;
};

const makeOneKey = (cord: Cords) => `${cord.x},${cord.y}`;
const makeSqKey = (cord: Cords[]) => {
  cord.sort((a, b) => a.x - b.x || a.y - b.y);
  return cord.map((c) => `${c.x},${c.y}`).join("|");
};

const printTree = (treesLoc: Cords[]) => {
  for (const tree of treesLoc) {
    console.log(`Tree at x: ${tree.x}, y: ${tree.y}`);
  }
};

const isInBound = (cord: Cords, dimension: number) =>
  cord.x >= 0 && cord.x < dimension && cord.y >= 0 && cord.y < dimension;

const isSame = (a: Cords, b: Cords) => a.x === b.x && a.y === b.y;

const distanceSq = (a: Cords, b: Cords) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

const isSquare = (a: Cords, b: Cords, c: Cords, d: Cords) => {
  const distsA = [distanceSq(a, b), distanceSq(a, c), distanceSq(a, d)];
};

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

  // printTree(treesLoc);
  let res = 0;
  for (const loc in treesLoc) {
    const tree = treesLoc[loc];
    const maxX = dimension - tree.x;
    const maxY = dimension - tree.y;

    console.log(`Node at x: ${tree.x}, y: ${tree.y}`);
    // console.log(`MaxX: ${maxX}, MaxY: ${maxY}`);

    for (let i = 0; i < maxX; i++) {
      for (let j = 0; j < maxY; j++) {
        const candidateRight = { x: tree.x + i, y: tree.y + j };
        const candidateLeft = { x: tree.x - j, y: tree.y + i };

        const leftRightLineMidPoint = { x: (candidateLeft.x + candidateRight.x) / 2, y: (candidateLeft.y + candidateRight.y) / 2 };

        const candidateReflect = { 
          x: 2 * leftRightLineMidPoint.x - tree.x,
          y: 2 * leftRightLineMidPoint.y - tree.y
        };

        if (
          !isInBound(candidateLeft, dimension) ||
          !isInBound(candidateRight, dimension) ||
          !isInBound(candidateReflect, dimension) ||
          isSame(candidateLeft, candidateRight) ||
          isSame(candidateLeft, candidateReflect) ||
          isSame(candidateRight, candidateReflect) ||
          isSame(tree, candidateLeft) ||
          isSame(tree, candidateRight) ||
          isSame(tree, candidateReflect)
        ) {
          continue;
        }

        if (
          !treeSet.has(makeOneKey(candidateLeft)) ||
          !treeSet.has(makeOneKey(candidateRight)) ||
          !treeSet.has(makeOneKey(candidateReflect))
        ) {
          continue;
        }

        // if (!isSquare(tree, candidateLeft, candidateRight, candidateDown)) {
        //   continue;
        // }

        // console.log(
        //   `Candidates: Left: x: ${candidateLeft.x}, y: ${candidateLeft.y}, Right: x: ${candidateRight.x}, y: ${candidateRight.y}, Down: x: ${candidateDown.x}, y: ${candidateDown.y}`,
        // );
        const squareKey = makeSqKey([
          tree,
          candidateLeft,
          candidateRight,
          candidateReflect,
        ]);

        const isSquareVisited = visitedSquare.has(squareKey);
        if (!isSquareVisited) {
          visitedSquare.add(squareKey);
          console.log(`Found square with key: ${squareKey}`);
          res++;
        }
      }
    }
  }

  return res;
};

console.log(main());

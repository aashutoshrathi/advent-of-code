type Point = 'F' | '7' | 'L' | 'J' | '|' | '-' | '#';

const inverse: Record<string, string> = {
  'up': 'down',
  'down': 'up',
  'left': 'right',
  'right': 'left'
}

const nextMoves: Record<Point, Record<string, Point[]>> = {
  "F": { up: ["L", "-", "J"], right: ['7', '-', 'J'], left: ['J', '|', '7',], down: ['L', '|', 'J',], },
  "7": { up: ["L", "-", "J"], right: ['F', '|', 'L',], left: ["L", "-", "F"], down: ['J', '|', 'L',], },
  "L": { up: ["|", "7", "F"], right: ["-", "J", "7"], left: ["|", "7", "J"], down: ["F", "-", "7"], },
  "J": { up: ["|", "7", "F"], right: ["|", "F", "L"], left: ["L", "-", "F"], down: ["F", "-", "7"], },
  // Uni
  "|": { up: ["|", "7", "F"], right: ["|", "F", "L"], left: ["|", "7", "J"], down: ["|", "J", "L"], },
  "-": { up: ["-", "J", "L"], right: ["-", "J", "7"], left: ["-", "F", "L"], down: ["-", "7", "F"], },
  "#": { up: ["-", "J", "L"], right: ["|", "F", "L"], left: ["|", "7", "J"], down: ["-", "7", "F"], },
}

const handlePoint = (tile: string, neighbors: Record<string, Point | '.'>) => {
  if (tile !== '.') {
    return null;
  }

  const candidates = new Set<Point>();
  for (const direction in neighbors) {
    const neighbor = neighbors[direction];
    if (neighbor === '.') {
      continue;
    }
    const moves = nextMoves[neighbor][inverse[direction]];
    // console.log(`Moves for neighbor ${neighbor} in direction ${inverse[direction]}: ${moves}`);
    if (candidates.size === 0) {
      for (const move of moves) {
        candidates.add(move);
      }
    } else {
      for (const move of candidates) {
        if (!moves.includes(move)) {
          candidates.delete(move);
        }
      }
    }

    if (candidates.size === 1) {
      return Array.from(candidates)[0];
    }
  }
  // console.log(`Candidates for tile ${tile}: ${Array.from(candidates)}`);
  return null;
}

const printMatrix = (matrix: string[]) => {
  for (const row of matrix) {
    console.log(row);
  }
};

const ptToMs: Record<string, number> = {
  '|': 2,
  '-': 3,
  'F': 5,
  '7': 7,
  'L': 11,
  'J': 13
}

const computeTime = (matrix: string[]) => {
  let total = 0;
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[i].length; j++) {
      const tile = matrix[i][j];
      if (!ptToMs[tile]) {
        continue;
      }
      total += ptToMs[tile] * (1 + i + j * 1000);
    }
  }
  return total;
}

export {
  nextMoves,
  handlePoint,
  printMatrix,
  computeTime
};
export type { Point };

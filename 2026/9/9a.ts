import { Point, handlePoint, computeTime, printMatrix } from './common.ts';

const main = () => {
  const inputs = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");

  // printMatrix(inputs);

  let changes = 0;
  while (true) {
    for (let i = 0; i < inputs.length; i++) {
      for (let j = 0; j < inputs[i].length; j++) {
        const tile = inputs[i][j];
        const neighbors: Record<string, Point | '.'> = {
          'up': i > 0 ? inputs[i-1][j] as Point : "#",
          'right': j < inputs[i].length - 1 ? inputs[i][j+1] as Point : "#",
          'left': j > 0 ? inputs[i][j-1] as Point : "#",
          'down': i < inputs.length - 1 ? inputs[i+1][j] as Point : "#"
        }

        // console.log(`Handling point at (${i}, ${j})`);
        const result = handlePoint(tile, neighbors);
        // console.log(`Result for point at (${i}, ${j}): ${result}`);
        if (result) {
          // console.log(`Updating point at (${i}, ${j}) with result: ${result}`);
          changes++;
          inputs[i] = inputs[i].slice(0, j) + result + inputs[i].slice(j + 1);
        }
      }
      // console.log(`\n************\n`);
      // printMatrix(inputs);
    }
    if (changes === 0) {
      break;
    }
    changes = 0;
  }
  return computeTime(inputs);
};

console.log(main());

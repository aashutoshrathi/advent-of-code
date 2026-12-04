import { findMinInstructions } from "./common.ts";

const main = () => {
  const input = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");

  let res = 0;
  for (const s in input) {
    console.log(`Processing string: ${input[s]}`);
    const minIns = findMinInstructions(input[s]);
    console.log(`Min -> ${minIns}`);
    res += minIns;
  }

  return res;
};

console.log(main());

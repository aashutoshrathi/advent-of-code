import { findMinInstructions } from "./common.ts";

const main = () => {
  const input = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");

  const oneString = input.join("");
  return findMinInstructions(oneString);
};

console.log(main());

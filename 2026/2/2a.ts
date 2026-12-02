import { distanceTraveled } from "./common.ts";

const main = () => {
  const [input] = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  const res = distanceTraveled(input);
  return res;
};

console.log(main());

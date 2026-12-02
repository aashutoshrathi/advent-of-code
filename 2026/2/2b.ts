import { distanceTraveled, distanceMap, getDistance } from "./common.ts";

/**
 * Basically, let's make groups of same letters and arrange them such that the distance between groups is the most.
 */
const rearrangeString = (input: string) => {
  let newString = '';
  const letterFreq: Record<string, number> = {};
  const visited: Record<string, boolean> = {};
  
  for (const char of input) {
    if (!letterFreq[char]) {
      letterFreq[char] = 0;
      visited[char] = false;
    }
    letterFreq[char]++;
  }

  const findNextLetter = (curr: string) => {
    let maxDistance = -1;
    let nextLetter = "";
    for (const letter of Object.keys(letterFreq)) {
      if (!visited[letter]) {
        const distance = getDistance(curr, letter);
        if (distance > maxDistance) {
          maxDistance = distance;
          nextLetter = letter;
        }
      }
    }
    return nextLetter;
  };

  const letters = Object.keys(letterFreq);
  let curr = 'r';
  for (const _l of letters) {
    const nextLetter = findNextLetter(curr);
    if (nextLetter) {
      visited[nextLetter] = true;
      curr = nextLetter;
    }
    if (nextLetter) {
      for (let i = 0; i < letterFreq[nextLetter]; i++) {
        newString += nextLetter;
      }
    }
  }
  return newString;
};

const main = () => {
  const [input] = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");

  const newInput = rearrangeString(input);
  console.log("Rearranged Input:", newInput);
  const res = distanceTraveled(newInput);
  return res;
};

console.log(main());


const main = () => {
  const inputs = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");

  const [seed, startS, lengthS] = inputs.map((i) => i.split(": ")[1]);
  const start = parseInt(startS);
  const length = parseInt(lengthS);

  let passwordString = structuredClone(seed);
  let iter = 0;
  while (passwordString.length < (length + start)) {
    passwordString += passwordString.substring(iter, 2 * iter + 1).split("").reverse().join("");
    console.log(passwordString, "at", iter);
    iter++;
  }
  return passwordString.substring(start-1, start + length-1);
};

console.log(main());

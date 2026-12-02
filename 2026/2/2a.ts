const main = () => {
  const dist: Record<string, number> = {
    r: 1,
    o: 2,
    y: 3,
    g: 4,
    b: 5,
    v: 6,
  };
  const [input] = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  console.log("Path", input);
  console.log("Path Len", input.length);
  let result = 0;
  let cp = "r";
  for (let i = 0; i < input.length; i++) {
    const hop = dist[input[i]] - dist[cp];
    const distance = hop > 0 ? hop : 6 + hop;
    result += distance;
    console.log(`Moving from ${cp} to ${input[i]} and will travel ${distance}`);
    cp = input[i];
  }
  return result;
};

console.log(main());

const hasMatchingChunk = (chunks: string[]): boolean => {
  console.log(`Chunks: ${chunks}`);
  for (let a = 0; a < chunks.length; a++) {
    for (let b = a + 1; b < chunks.length; b++) {
      const chunkA = chunks[a];
      const chunkB = chunks[b];
      for (let k = 0; k < Math.min(chunkA.length, chunkB.length); k++) {
        if (chunkA[k] !== chunkB[k] && chunkB[k] !== "?" && chunkA[k] !== "?") {
          return false;
        }
      }
    }
  }
  return true;
};

const findMinInstructions = (s: string): number => {
  const cleanS = s.replaceAll("?", "");
  const uniqueLetters = new Set(cleanS).size;
  //   console.log("uniqueLetters", uniqueLetters, "len", cleanS.length);
  if (uniqueLetters <= 1) {
    return 1;
  }

  for (let i = uniqueLetters; i <= s.length; i++) {
    const stringChunksOfSizeI = [];
    for (let j = 0; j < s.length; j += i) {
      stringChunksOfSizeI.push(s.slice(j, j + i));
    }
    // console.log(stringChunksOfSizeI);
    if (hasMatchingChunk(stringChunksOfSizeI)) {
      return i;
    }
  }
  return 0;
};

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

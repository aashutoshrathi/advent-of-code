export const distanceMap: Record<string, number> = {
  r: 1,
  o: 2,
  y: 3,
  g: 4,
  b: 5,
  v: 6,
};

export const inverseBrah = "vbgyor";
export const getDistance = (a: string, b: string) => {
  const hop = distanceMap[b] - distanceMap[a];
  return hop > 0 ? hop : 6 + hop;
};

export const distanceTraveled = (input: string) => {
  console.log("Path", input);
  console.log("Path Len", input.length);

  let result = 0;
  let cp = "r";
  for (let i = 0; i < input.length; i++) {
    const distance = getDistance(cp, input[i]);
    result += distance;
    console.log(`Moving from ${cp} to ${input[i]} and will travel ${distance}`);
    cp = input[i];
  }
  return result;
};

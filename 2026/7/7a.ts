enum Operator {
  At = "at",
  IsFrom = "is from",
  Between = "between",
}

const pointToLocationResolution = new Map<
  string,
  { operator: string; a: string; b?: string }
>();

const makeMap = (input: string) => {
  if (input.includes("is at")) {
    const [name, coords] = input.split(" is at ");
    pointToLocationResolution.set(name, { operator: Operator.At, a: coords });
  } else if (input.includes(" is ") && input.includes(" from ")) {
    const [name, rest] = input.split(" is ");
    const [coords, from] = rest.split(" from ");
    pointToLocationResolution.set(name, {
      operator: Operator.IsFrom,
      a: coords,
      b: from,
    });
  } else if (input.includes(" is between ")) {
    const [name, rest] = input.split(" is between ");
    const [a, b] = rest.split(" and ");
    pointToLocationResolution.set(name, {
      operator: Operator.Between,
      a,
      b,
    });
  }
};

const stringToCoords = (input: string) => input.split(",").map(Number) as [number, number];

const handleOps = (name: string): [number, number] => {
  console.log(`Handling operations for: ${name}`);
  if (name.includes(",")) {
    return stringToCoords(name);
  }

  const resolution = pointToLocationResolution.get(name);
  if (!resolution) {
    throw new Error(`No resolution found for ${name}`);
  }

  if (resolution.operator === Operator.At) {
    return stringToCoords(resolution.a);
  }

  if (resolution.operator === Operator.IsFrom) {
    const [dx, dy] = handleOps(resolution.a);
    const [fx, fy] = handleOps(resolution.b!);
    return [fx + dx, fy + dy];
  }

  if (resolution.operator === Operator.Between) {
    const [ax, ay] = handleOps(resolution.a);
    const [bx, by] = handleOps(resolution.b!);
    return [(ax + bx) / 2, (ay + by) / 2];
  }
  throw new Error(`Unknown operator for ${name}`);
};

const main = () => {
  const inputs = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  for (const input of inputs) {
    makeMap(input);
  }

  console.log(pointToLocationResolution);
  const coords = handleOps("SHOVEL");
  console.log(coords);
};

console.log(main());

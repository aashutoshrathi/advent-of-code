import {
  parseInputs,
  startEligibleInputs,
  isActionEligible,
  stateMachine,
} from "./common.ts";

const main = () => {
  const [input] = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  const parsed = parseInputs(input);
  console.log("Input Keys", parsed);

  const startEligible = startEligibleInputs(parsed);
  const visited = new Set<string>();
  const distinctSum = new Set<number>();

  const goDeep = (currentState: string) => {
    if (currentState.length > 4 || visited.has(currentState)) {
      return;
    }

    visited.add(currentState);
    distinctSum.add(parseInt(currentState));

    for (const input of parsed) {
      if (!isActionEligible(currentState, input)) {
        continue;
      }
      const result = stateMachine(currentState, input);
      if (result.length > 4) {
        continue;
      }

      goDeep(result);
    }
  };

  for (const input of startEligible) {
    const result = stateMachine("0", input);
    distinctSum.add(parseInt(result));
    goDeep(result);
  }

  console.log("Distinct Sum", Array.from(distinctSum));
  return Array.from(distinctSum).reduce((a, b) => a + b, 0);
};

console.log(main());

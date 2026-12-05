import { parseInputs, startEligibleInputs, isActionEligible, stateMachine } from "./common.ts";

const main = () => {
  const [input] = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  const parsed = parseInputs(input);
  console.log("Input Keys", parsed);

  const startEligible = startEligibleInputs(parsed);
  console.log("Start Eligible", startEligible);

  const distinctSum = new Set<number>();
  const buttonPresses = [];
  const permutations: Record<number, string[]> = {
    1: [],
    2: [],
    3: [],
  };

  // 1 len perms
  let currentState = "0";
  for (const input of startEligible) {
    const result = stateMachine(currentState, input);
    permutations[1].push(result);
    distinctSum.add(parseInt(result));
  }

  // 2 len perms
  currentState = "0";
  for (const first of startEligible) {
    const firstResult = stateMachine(currentState, first);

    for (const second of parsed) {
      if (!isActionEligible(firstResult, second)) {
        continue;
      }
      const secondResult = stateMachine(firstResult, second);
      permutations[2].push(secondResult);
      if (secondResult === "0") {
        continue;
      }
      distinctSum.add(parseInt(secondResult));
    }
  }

  currentState = "0";
  for (const first of startEligible) {
    const firstResult = stateMachine(currentState, first);

    for (const second of parsed) {
      if (!isActionEligible(firstResult, second)) {
        continue;
      }
      const secondResult = stateMachine(firstResult, second);
      for (const third of parsed) {
        if (!isActionEligible(secondResult, third)) {
          continue;
        }
        const thirdResult = stateMachine(secondResult, third);
        if (thirdResult === "0") {
          continue;
        }
        buttonPresses.push(`[${first},[${second}],[${third}]]`);
        distinctSum.add(parseInt(thirdResult));
      }
    }
  }

  console.log("Button Presses", buttonPresses);
  console.log("Distinct Sum", Array.from(distinctSum));

  return Array.from(distinctSum).reduce((a, b) => a + b, 0);
};

console.log(main());

const parseInputs = (input: string) => {
  const keys = input.split(" ");
  return keys.map((key) => key.split("[")[1]?.split("]")[0]);
};

const startEligibleInputs = (inputs: string[]) => {
  return inputs.filter((input) => {
    if (input.length === 1 && input !== "0") {
      return true;
    }
    if (input.includes("->") && input[0] === "0" && input[1] !== "0") {
      return true;
    }
    return false;
  });
};

const isActionEligible = (currentState: string, button: string) => {
  if (button === "bksp" && currentState === "0") {
    return false;
  }
  if (button.includes("->")) {
    const [from] = button.split("->");
    if (!currentState.includes(from)) {
      return false;
    }
  }
  return true;
};

const stateMachine = (currentState: string, button: string) => {
  if (button === "oct") {
    return Number(currentState).toString(8);
  } else if (button === "bksp") {
    return currentState.length === 1 ? "0" : currentState.slice(0, -1);
  } else if (button.startsWith("*")) {
    const multiplier = parseInt(button.slice(1));
    return (parseInt(currentState) * multiplier).toString();
  } else if (button.startsWith("/")) {
    const divisor = parseInt(button.slice(1));
    return Math.floor(parseInt(currentState) / divisor).toString();
  } else if (button.includes("->") && isActionEligible(currentState, button)) {
    const [from, to] = button.split("->");
    return currentState.replaceAll(from, to);
  } else {
    if (currentState === "0") {
      return button;
    }
    return `${currentState}${button}`;
  }
};

export { parseInputs, startEligibleInputs, isActionEligible, stateMachine };
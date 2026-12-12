/**
 * acc = acc + 48 if acc < 460
acc = 1538 - acc
acc = 2109 - acc if acc > 1055
acc = acc + 513
 */

const parseAndProcessInputs = (init: number,  inputs: string[]) => {
  for (const input of inputs) {
    let condition = true;
    const [inst, cond] = input.split(" if acc ");
    if (cond) {
      if (cond.includes("<")) {
        const value = parseInt(cond.split("<")[1].trim());
        condition = init < value;
      } else if (cond.includes(">")) {
        const value = parseInt(cond.split(">")[1].trim());
        condition = init > value;
      }
    }
    console.log(`Current Value: ${init}. Condition for input "${input}": ${condition}`);

    if (condition) {
      if (inst.includes("acc + ")) {
        const value = parseInt(inst.split("acc + ")[1].trim());
        init += value;
      }
      if (inst.includes("- acc")) {
        const preText = inst.split("- acc")[0].trim();
        const value = parseInt(preText.split("acc = ")[1].trim());
        init = value - init;
      }
    }
    console.log(`Value after processing input "${input}": ${init}\n----`);
  }
  return init;
};

const main = () => {
  const inputs = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
  return parseAndProcessInputs(2026, inputs);
};

console.log(main());

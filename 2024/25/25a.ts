const INPUT_FILE = Deno.args[0] === "prod" ? "./main_input.txt" : "./input.txt";
const main = () => {
  const ip = Deno.readTextFileSync(INPUT_FILE).split("\n\n");


}

console.time("Time");
console.log(main());
// console.log();
// console.log(expandForDirPad('v<A').length);
// console.log(expandForDirPad(expandForDirPad(navigatingOnMainPad('AA'))).length);
console.timeEnd("Time");
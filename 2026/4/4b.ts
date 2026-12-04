const main = () => {
    const input = new TextDecoder()
    .decode(Deno.readFileSync("./input.txt"))
    .split("\n");
};

console.log(main());

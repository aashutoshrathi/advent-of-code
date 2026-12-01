import { Candidate } from "../../lib/types.ts";

export const mainSolution = (cmpFn: (a: number, b: number) => boolean) => {
    const input = new TextDecoder().decode(Deno.readFileSync("./input.txt")).split("\n");
    const freq = {} as Record<number, number>;
    for (const line of input) {
        const num = parseInt(line, 10);
        freq[num] = (freq[num] || 0) + 1;
    }
    let x: Candidate | undefined, y: Candidate | undefined, z: Candidate | undefined;
    for (const key in freq) {
        const num = parseInt(key, 10);
        if (!x || cmpFn(freq[num], x.freq)) {
            z = y;
            y = x;
            x = { num, freq: freq[num] };
        } else if (!y || cmpFn(freq[num], y.freq)) {
            z = y;
            y = { num, freq: freq[num] };
        } else if (!z || cmpFn(freq[num], z.freq)) {
            z = { num, freq: freq[num] };
        }
    }
    if (!x || !y || !z) {
        throw new Error("Not enough candidates found");
    }
    const result = x.num * y.num * z.num;
    return result;
}

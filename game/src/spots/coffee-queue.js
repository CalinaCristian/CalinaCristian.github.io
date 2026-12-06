// The line outside the first Starbucks (scenes/pike-starbucks.js): how it moves, what is overheard in it and what ends up
// written on the cup. Pure data and logic, no scene access. The names offered are a short list to pick from (keyboard
// and touch alike); every spelling the barista calls is wrong on purpose.

/** names the visitor can give at the door, each with the spellings that may come back on the cup */
export const CUP_NAMES = {
    Cristian: ['Kristen', 'Christine', 'Crispin'],
    Ioana: ['Iguana', 'Joanna', 'Iowa'],
    Alex: ['Alice', 'Alecks', 'Axel'],
    Maria: ['Mariah', 'Marea', 'Murray'],
    Sam: ['Stan', 'Pam', 'Salmon'],
    Andrei: ['Audrey', 'Android', 'Andy'],
};

/** what two people ahead of you say to each other while the line stands still */
export const OVERHEARD = [
    ['We flew nine hours for this.', 'It\'s the same coffee, Dave.'],
    ['Is this the line, or the line for the line?', 'It\'s the line to photograph the line.'],
    ['I\'m only here for the cup.', 'You don\'t even drink coffee.'],
    ['My phone is at twelve percent.', 'Then stop filming the line.'],
    ['What are you getting?', 'Whatever takes longest. We waited this long.'],
    ['There\'s one of these on every corner at home.', 'Yes. But this one has a line.'],
];

const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];

/** `count` different names to offer */
export function offerNames(r = Math.random, count = 4) {
    const pool = Object.keys(CUP_NAMES), out = [];
    while (out.length < count && pool.length) out.push(pool.splice(Math.min(pool.length - 1, Math.floor(r() * pool.length)), 1)[0]);
    return out;
}

/** the name as the barista calls it: never the name that was given */
export function wrongName(name, r = Math.random) {
    const known = CUP_NAMES[name];
    if (known) return pick(known, r);
    const n = String(name || '').trim() || 'You';
    return n.length > 2 ? n.slice(0, -1) + (/[aeiou]$/i.test(n) ? 'y' : 'o') : n + 'bert';
}

/** `count` different overheard exchanges */
export function overhear(r = Math.random, count = 3) {
    const pool = [...OVERHEARD], out = [];
    while (out.length < count && pool.length) out.push(pool.splice(Math.min(pool.length - 1, Math.floor(r() * pool.length)), 1)[0]);
    return out;
}

/** how many people go in at each of `steps` shuffles so that `ahead` people are gone by the last one (largest first) */
export function queueBatches(ahead, steps = 3) {
    const n = Math.max(0, Math.floor(ahead)), out = [];
    for (let i = 0, left = n; i < steps; i++) { const b = Math.ceil(left / (steps - i)); out.push(b); left -= b; }
    return out;
}

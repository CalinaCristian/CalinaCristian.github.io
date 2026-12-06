// "Patru mici și o halbă": ordering at the Caru' cu Bere terrace. Pure data and rules: no DOM, no three.js.
// The waiter is a fictional character. Every line is [Romanian, English]. The jokes are about the order (ketchup on
// mici, a diet with four mici, calling the waiter "boss"), never about who is ordering. No price and no menu claim is
// made. Sources and what is estimated: game/research/bucharest-spots.md, "Things to do by day and night".

/** how a reply sounds to the waiter: the local way, careful phrase-book Romanian, or the wrong register */
export const REGISTERS = ['local', 'phrasebook', 'wrong'];

export const EXCHANGES = [
    {
        id: 'order', waiter: ['Ce vă aduc?', 'What can I bring you?'],
        options: [
            { register: 'local', say: ['Patru mici, muștar și o halbă, vă rog.', 'Four mici, mustard and a big beer, please.'], reply: ['Patru mici și o halbă. S-a notat.', 'Four mici and a big beer. Noted.'] },
            { register: 'phrasebook', say: ['Bună ziua… eu… vreau… mici? Patru. Și bere.', 'Good day… I… want… mici? Four. And beer.'], reply: ['Patru mici și o bere. Ați zis-o bine, doar mai încet decât se răcesc micii.', 'Four mici and a beer. You said it right, just slower than mici go cold.'] },
            { register: 'wrong', say: ['Șefu’, dă și mie niște mici și-o bere!', 'Boss, gimme some mici and a beer!'], reply: ['„Șefu’” e în bucătărie. Eu sunt doar cel care aduce micii.', "'The boss' is in the kitchen. I'm only the one who brings the mici."] },
        ],
    },
    {
        id: 'bread', waiter: ['Pâine vreți?', 'Bread with that?'],
        options: [
            { register: 'local', say: ['Se poate fără?', 'Is there any other way?'], reply: ['Nu se poate.', "There isn't."] },
            { register: 'phrasebook', say: ['Da… pâine… mulțumesc?', 'Yes… bread… thank you?'], reply: ['Foarte bine. Mai exersăm la desert.', "Very good. We'll practise some more at dessert."] },
            { register: 'wrong', say: ['Fără pâine, țin dietă.', "No bread, I'm on a diet."], reply: ['Dietă. Cu patru mici. Am notat.', 'A diet. With four mici. Noted.'] },
        ],
    },
    {
        id: 'mustard', waiter: ['Și muștar, da?', 'And mustard, yes?'],
        options: [
            { register: 'local', say: ['Muștar, normal.', 'Mustard, obviously.'], reply: ['Așa.', "That's it."] },
            { register: 'phrasebook', say: ['Muștar, da. Mulțumesc frumos!', 'Mustard, yes. Thank you kindly!'], reply: ['Cu plăcere. „Mulțumesc frumos” a ieșit bine.', "My pleasure. 'Mulțumesc frumos' came out well."] },
            { register: 'wrong', say: ['Aveți și ketchup?', 'Do you have ketchup too?'], reply: ['Ketchup… la mici. Sigur. Vă aduc și o furculiță pentru supă?', 'Ketchup… on mici. Of course. Shall I bring a fork for your soup too?'] },
        ],
    },
];

export const WAITER = {
    greetMorning: ['Bună dimineața!', 'Good morning!'], greetDay: ['Bună ziua!', 'Good afternoon!'], greetEvening: ['Bună seara!', 'Good evening!'],
    // three replies in the wrong register: he leaves the menu and the order starts again
    sentBack: ['Știți ce? Vă mai las un minut cu meniul.', "You know what? I'll leave you another minute with the menu."],
    again: ['M-am întors. A doua oară iese mai bine. Ce vă aduc?', "I'm back. It goes better the second time. What can I bring you?"],
    serve: ['Patru mici, muștar, pâine, o halbă.', 'Four mici, mustard, bread, a big beer.'],
    toast: ['Noroc!', 'Cheers!'],
    // the visitor stands up before the plate is empty
    leave: ['Vă mai aștept.', "I'll be expecting you."],
    // his last line depends on how the order went
    endLocal: ['Să vă fie de bine! Sigur nu sunteți de-aici?', "Enjoy, may it do you good! Sure you're not from around here?"],
    endKetchup: ['Să vă fie de bine! Ketchupul rămâne între noi.', 'Enjoy, may it do you good! The ketchup stays between us.'],
    endPhrasebook: ['Să vă fie de bine! Data viitoare comandați de două ori mai repede.', "Enjoy, may it do you good! Next time you'll order twice as fast."],
    endMixed: ['Să vă fie de bine!', 'Enjoy, may it do you good!'],
};

/**
 * The plate, one press at a time: [button, while it plays, afterwards, seconds, mici eaten after it, beer left after it].
 * `bread`: a piece is torn off a slice between the mici. No bite or drink takes longer than about a second and a half.
 */
export const MEAL = [
    { label: 'Dip the first mic in mustard', doing: 'Mustard, then a bite. Hot.', done: 'Three left.', time: 1.9, eaten: 1, beer: 1 },
    { label: 'A long drink of the halbă', doing: 'Cold, with a proper head.', done: 'Half a litre is a lot of beer.', time: 1.5, eaten: 1, beer: .6 },
    { label: 'Two more mici', doing: 'Mustard, mic, bread. Again.', done: 'One left.', time: 3.0, eaten: 3, beer: .6, bread: true },
    { label: 'Raise the halbă: Noroc!', doing: 'Noroc!', done: 'The next table raises theirs.', time: 2.0, eaten: 3, beer: .25, toast: true },
    { label: 'Finish the plate', doing: 'The last mic and the last of the beer.', done: '', time: 2.7, eaten: 4, beer: 0 },
];

export const greeting = (hour) => (hour >= 18 || hour < 4 ? WAITER.greetEvening : hour < 10 ? WAITER.greetMorning : WAITER.greetDay);

/** a fresh order */
export function newOrder() { return { step: 0, picks: [], rounds: 1 }; }

/**
 * The player picks option `index` of the current exchange.
 * @returns {{ ok: boolean, option?: object, done?: boolean, sentBack?: boolean }} `sentBack`: all three replies were in the
 *  wrong register, the waiter leaves the menu and the order starts again (`order` is reset, `rounds` counts up).
 */
export function pick(order, index) {
    const exchange = EXCHANGES[order.step], option = exchange?.options[index];
    if (!option) return { ok: false };
    order.picks.push(option.register); order.step++;
    if (order.step < EXCHANGES.length) return { ok: true, option, done: false };
    if (order.picks.every((r) => r === 'wrong')) { order.step = 0; order.picks = []; order.rounds++; return { ok: true, option, done: false, sentBack: true }; }
    return { ok: true, option, done: true };
}

/** how the finished order went: the waiter's last line and how long the kitchen takes (phrase-book replies are slower) */
export function verdict(order) {
    const count = (r) => order.picks.filter((x) => x === r).length, local = count('local'), slow = count('phrasebook'), wrong = count('wrong');
    const ketchup = order.picks[2] === 'wrong';
    const key = local === EXCHANGES.length ? 'endLocal' : ketchup ? 'endKetchup' : slow >= 2 ? 'endPhrasebook' : 'endMixed';
    return { local, slow, wrong, key, line: WAITER[key], wait: 1.2 + slow * 1.5 };
}

/**
 * The bistro tables of one terrace, from the seat list the terrace pass returns: chairs face each other along the
 * facade, two to a table (sofa seats face the street and are left out).
 * @param {{ yaw: number, W: number, depth: number, f: { x: number, z: number, nx: number, nz: number } }} terrace
 * @param {{ x: number, z: number, yaw: number }[]} seats every seat of the scene
 * @returns {{ u: number, v: number, x: number, z: number, seats: object[] }[]} west-to-east along the facade tangent
 */
export function terraceTables(terrace, seats) {
    const f = terrace.f, tx = -f.nz, tz = f.nx, mine = [];
    for (const seat of seats) {
        const dx = seat.x - f.x, dz = seat.z - f.z, u = dx * tx + dz * tz, v = dx * f.nx + dz * f.nz;
        const turned = Math.abs(Math.atan2(Math.sin(seat.yaw - terrace.yaw), Math.cos(seat.yaw - terrace.yaw)));
        if (Math.abs(u) <= terrace.W / 2 + .1 && v > 0 && v <= terrace.depth + .1 && turned > .5) mine.push({ seat, u, v });
    }
    mine.sort((a, b) => a.u - b.u);
    const tables = [];
    for (let i = 0; i + 1 < mine.length; i += 2) {
        const a = mine[i], b = mine[i + 1]; if (b.u - a.u > 1.6) { i--; continue; } // (an unpaired chair)
        const u = (a.u + b.u) / 2, v = (a.v + b.v) / 2;
        tables.push({ u, v, x: f.x + tx * u + f.nx * v, z: f.z + tz * u + f.nz * v, seats: [a.seat, b.seat] });
    }
    return tables;
}

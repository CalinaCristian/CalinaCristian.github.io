// "Căutați ceva anume?": the bookseller of Cărturești Carusel sends the visitor up the atrium for one Romanian classic.
// Pure data and rules: no DOM, no three.js. The three books are real, long out of copyright, and their authors' busts
// stand in the Cișmigiu Rotunda. The bookseller is a fictional character; the covers drawn in the scene are plain
// typographic ones made for the game (no real edition is copied). Hints name a storey and a side only: the shop's real
// sections and signs are not known. Each line is [Romanian, English].

export const CLASSICS = [
    { id: 'caragiale', author: 'I. L. Caragiale', title: 'Momente și schițe', cover: '#7a2230', ink: '#f3e7c9',
        about: 'Short comic sketches of city life, collected in 1901.',
        handOver: ['Aha, Caragiale. Bună alegere, e tot despre noi.', "Ah, Caragiale. Good choice, it's still about us."] },
    { id: 'eminescu', author: 'Mihai Eminescu', title: 'Poezii', cover: '#1f3a5c', ink: '#f1e3b8',
        about: 'His poems, first collected in one volume in 1883.',
        handOver: ['Eminescu. Se citește încet și cu voce tare.', 'Eminescu. To be read slowly, and out loud.'] },
    { id: 'creanga', author: 'Ion Creangă', title: 'Amintiri din copilărie', cover: '#2f5a3a', ink: '#f6ecd0',
        about: 'Memories of a village childhood in Humulești, published from 1881.',
        handOver: ['Creangă. O să vă fie dor de o copilărie pe care n-ați avut-o.', "Creangă. You'll miss a childhood you never had."] },
];

/** where the three covers can stand: a gallery (1–3 above the ground floor) and the side as you come in from Lipscani */
export const SHELVES = [{ level: 1, side: 'right' }, { level: 2, side: 'left' }, { level: 3, side: 'right' }, { level: 1, side: 'left' }, { level: 2, side: 'right' }, { level: 3, side: 'left' }];

const FLOOR = { ro: ['', 'unu', 'doi', 'trei'], en: ['', 'One floor up', 'Two floors up', 'Three floors up'] };
const SIDE = { left: ['stânga', 'left'], right: ['dreapta', 'right'] };

export const SELLER = {
    greet: ['Bună ziua! Căutați ceva anume?', 'Hello! Looking for anything in particular?'],
    stairs: ['Scările sunt în spate.', 'The stairs are at the back.'],
    notYet: ['Încă n-ați găsit-o?', 'Not found it yet?'],
    another: ['Mai vreți una? Căutați ceva anume?', 'Another one? Looking for anything in particular?'],
};

export const bookById = (id) => CLASSICS.find((b) => b.id === id);

/** "La etajul doi, pe peretele din stânga. E cu coperta la vedere." */
export function hintLine(level, side) {
    return [`La etajul ${FLOOR.ro[level]}, pe peretele din ${SIDE[side][0]}. E cu coperta la vedere.`, `${FLOOR.en[level]}, on the ${SIDE[side][1]}-hand wall. It stands cover out.`];
}

/**
 * A new errand: which classic, on which shelf, and the order of the three covers on it.
 * @param {() => number} random a 0–1 source
 * @param {string} [avoid] the book of the previous errand (a second errand asks for another one)
 */
export function newErrand(random = Math.random, avoid = null) {
    const pool = CLASSICS.filter((b) => b.id !== avoid), book = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
    const shelf = SHELVES[Math.min(SHELVES.length - 1, Math.floor(random() * SHELVES.length))];
    const order = CLASSICS.map((b) => b.id);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(random() * (i + 1))); [order[i], order[j]] = [order[j], order[i]]; }
    const hint = hintLine(shelf.level, shelf.side);
    return { book: book.id, level: shelf.level, side: shelf.side, order, hint, held: null, tries: 0,
        ask: [`Un clasic românesc? Luați „${book.title}”, de ${book.author}. ${hint[0]}`, `A Romanian classic? Take "${book.title}", by ${book.author}. ${hint[1]}`] };
}

/** the visitor takes a cover from the shelf (any of the three: the one in hand goes back) */
export function take(errand, id) {
    const book = bookById(id); if (!book) return null;
    errand.held = id;
    return { book, right: id === errand.book };
}

/**
 * Back at the bookseller.
 * @returns {{ result: 'empty' | 'wrong' | 'right', line: [string, string], book?: object }} a wrong book is taken back
 *  (`held` cleared, `tries` counted) and the errand goes on
 */
export function handOver(errand) {
    const want = bookById(errand.book);
    if (!errand.held) return { result: 'empty', line: [`${SELLER.notYet[0]} „${want.title}”, de ${want.author}. ${errand.hint[0]}`, `${SELLER.notYet[1]} "${want.title}", by ${want.author}. ${errand.hint[1]}`] };
    const got = bookById(errand.held);
    if (got.id !== want.id) {
        errand.held = null; errand.tries++;
        return { result: 'wrong', book: got, line: [`Asta e ${got.author.split(' ').at(-1)}. Frumos, dar eu v-am zis ${want.author.split(' ').at(-1)}. Mai urcați o dată?`, `That's ${got.author.split(' ').at(-1)}. Lovely, but I said ${want.author.split(' ').at(-1)}. Up you go again?`] };
    }
    return { result: 'right', book: got, line: got.handOver };
}

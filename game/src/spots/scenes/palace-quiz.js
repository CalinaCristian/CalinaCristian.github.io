// "Ghici cât?" on Piața Constituției: the guide with the umbrella asks her group for the palace's figures, two of the
// tourists shout a guess each, and the visitor says where the real figure lies (below both, between them, above both).
// Three right out of five beats the group. Every figure is the one given by Wikipedia, "Palace of the Parliament"
// (read 2026-12-06; several are disputed elsewhere, so the guide quotes her source): game/research/activities.md →
// Palace of the Parliament. The guide speaks Romanian with an English gloss, the tourists English. Rounds and scoring:
// ../guess-quiz.js. The group stands on the public square, so the game is offered at any hour.
import { activityFlow } from '../participation.js';
import { bucActivity } from '../buc.js';
import { createGuessQuiz, BANDS } from '../guess-quiz.js';

const million = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)} million` : n.toLocaleString('en-GB'));
/** the questions: truth as Wikipedia gives it; ro / en: the guide's question; unit for the tourists' guesses; then her answer */
export const PALACE_QUESTIONS = [
    { id: 'rooms', truth: 1100, unit: 'rooms', ro: 'Câte camere are palatul?', en: 'How many rooms does the palace have?',
        aRo: 'O mie o sută. Folosite în 2013? Vreo patru sute.', aEn: 'Eleven hundred. In use in 2013? About four hundred.' },
    { id: 'weight', truth: 4098500, unit: 'tonnes', ro: 'Cât cântărește clădirea, în tone?', en: 'What does the building weigh, in tonnes?',
        aRo: 'Vreo patru virgulă unu milioane de tone. Nu, n-am cântărit-o eu.', aEn: 'About 4.1 million tonnes. No, I did not weigh it myself.' },
    { id: 'sinking', truth: 6, unit: 'mm a year', ro: 'Cu câți milimetri se scufundă pe an?', en: 'How many millimetres does it sink each year?',
        aRo: 'Șase milimetri pe an. Avem timp să terminăm turul.', aEn: 'Six millimetres a year. We have time to finish the tour.' },
    { id: 'chandeliers', truth: 480, unit: 'chandeliers', ro: 'Câte candelabre atârnă înăuntru?', en: 'How many chandeliers hang inside?',
        aRo: 'Patru sute optzeci. Cine le șterge de praf? Nu întrebați.', aEn: 'Four hundred and eighty. Who dusts them? Do not ask.' },
    { id: 'carpets', truth: 200000, unit: 'm² of carpet', ro: 'Câți metri pătrați de covoare de lână?', en: 'How many square metres of woollen carpet?',
        aRo: 'Două sute de mii de metri pătrați. Nu se scutură pe geam.', aEn: 'Two hundred thousand square metres. Nobody shakes them out of the window.' },
    { id: 'height', truth: 84, unit: 'metres', ro: 'Cât de înalt e, în metri?', en: 'How tall is it, in metres?',
        aRo: 'Optzeci și patru de metri. Și mai are nouăzeci și doi sub pământ.', aEn: 'Eighty-four metres. And another ninety-two below ground.' },
    { id: 'crystal', truth: 3500, unit: 'tonnes of crystal', ro: 'Câte tone de cristal sunt în candelabre și oglinzi?', en: 'How many tonnes of crystal in the chandeliers and mirrors?',
        aRo: 'Trei mii cinci sute de tone. Vă rog, nu trântiți ușile.', aEn: 'Three thousand five hundred tonnes. Please do not slam the doors.' },
];
const FIRST = ['{n}!', 'I say {n}.', '{n}. Easy.', 'Has to be {n}.'], SECOND = ['No way. {n}.', '{n}, final answer.', 'More like {n}.', 'Double it… no: {n}.'];
const LABEL = { lower: 'Lower than both', between: 'Between them', higher: 'Higher than both' };

/** at: where the visitor joins (E); the guide and the group are the scene's own crowd groups flagged quizGuide / quiz */
export function addPalaceQuiz(ctx, { x, z }) {
    const flow = activityFlow(ctx);
    const it = { x, z, y: ctx.ground.heightAt(x, z), r: 2.8, activity: 'ghici-cat', tourActivityIds: ['ghici-cat'], label: 'Join the tour group: “Ghici cât?” (guess how much)',
        cond: (s) => s.spot.entry.id === 'palace-parliament' && !flow.active, use: (s) => begin(s) };
    ctx.interactables.push(it);

    function begin(s) {
        const crowd = s.spot.crowd, guide = crowd?.peds.find((p) => p.group?.quizGuide && !p.hidden), group = crowd?.peds.filter((p) => p.group?.quiz && !p.hidden) || [];
        if (!guide || group.length < 2) { s.ui.toast('The group has moved on', 'The guide and her group are not on the square right now.'); return; }
        // The group makes room: whoever stands between the newcomer and the guide steps aside at walking pace, everybody
        // turns to her, and the two nearest people either side of that lane are the ones who guess.
        const me = { x: s.position.x, z: s.position.z }, L = Math.hypot(guide.x - me.x, guide.z - me.z) || 1, ux = (guide.x - me.x) / L, uz = (guide.z - me.z) / L;
        const lane = (p) => ({ along: (p.x - me.x) * ux + (p.z - me.z) * uz, lat: (p.x - me.x) * -uz + (p.z - me.z) * ux });
        const near = (side) => group.filter((p) => { const q = lane(p); return q.along > .8 && q.along < L - .4 && Math.sign(q.lat || 1) === side; }).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
        const byDistance = [...group].sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
        const rivals = [near(-1) || byDistance[0], near(1) || byDistance[1]]; if (rivals[0] === rivals[1]) rivals[1] = byDistance.find((p) => p !== rivals[0]);
        const makeRoom = (dt) => { for (const p of group) {
            const q = lane(p), side = Math.sign(q.lat || (p.id % 2 ? 1 : -1)), inLane = q.along > -.3 && q.along < L - .5 && Math.abs(q.lat) < 1.05;
            if (inLane) { const st = .8 * dt; p.x += -uz * side * st; p.z += ux * side * st; p.speed = .8; p.phase += dt * .8 * 4.6; } else p.speed = 0;
            const to = Math.atan2(guide.x - p.x, guide.z - p.z); p.yaw += Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)) * Math.min(1, dt * 3); p.tyaw = p.yaw;
        } };
        const quiz = createGuessQuiz(PALACE_QUESTIONS), head = (p) => crowd._headRef(p);
        // the game's own lines come before the square's chatter, one bubble per speaker
        const said = new Map(), bubble = (p, text, sub = '', lang = '') => { said.get(p)?.remove(); const b = s.ui.bubbles?.say(head(p), text, sub, 'friendly', lang); if (b) { b.dataset.prio = '1'; said.set(p, b); } };
        const guideSays = (ro, en) => bubble(guide, ro, en, 'ro'), pose = (p, name, t) => { p.pose = name; p.poseT = t; };
        const fill = (t, n, unit) => t.replace('{n}', `${million(n)}${unit === 'mm a year' ? ' mm' : unit === 'metres' ? ' m' : ''}`);
        const picks = [];
        const restore = () => { for (const p of group) { p.driven = false; p.speed = 0; p.home.x = p.x; p.home.z = p.z; } for (const b of picks) b.remove(); for (const p of rivals) said.get(p)?.remove(); };
        const pick = (r, band) => {
            if (r.phase !== 'pick') return;
            const res = quiz.answer(band); if (!res) return;
            r.phase = 'reveal'; r.t = 0; r.result = res; for (const b of picks) b.disabled = true;
            for (const p of rivals) said.get(p)?.remove();
            guideSays(res.question.aRo, res.question.aEn); // (she keeps her flag upright in the fist: no pointing arm)
            if (res.correct) s.sound.play('coin', .5); else pose(rivals[res.right % 2], 'cheer', 1.2);
            r.progress.value = quiz.snapshot().index;
            r.status.textContent = `${res.correct ? '✓ Right' : '✗ Not this time'}: ${million(res.question.truth)} ${res.question.unit} (Wikipedia). You have ${res.right} of ${quiz.snapshot().index}.`;
        };
        flow.begin(s, {
            title: '☂ Ghici cât? · Guess how much', action: 'Answer', focus: { x: guide.x, y: guide.y + 1.6, z: guide.z },
            help: 'The guide asks for one of the palace\'s figures. Two of her tourists guess first; you say where the real figure lies. Three right out of five beats the group. Buttons, or keys 1 · 2 · 3.',
            key(e, r) { if (e.type !== 'keydown' || e.repeat) return false; const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (!m) return false; pick(r, BANDS[m[1] - 1]); return true; },
            started(_s, r) {
                r.phase = 'intro'; r.t = 0; r.progress.max = 5; r.button.hidden = true;
                BANDS.forEach((band, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.band = band; b.textContent = `${i + 1} · ${LABEL[band]}`; b.disabled = true; b.onclick = () => pick(r, band); r.button.before(b); picks.push(b); });
                for (const p of group) p.driven = true;
                guideSays('Bun. Jucăm «Ghici cât?». Cifrele sunt după Wikipedia, eu doar le țin minte.', 'Right. We play “Guess how much?”. The figures are Wikipedia\'s; I only memorise them.');
                r.status.textContent = 'The guide turns to the group. You are part of it now.';
            },
            update(dt, _s, r) {
                r.t += dt; const cur = quiz.round(); makeRoom(dt);
                if (r.phase === 'intro' && r.t > 3.4) { r.phase = 'ask'; r.t = 0; }
                else if (r.phase === 'ask' && !r.asked) { r.asked = true; guideSays(cur.question.ro, cur.question.en); r.status.textContent = `${cur.index + 1}/5 · ${cur.question.en}`; }
                else if (r.phase === 'ask' && r.t > 2.4) { r.phase = 'a'; r.t = 0; bubble(rivals[0], fill(FIRST[(cur.index + cur.guesses[0]) % FIRST.length], cur.guesses[0], cur.question.unit)); pose(rivals[0], 'wave', 1); }
                else if (r.phase === 'a' && r.t > 1.5) { r.phase = 'b'; r.t = 0; bubble(rivals[1], fill(SECOND[(cur.index + cur.guesses[1]) % SECOND.length], cur.guesses[1], cur.question.unit)); pose(rivals[1], 'wave', 1); }
                else if (r.phase === 'b' && r.t > 1.3) { r.phase = 'pick'; for (const b of picks) b.disabled = false;
                    r.status.textContent = `${cur.index + 1}/5 · ${cur.question.en} They guess ${million(cur.guesses[0])} and ${million(cur.guesses[1])} ${cur.question.unit}. The real figure is…`; }
                else if (r.phase === 'reveal' && r.t > 3.6) {
                    const q = quiz.snapshot(); r.asked = false; r.t = 0;
                    if (q.state === 'asking') { r.phase = 'ask'; return; }
                    r.phase = 'outro'; r.won = q.state === 'won'; r.right = q.right;
                    if (q.right === 5) guideSays('Cinci din cinci. Vreți postul meu?', 'Five out of five. Do you want my job?');
                    else if (r.won) guideSays('Bravo. Ați bătut grupul.', 'Well done. You beat the group.');
                    else guideSays('Data viitoare citiți întâi plăcuțele de pe marginea pieței.', 'Next time, read the plaques along the square first.');
                    r.status.textContent = `${q.right} of 5.`;
                }
                else if (r.phase === 'outro' && r.t > 3.2) {
                    if (r.won) { flow.complete(); return; }
                    s.ui.toast('☂ The group wins this round', `${r.right} of 5: you need three. The plaques on the west edge of the square have most of the answers; she asks again whenever you like.`); flow.cancel('lost');
                }
            },
            cancel: restore,
            complete(s2) { restore(); const n = quiz.snapshot().right; bucActivity(s2, 'palace-parliament', 'ghici-cat', n === 5 ? '☂ Five out of five' : '☂ You out-guessed the group', `${n} of 5 of the palace's figures placed right, against two tourists and a guide who has heard every guess. Figures as given by Wikipedia.`); },
        });
    }
    ctx.extras.palaceQuiz = { interactable: it };
    return it;
}

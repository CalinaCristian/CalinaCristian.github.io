// ALPAB, Expertiza tehnică Podul de Nuc, pp. 4–5 and photos 5–10
// https://alpab.ro/5_EXPERTIZA%20TEHNICA%20POD%20NUC.pdf#page=5
// Asphalt between cement balustrades sculpted as interlaced trunks. Branch
// spacing, relief and tones are estimates. Use the scene's existing rough
// concrete batch for both finishes, with no separate material or texture.
export const podulDeNuc = {
    matches: (way, outline) => way.id === 'w80943953' && outline?.id === 'w1478446295',
    deck: '#696966', fascia: '#a29e93', soffit: '#77756e', material: 'concrete',

    // Cap the existing fascia at +8 cm. The measured clear span is 3.60 m
    // across the path. Keep the walkable deck and mapped outline untouched.
    curb(b, A, B, hw, P) {
        for (const sd of [-1, 1]) {
            const a = sd > 0 ? A : B, z = sd > 0 ? B : A;
            const inner = sd * Math.min(1.8 / hw, 0.98), outer = sd * 1.04;
            b.quad(P(a, outer, .08), P(z, outer, .08), P(z, inner, .08), P(a, inner, .08), '#b6b0a3', 'concrete');
            b.quad(P(a, inner, .08), P(z, inner, .08), P(z, inner, 0), P(a, inner, 0), '#8a8578', 'concrete');
        }
    },

    // Sample directly on the collision rail. Boughs cross at slightly
    // different depths and fork at irregular heights, like the cast relief.
    railing(b, rail, samples, side) {
        const last = rail.length - 1, bays = Math.max(1, Math.round(samples[last].s / 2));
        const point = (u, h, depth = 0) => {
            const k = u * last / bays, i = Math.min(Math.floor(k), last - 1), t = k - i;
            const a = samples[i], c = samples[i + 1];
            return [
                rail[i][0] + (rail[i + 1][0] - rail[i][0]) * t + a.nx * side * depth,
                a.y + (c.y - a.y) * t + h,
                rail[i][1] + (rail[i + 1][1] - rail[i][1]) * t + a.nz * side * depth,
            ];
        };
        const branch = (a, c, r, tip) => b.rod(a, c, r, '#aaa598', 'concrete', 5, tip);
        for (let i = 0; i <= bays; i++) {
            const end = i === 0 || i === bays;
            b.rod(point(i, .04), point(i, end ? 1.09 : 1.04), .112, '#999488', 'concrete', 6, end ? .102 : .079);
            if (i === bays) break;
            b.rod(point(i, 1), point(i + 1, 1), .081, '#b8b2a6', 'concrete', 6);
            const bend = Math.sin(i * 2.4 + side);
            const left = point(i + .28 + .07 * bend, .47 + .1 * bend, -.032);
            const right = point(i + .70 - .05 * bend, .49 - .07 * bend, .032);
            branch(point(i, .16), left, .083, .067);
            branch(left, point(i + .83, 1), .069, .047);
            branch(point(i + 1, .21), right, .079, .058);
            branch(right, point(i + .14, 1), .063, .045);
            if (bend > 0) branch(right, point(i + .92, .98), .055, .037);
            else branch(left, point(i + .15, 1), .054, .04);
        }
    },
};

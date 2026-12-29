// Hall w545176891. game/research/bucharest-floreasca.md records the yellow
// cladding, grey band and salmon annex from the Garibaldi street review.
// The project description confirms changing rooms and halls in the annex.
// https://www.antena3.ro/economic/regio/p-liceul-teoretic-c-a-rosetti-bucuresti-infrastructura-moderna-pentru-invatamant-de-performanta-249229.html
// Keep the existing measured wall, sill and door positions. Frame divisions,
// hardware and the short view into the hall are architectural estimates.
export function rosettiAnnex(b, g, render) {
    const { x, z, nx, nz } = g, ry = Math.atan2(nx, nz);
    const pt = (u, depth) => [x + nz*u + nx*depth, z - nx*u + nz*depth];
    function block(left, right, bottom, top, back, front, col, mat) {
        const [cx, cz] = pt((left+right)*.5, (back+front)*.5);
        b.box(cx, bottom, cz, right-left, top-bottom, front-back, col, { ry, mat });
    }
    const enamel = '#e6e6de', shadow = '#525f61', sill = '#bdb8ad';
    // The low entrance projects beyond the tall hall's OSM outline.
    // Match the existing extension only, leaving the yard walkable.
    b.colPolygon([pt(-6.5,0),pt(6.5,0),pt(6.5,4.8),pt(-6.5,4.8)], {y1:4.5});
    // Open shell with genuine reveals. Glass is set behind the render.
    block(-6.5, 6.5, 2.62, 4.2, 4.51, 4.8, render);
    for (const s of [-1, 1]) {
        const left = s < 0 ? -6.5 : 6.08;
        block(left, left+.42, 0, 2.62, 4.5, 4.8, render);
        block(left, left+.42, 0, 4.2, 0, 4.5, render);
    }
    for (const [a, c] of [[-6.08,-4.48], [-2.52,6.08]]) {
        block(a,c,0,.6,4.51,4.8,render);
        block(a-.02,c+.02,0,.23,4.78,4.825,'#837d74');
        block(a,c,.56,.6,4.56,4.9,sill);
        block(a,c,.53,.56,4.8,4.846,'#a48c80');
        const n = Math.round((c-a)/1.46);
        for (let i=0; i<=n; i++) {
            const u = a + i*(c-a)/n;
            block(u-.048,u+.048,.6,2.62,4.53,4.72,enamel);
            if (i<n) {
                const mid = u+(c-a)/(2*n);
                block(mid-.022,mid+.022,.64,2.06,4.59,4.684,'#cacfc9');
            }
        }
        for (const y of [.6,2.04,2.55]) block(a,c,y,y+.07,4.55,4.705,enamel);
        for (const y of [.67,2.11]) block(a,c,y,y+.018,4.58,4.65,shadow);
        block(a,c,.61,2.6,4.573,4.58,'#adc6ce','foyer');
    }
    // A pair of framed entrance doors, kick plates and pull handles.
    block(-4.48,-2.52,0,.08,4.52,4.98,'#8b8c87');
    for (const u of [-4.42,-3.5,-2.58]) block(u-.055,u+.055,.08,2.62,4.53,4.76,enamel);
    for (const y of [.08,.96,2.19,2.54]) block(-4.48,-2.52,y,y+.08,4.55,4.72,enamel);
    for (const s of [-1,1]) {
        const u = -3.5 + .46*s, hand = -3.5 + .16*s;
        block(u-.41,u+.41,.13,.36,4.58,4.69,'#939e9c');
        block(hand-.019,hand+.019,.84,1.41,4.82,4.86,'#4f5b60');
        for (const y of [.88,1.34]) block(hand-.017,hand+.017,y,y+.035,4.655,4.82,'#899796');
    }
    block(-4.48,-2.52,.32,2.6,4.573,4.58,'#a7bfc6','foyer');
    // The rear corridor is visible through the windows and door transom.
    block(-6.09,6.09,.02,.07,.05,4.52,'#85817a');
    block(-6.09,6.09,2.87,2.94,.05,4.52,'#bdbcb1');
    block(-6.09,6.09,.07,2.88,.08,.16,'#b7b4a9');
    block(-6.09,6.09,.07,.96,.16,.19,'#747f80');
    for (const u of [-3.5,3.8]) {
        block(u-1,u+1,.07,2.32,.17,.29,'#677274');
        for (const s of [-1,1]) block(u+.44*s-.4,u+.44*s+.4,.95,2.18,.29,.31,'#35494e','gd');
    }
    for (const u of [-4,0,4]) block(u-.7,u+.7,2.81,2.86,2.43,2.72,'#e2dcc6','e');
    // Dark drip line, pale roof cap and two narrow rainwater stacks.
    block(-6.58,6.58,4.14,4.23,-.01,4.91,'#8a796f');
    block(-6.7,6.7,4.23,4.45,-.12,4.95,'#d9d4c8');
    block(-6.72,6.72,4.45,4.5,-.13,4.98,'#a6adae');
    for (const u of [-6.32,6.32]) {
        const [px,pz] = pt(u,4.88);
        b.cyl(px,.12,pz,.055,.055,4.04,'#a1a7a5',8);
        for (const y of [.45,2.28,3.8]) block(u-.063,u+.063,y,y+.035,4.8,4.944,'#777f7d');
    }
}

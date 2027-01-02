import { offset } from './kit.js';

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

// Rosetti campus survey and source limits in research/bucharest-floreasca.md.
// The tall hall's yard elevation is visible in the 2025 oblique. The earlier
// yellow-over-grey street elevation returns above the existing east annex.
export function rosettiHall(b, h) {
    b.prism(h, 0, 12.3, '#c9cbc6', { top:false });
    b.prism(offset(h,.12), 12.1, 12.5, '#a9adab', { top:false });
    b.cap(offset(h,.12), 12.5, '#52615c');
    for (let i=0; i<h.length; i++) {
        const [x,z]=h[i], [x1,z1]=h[(i+1)%h.length];
        const len=Math.hypot(x1-x,z1-z), ux=(x1-x)/len, uz=(z1-z)/len;
        const pt=(u,y,d)=>[x+ux*u+uz*d, y, z+uz*u-ux*d];
        const plane=(a,c,y,t,d,col,mat='m')=>b.quad(pt(a,y,d),pt(c,y,d),pt(c,t,d),pt(a,t,d),col,mat,[uz,0,-ux]);
        if (i!==2) {
            plane(0,len,7.4,12.1,.05,'#e2c64a');
            for (let y=4.4; y<7.2; y+=.32) plane(0,len,y,y+.12,.06,'#8e9494');
            const n=Math.round(len/1.2);
            for (let k=1;k<n;k++) plane(k*len/n-.02,k*len/n+.02,7.4,12.1,.085,'#cdb23d');
            continue;
        }
        // This edge runs east to west. The three bays and their piers follow
        // the breaks in the aerial. The window subdivisions are estimates.
        const side=len*.28;
        plane(0,side,.34,12.1,.02,'#e6d579');
        plane(side,len-side,.34,12.1,.02,'#e4dcc4');
        plane(len-side,len,.34,12.1,.02,'#e7b391');
        plane(0,len,0,.34,.04,'#a3a39a');
        for (let k=0;k<3;k++) {
            const a=.9+k*len*3/8, c=(k*3/8+.25)*len-.9;
            plane(a-.1,c+.1,5.05,8.12,.052,'#f2f2ea');
            const span=(c-a)/2;
            for (let j=0;j<2;j++) {
                const start=a+j*span, step=(span-.33)/3;
                for (let n=0;n<3;n++) {
                    const u=start+.165+n*step;
                    plane(u+.04,u+step-.04,5.17,8,.08,'#48585f','g');
                }
            }
            const [cx,,cz]=pt((a+c)*.5,5,.14);
            b.box(cx,4.96,cz,c-a+.32,.13,.28,'#b8b8b0',{ry:Math.atan2(-uz,ux)});
        }
    }
    b.colPolygon(h,{y1:12.5});
}

// w544207404. The four slopes meet over a shortened ridge. The former
// triangular gables filled the ends right up to the ridge.
export function rosettiGymRoof(b, g, y) {
    const lo=offset(g,.45), eave=y+.17;
    const [a,c,d,e]=lo.map(([x,z])=>[x,eave,z]);
    function ridge(s,t,u,v) {
        const mix=i=>.36*(s[i]+t[i])+.14*(u[i]+v[i]);
        return [mix(0),y+1.4,mix(2)];
    }
    const north=ridge(a,e,c,d), south=ridge(c,d,a,e), up=[0,1,0];
    b.lip(g,lo,y,'#d8d1bf',-1);
    b.ring(lo,y,eave,'#504339');
    b.quad(a,c,south,north,'#75594a','m',up);
    b.quad(d,e,north,south,'#75594a','m',up);
    b.tri(a,north,e,'#785e50','m',up);
    b.tri(c,d,south,'#785e50','m',up);
}

// Both south-facing slopes of the U appear in the roof views. Size the
// arrays in metres from the two west hips. Two 65-panel banks implement
// the project total. Narrower rows up-slope clear the oblique roof ends.
export function rosettiSolar(b, lo, hi, base, ridge) {
    for (const i of [2,6]) {
        const [x,z]=lo[i+1], [x1,z1]=lo[i], length=Math.hypot(x1-x,z1-z);
        const ux=(x1-x)/length, uz=(z1-z)/length;
        const run=(hi[i+1][0]-x)*uz-(hi[i+1][1]-z)*ux;
        const pt=(u,v,h)=>[x+ux*u+uz*v,base+(ridge-base)*v/run+h,z+uz*u-ux*v];
        const up=[0,1,0];
        for (let row=0;row<4;row++) {
            const n=row===0?17:16, start=4.78, end=start+n*1.51;
            const v=.42+.95*row, far=v+.95;
            b.quad(pt(start,v,.08),pt(end,v,.08),pt(end,far,.08),pt(start,far,.08),'#9da4a3','m',up);
            if (!row) b.quad(pt(start,v,0),pt(end,v,0),pt(end,v,.08),pt(start,v,.08),'#485158','m',[-uz,0,ux]);
            for (let k=0;k<n;k++) {
                const a=start+k*1.51+.035, c=a+1.44;
                b.quad(pt(a,v+.035,.105),pt(c,v+.035,.105),pt(c,far-.035,.105),pt(a,far-.035,.105),'#344857','m',up);
            }
        }
    }
}

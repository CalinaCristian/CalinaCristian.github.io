// The façades along the access lane, based on views from the Mobexpert
// side and operator photographs. See research/pipera-yard.md.
// Each band takes the place of a strip of the wall. Trim and dividing
// ribs use the existing detail mesh, with no additional materials.
import { rgb, shadeRgb } from './geobuild.js';
import { emitPiperaCourt } from './pipera-court.js';

// Plain raised lettering and support rails in the same near-detail batch.
const LETTERS = {
    F: [[0,0,0,1,.78,1],[0,.53,.62,.53]],
    A: [[0,0,.39,1,.78,0],[.16,.38,.62,.38]],
    N: [[0,0,0,1,.76,0,.76,1]],
    M: [[0,0,0,1,.39,.41,.78,1,.78,0]],
    2: [[0,.81,.16,1,.58,1,.72,.83,.72,.68,0,0,.75,0]],
    4: [[.57,0,.57,1,0,.33,.78,.33]],
    7: [[0,1,.74,1,.21,0]],
};

function roofLetters(detail, label, x, y, z, nx, nz) {
    const dark = rgb('#293342'), fan = label === 'FAN';
    const colour = rgb(fan ? '#152767' : '#f1deb0');
    const point = (u,v,d) => [x + nz*u + nx*d, y+v, z - nx*u + nz*d];
    const width = label.length * 1.25, rot = Math.atan2(nx,nz);
    for (const side of [-1,1]) {
        const [px,,pz] = point(side*width*.36,0,-.32);
        detail.box(px,y-.12,pz,.09,1.62,.09,rot,dark);
    }
    for (const v of [.31,1.39]) {
        const [px,,pz] = point(0,v,-.21);
        detail.box(px,y+v,pz,width,.075,.16,rot,dark);
    }
    const front = [nx,0,nz], back = [-nx,0,-nz], r = fan ? .11 : .063;
    for (let j=0; j<label.length; j++) for (const line of LETTERS[label[j]]) {
        const left = 1.25*j - width/2 + .15;
        for (let i=2; i<line.length; i+=2) {
            const a = left + 1.2*line[i-2], b = .31 + 1.13*line[i-1];
            const c = left + 1.2*line[i], d = .31 + 1.13*line[i+1];
            const k = r / Math.hypot(c-a,d-b), du = k*(b-d), dv = k*(c-a);
            const strip = depth => [[a+du,b+dv],[a-du,b-dv],[c-du,d-dv],[c+du,d+dv]].map(([u,v]) => point(u,v,depth));
            const near = strip(.045), far = strip(-.14);
            detail.face4(...near,colour,front);
            detail.face4(...far,dark,back);
            for (let t=0; t<4; t++) {
                const next = (t+1)%4;
                detail.face4(near[t],far[t],far[next],near[next],dark);
            }
        }
    }
}

export function emitPiperaWall(solid, detail, id, edge, wall) {
    if (id==='w547396719' || id==='w547396750' || id==='w547396740')
        return emitPiperaCourt(solid, detail, id, edge, wall);
    const { ax, az, bx, bz, L, nx, nz, y0, h } = edge;
    const fan = id === 'w823098859', dataCentre = id === 'w823098863';
    const tower = id === 'w1334249234' || id === 'w1334249235' || id === 'w1334249236' || id === 'w1334249237';
    const artifex = id === 'w105581534';
    if ((L < 12 && !fan && !dataCentre && !tower) || h-y0 < (artifex ? 5 : 6)) return false;
    const ux = (bx-ax)/L, uz = (bz-az)/L;
    const pane = (a, b, lo, hi, colour) => {
        solid.wall(ax+ux*a, az+uz*a, ax+ux*b, az+uz*b, lo, hi, nx, nz, colour);
    };
    const course = (a, b, colour) => pane(0, L, a, b, colour);
    const rib = (s, width, lo, hi, depth, colour) => {
        detail.box(ax+ux*s+nx*depth/2, lo, az+uz*s+nz*depth/2, depth, hi-lo, width,
            Math.atan2(ux, uz), colour);
    };
    const yellow = rgb('#d7ae46'), steel = rgb('#58616d'), blue = rgb('#476881');
    if (tower) {
        // The north tower spans two mapped outlines. Use the same slab datum
        // on both, with a continuous shadow under each projecting edge.
        const step=(h-y0)/22, glass=rgb('#49454a'), rim=rgb('#e3e2df');
        if (step<2.7 || L<1) return false;
        const crown=id==='w1334249235' && nx>.8 && L>45;
        const floors=crown ? 20 : 22;
        for (let i=0;i<floors;i++) {
            const y=y0+step*i, top=y+step;
            course(y,y+.51,shadeRgb(steel,.65));
            course(y+.51,top-.53,shadeRgb(glass,.88+(i*7%5)*.06));
            course(top-.53,top-.23,shadeRgb(wall,.44));
            course(top-.23,top,rim);
            rib(L/2,L-.08,top-.23,top,.66,rim);
        }
        if (crown) {
            const low=y0+step*floors;
            course(low,low+.58,rim);
            const split=[0,.13,.36,.61,.84,1];
            for(let i=0;i<5;i++) pane(L*split[i],L*split[i+1],low+.58,h-.8,i%2 ? rgb('#28262c') : wall);
            course(h-.8,h,rim);
            rib(L/2,L-.08,h-.28,h,.68,rim);
        }
        const cap=y0+floors*step-.24;
        const bays=Math.max(1,Math.round(L/6.6));
        for (let j=0;j<bays;j++) {
            rib((j+.5)*L/bays,.14,y0,cap,.12,steel);
            rib((j+.08)*L/bays,Math.min(.92,L/bays*.12),y0,cap,.39,wall);
        }
        return true;
    }
    if (artifex) {
        // The steps are on the short east face, toward the road. Leave
        // the long, windowless return on the south side intact.
        const base=1.15;
        course(y0,base,shadeRgb(wall,.52));
        if (nx>.85) {
            const centre=L/2, top=h-.69, brown=rgb('#5f4436');
            const spans=[0,.16,.36,.39,.61,.64,.84,1];
            for (let i=0;i<spans.length-1;i++) {
                const a=L*spans[i], b=L*spans[i+1];
                if (i===3) {
                    pane(a,b,base,top,brown);
                    rib(centre,.065,base,top,.09,steel);
                } else if (i%2) {
                    pane(a,b,base,base+.55,wall);
                    pane(a,b,base+.55,top,steel);
                    rib((a+b)/2,.1,base+.55,top,.08,wall);
                    rib((a+b)/2,b-a,top-.94,top-.86,.08,wall);
                } else pane(a,b,base,top,wall);
            }
            course(top,h,wall);
            for(let i=0;i<6;i++) rib(centre,L*.71,y0+i*(base-y0)/6,y0+(i+1)*(base-y0)/6,3.15-i*.36,shadeRgb(wall,.70));
            rib(centre,L*.87,top,top+.19,1.34,wall);
        } else course(base,h,wall);
    } else if (id === 'w231123133') {
        // Only two high openings are identifiable in the northern
        // end wall. Keep the blocked part of this elevation opaque.
        course(y0,y0+.57,shadeRgb(wall,.63));
        if(nz<-.8) {
            const sill=h-3.07, head=h-1.79;
            course(y0+.57,sill,wall);
            const breaks=ux>0?[0,.29,.37,.42,.5,1]:[0,.5,.58,.63,.71,1];
            for(let i=0;i<5;i++) pane(L*breaks[i],L*breaks[i+1],sill,head,i%2?steel:wall);
            course(head,h,wall);
        } else course(y0+.57,h,wall);
    } else if (id === 'w231123139') {
        // Three rows of strip windows, with the salmon return nearest
        // the brick school. Keep the end bay at the northwest corner.
        const front=nx<-.7 && nz>.5, salmon=rgb('#d98a7d');
        if (L<20) course(y0,h,nz<0?salmon:wall);
        else {
            const bay=front ? L*.15 : 0;
            const a=uz>0 ? bay : 0, b=uz>0 ? L : L-bay;
            if (bay) pane(uz>0?0:b,uz>0?a:L,y0,h,salmon);
            for (let i=0;i<3;i++) {
                const dy=(h-y0)/3, y=y0+i*dy;
                pane(a,b,y,y+.29*dy,wall);
                pane(a,b,y+.29*dy,y+.78*dy,steel);
                pane(a,b,y+.78*dy,y+dy,wall);
                const count=Math.round((b-a)/1.72);
                for(let j=1;j<count;j++) rib(a+j*(b-a)/count,j%4 ? .076 : .34,y+.29*dy,y+.78*dy,.083,wall);
            }
        }
    } else if (fan || dataCentre) {
        const cladding = rgb(fan ? '#e2e4e1' : '#a5a3a0'), dark = rgb('#233849');
        if (nz < .8 || L < 12) {
            // Only the long frontage facing the forecourt is documented.
            course(y0,h,cladding);
            return true;
        }
        const at = t => y0 + t*(h-y0);
        const fromWest = t => L*(ux > 0 ? t : 1-t);
        const strip = (a,b,lo,hi,col) => pane(fromWest(ux>0 ? a : b),fromWest(ux>0 ? b : a),at(lo),at(hi),col);
        const trim = (t,w,lo,hi,d,col) => rib(fromWest(t),w,at(lo),at(hi),d,col);
        // Aligned low buildings, distinct frontage divisions. West to east
        // is independent of the winding of each mapped outline.
        const glass = fan ? .76 : 1;
        const base = fan ? [[0,.16],[.16,.30,dark],[.30,.45],[.45,.60,rgb('#17212a')],[.60,.76]]
            : [[0,.46],[.46,.55,dark],[.55,.78],[.78,.88,dark],[.88,1]];
        for (const [a,b,door] of base) {
            if (fan || door) strip(a,b,0,.38,door || cladding);
            else {
                strip(a,b,0,.17,cladding);
                strip(a,b,.17,.35,dark);
                strip(a,b,.35,.38,steel);
            }
            if (door) {
                for (const t of [a,b]) trim(t,.16,0,.38,.19,steel);
                if (b < .56) trim((a+b)/2,.065,0,.38,.08,cladding);
                trim((a+b)/2,(b-a)*L,.355,.39,.42,steel);
            }
        }
        const count = fan ? 13 : 18;
        for (let i=0;i<count;i++) {
            const a = glass*i/count, b = glass*(i+1)/count;
            const tint = shadeRgb(wall,.88 + (i*7%5)*.057);
            strip(a,b,.38,.60,shadeRgb(tint,.74));
            strip(a,b,.60,.80,dataCentre ? dark : tint);
            strip(a,b,.80,1,tint);
            if (i) trim(a,.06,.38,1,.07,dark);
        }
        for (const t of [.38,.60,.80]) trim(glass/2,glass*L,t-.006,t+.006,.1,steel);
        if (fan) {
            strip(glass,1,0,1,rgb('#929798'));
            for (const t of [.02,.43,glass]) trim(t,.8,0,1,.14,cladding);
            for (let i=0;i<30;i++) trim(glass+(.5+i)*(1-glass)/30,.09,0,1,.09,steel);
        }
        const entry = fan ? .23 : .505;
        trim(entry,fan ? 5.2 : 3.5,0,.034,.72,cladding);
        trim(entry,fan ? 5.1 : 3.4,.29,.309,.1,steel);
        const letterS = fromWest(fan ? .325 : .51);
        roofLetters(detail,fan ? 'FAN' : 'M247',ax+ux*letterS,h,az+uz*letterS,nx,nz);
        return true;
    } else if (id === 'w45726664' || id === 'w41377003') {
        // Two full window ribbons. Only the Media Office end bay has
        // the extra upper glazing. Keep the main parapet opaque.
        const media = id === 'w41377003';
        const corner = media && (nx > .8 || nz < -.8);
        const width = corner ? Math.min(L*.3, 10) : 0;
        const start = nx > .8 ? uz > 0 : ux < 0;
        const lo = start ? width : 0, hi = start ? L : L-width;
        const floor = (h-y0) / (media ? 2.55 : 2);
        const gap = media ? .12 : .42;
        let y = y0;
        for (let i=0; i<2; i++) {
            const sill = y0 + floor*(i+.25), top = sill+floor*.4;
            pane(lo,hi,y,sill,wall);
            const n = Math.round((hi-lo)/(media?1.72:2.25));
            for (let j=0; j<n; j++) {
                const a = lo+(hi-lo)*j/n, b = lo+(hi-lo)*(j+1)/n;
                pane(a,a+gap,sill,top,wall);
                pane(a+gap,b,sill,top,shadeRgb(blue, .76+.07*(j%4)));
            }
            rib((lo+hi)/2,hi-lo-.08,sill-.09,sill,.11,shadeRgb(wall,.85));
            y = top;
        }
        pane(lo,hi,y,h,wall);
        if (corner) {
            const a = start ? 0 : hi, b = a+width;
            for (let j=0;j<4;j++) {
                const y = y0+(h-y0)*j/4, dy = (h-y0)/4;
                pane(a,b,y,y+dy*.25,wall);
                pane(a,b,y+dy*.25,y+dy*.78,blue);
                pane(a,b,y+dy*.78,y+dy,wall);
            }
            for (let j=0;j<5;j++) rib(a+(j+.5)*width/5,j===1?.76:.10,y0,h-.17,.13,j===1?steel:wall);
        }
    } else if (id === 'w250732388') {
        const plinth = y0+(h-y0)*.43;
        course(y0,plinth,shadeRgb(steel,.43));
        if (nz > .8) {
            const y = plinth+(h-plinth)*.32;
            course(plinth,y,wall);
            let a = 0;
            for (const t of (ux > 0 ? [.51,.72] : [.28,.49])) {
                const centre = t*L;
                pane(a,centre-L*.066,y,y+1.36,wall);
                pane(centre-L*.066,centre+L*.066,y,y+1.36,shadeRgb(blue,.6));
                a = centre+L*.066;
            }
            pane(a,L,y,y+1.36,wall);
            course(y+1.36,h,wall);
            rib(L*(ux > 0 ? .53 : .47),L*.29,y0,y0+4.3,.16,rgb('#252932'));
        } else course(plinth,h,wall);
        const n = Math.round(L/1.35);
        for (let i=1; i<n; i++) rib(L*i/n,.034,plinth,h-.17,.048,shadeRgb(wall,.74));
        rib(L/2,L-.06,plinth-.19,plinth,.32,shadeRgb(wall,.86));
    } else if (id === 'w38282995') {
        // The hall's eastern face is striped only along part of its length.
        const sill = y0 + .6;
        course(y0, sill, shadeRgb(wall,.69));
        if (nx < .8) course(sill, h, wall);
        else {
            const n = Math.round(L/5.7), pitch = L/n;
            for (let i=0; i<n; i++) {
                const a = i*pitch, b = (i+1)*pitch;
                const north = (uz > 0 ? i : n-i-1) < n*.57;
                const split = north ? a+pitch*.44 : a;
                if (north) pane(a, split, sill, h, yellow);
                pane(split, b, sill, h, wall);
                if (i) rib(a, .09, sill, h-.17, .10, steel);
            }
        }
    } else if (id === 'w318991477') {
        // Reception. Glazed stair bay in the south wall. The upper
        // window ribbon continues round the east corner.
        if (nx < .8 && nz < .8) course(y0, h, wall);
        else {
            const at = t => y0+(h-y0)*t;
            const front = nz > .8, bay = L*(ux>0 ? .72 : .28);
            const strips = front ? [[0,bay-3.4],[bay+3.4,L]] : [[0,L]];
            if (front) {
                pane(bay-3.4,bay+3.4,y0,h,blue);
                for (let i=-2; i<=2; i++) rib(bay+i*1.7,.11,y0,h-.17,.17,steel);
                for (let i=1; i<8; i++) rib(bay,6.8,at(i/8)-.06,at(i/8)+.06,.11,steel);
            }
            for (const [a,b] of strips) {
                let lo = y0;
                for (const t of front ? [.115,.58] : [.58]) {
                    pane(a,b,lo,at(t-.055),wall);
                    pane(a,b,at(t-.055),at(t),yellow);
                    pane(a,b,at(t),at(t+.184),blue);
                    pane(a,b,at(t+.184),at(t+.239),yellow);
                    const n = Math.round((b-a)/1.85);
                    for (let j=1; j<n; j++) rib(a+j*(b-a)/n,.07,at(t),at(t+.184),.08,steel);
                    lo = at(t+.239);
                }
                pane(a,b,lo,h,wall);
            }
        }
    } else if (id === 'w318991476') {
        course(y0,h-.38,wall);
        course(h-.38,h,shadeRgb(wall,.77));
    } else if (id === 'w318991472') {
        course(y0,h-.36,wall);
        course(h-.36,h,blue);
        if (nz > .8) {
            const n = Math.round(L/5.4);
            for (let i=0; i<n; i++) rib((i+.5)*L/n,1.35,h-2.1,h-1.12,.09,steel);
        }
    } else return false;
    rib(L/2,L-.06,h-.17,h,.13,shadeRgb(wall,.71));
    return true;
}

// Low vents in two rows and the raised strip visible behind them.
export function emitHallVents(roof, b, collider) {
    if (b.ring.length !== 4 || b.holes.length || b.roofProfile?.shape !== 'flat') return;
    const [a, p, , q] = b.ring;
    const length = Math.hypot(p[0]-a[0],p[1]-a[1]), width = Math.hypot(q[0]-a[0],q[1]-a[1]);
    if (Math.min(length,width) < 48) return;
    const rotation = Math.atan2(a[1]-p[1], p[0]-a[0]);
    const at = (u,v) => [a[0]+u*(p[0]-a[0])+v*(q[0]-a[0]), a[1]+u*(p[1]-a[1])+v*(q[1]-a[1])];
    const frame = rgb('#969693'), top = rgb('#d0d3d3'), boxes = [];
    function box(x,z,y,w,dy,d,col) {
        roof.box(x,y,z,w,dy,d,rotation,col);
        boxes.push({x,z,hw:w/2,hd:d/2,top:y+dy});
    }
    for (const t of [.31,.56]) for (let j=0; j<5; j++) {
        const [x,z] = at(t,.14+j*.175);
        box(x,z,b.h,1.65,.26,2.36,frame);
        box(x,z,b.h+.26,1.45,.16,2.16,top);
    }
    const [x,z] = at(.13,.5);
    box(x,z,b.h,2.8,.72,width*.82,frame);
    const roofAt = collider.roofHeightAt, cs = Math.cos(rotation), sn = Math.sin(rotation);
    collider.h = collider.y1 = b.h+.72;
    collider.roofHeightAt = (x,z,radius=0) => {
        for (let i=boxes.length-1; i>=0; i--) {
            const t = boxes[i], dx = x-t.x, dz = z-t.z;
            const u = Math.max(0,Math.abs(dx*cs-dz*sn)-t.hw), v = Math.max(0,Math.abs(dz*cs+dx*sn)-t.hd);
            if (u*u+v*v <= radius*radius) return t.top;
        }
        return roofAt(x,z,radius);
    };
}

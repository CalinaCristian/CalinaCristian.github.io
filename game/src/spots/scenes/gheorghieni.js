// Strada Gheorghieni 36, from the adjacent west terrace at no. 34.
// The two visible decks and exposed lower return differ from the five
// mapped levels. See research/gheorghieni-36.md for the alignment.
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const id = 'w860666091';
const ring = [[-882.5,626.7],[-882.4,642.2],[-861.3,642.2],[-861.3,656.7],
    [-846.9,656.7],[-846.9,628.3],[-861.8,628.4],[-861.8,626.6]];

export function prepareGheorghieni(ctx) {
    if (ctx.data.id !== 'buc-parliament' || ctx.skipBuildings.has(id)) return;
    const b = ctx.data.buildings.find(v => v.id === id);
    if (!b?.backdrop || b.k !== 'residential' || b.lv !== 5 || b.h != null || b.holes?.length ||
        b.layer || b.part || b.hasParts || b.minH != null || b.minLv != null || b.roof || b.roofTags ||
        b.roofH != null || b.estimatedRoof || b.estimatedHeight || b.estimatedLevels || b.c || b.mat ||
        b.rc || b.name || b.poly?.length !== ring.length ||
        b.poly.some(([x,z],i) => x !== ring[i][0] || z !== ring[i][1])) return;
    const concrete = spotWallColour(b);
    if (!concrete) return;

    ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return () => {
        const grades = b.poly.map(([x,z]) => ctx.ground.heightAt(x,z));
        const lo = Math.min(...grades) - .28, y = Math.max(...grades) + .08;
        const [nw,sw,corner,foot,se,ne,jog,step] = b.poly;
        const east = [se[0],corner[1]];
        const north = [nw,sw,east,ne,jog,step], south = [corner,foot,se,east];
        const batch = new GeoBatch();
        batch.prism(b.poly,lo,y,(x,h,z) => z < corner[1] ? '#58534a' : '#a8a190');
        frame(batch,north,y,concrete);
        const group = batch.build('gheorghieni-frame',{castShadow:false});
        group.userData.source = id;
        ctx.add(group);
        for (const [poly,h] of [[north,5.9],[south,2.6]]) {
            ctx.poly(poly,{source:id,sources:[id],y0:lo,y1:y+h});
        }
    };
}

function frame(batch,north,y,concrete) {
    const steel = '#764f3c', shade = '#958f81', edge = '#b1a992';
    const box = (x,z,h,w,d,rise,colour) => batch.box(x,y+h,z,w,rise,d,colour);
    // The upper slab is interrupted at the stair core. Keep the sides of
    // this opening physical, including the undersides seen from the yard.
    const [nw,sw,east,ne,jog,step] = north;
    for (const h of [2.95,5.9]) {
        const slab = [nw,sw,[-861.6,642.2],[-861.6,637.3],[-858.3,637.3],[-858.3,642.2],east,ne,jog,step];
        // The decks overhang the piers. Bake the shelter into the floor
        // and soffit colours without an extra shadow map for the backdrop.
        const deck = (x,y,z,nx,ny) => ny < -.5 ? '#504b44' :
            ny > .5 && h < 5 ? '#625d52' : concrete;
        batch.prism(slab,y+h-.28,y+h,deck,'concrete',{bottom:true});
        box(-859.95,641.42,h-.28,3.3,1.56,.28,deck);
        box(-864.6,641.76,h-.53,34.6,.35,.25,edge);
        box(-864.6,635.18,h-.53,34.6,.35,.25,shade);
        box(-861.8,639.1,h-2.95,.38,4.4,2.67,shade);
        box(-858.1,639.1,h-2.95,.38,4.4,2.67,shade);
        box(-859.95,641.99,h-2.95,3.75,.36,2.67,concrete);
        box(-859.95,637.04,h-2.95,3.75,.43,2.67,shade);
    }
    // Concrete piers and exposed starter cages. Their spacing and bar
    // counts are simplified for this peripheral building.
    for (const x of [-881.9,-876.9,-871.2,-865.5,-854.2,-847.4]) {
        for (const z of [x < -862 ? 627.3 : 629,635.18,641.76]) {
            const colour = z === 641.76 ? concrete : z === 635.18 ? '#625951' : shade;
            for (const h of [0,2.95]) box(x,z,h,.54,.52,2.67,colour);
            for (const dx of [-.17,.17]) box(x+dx,z,5.9,.045,.055,1.12,steel);
        }
    }
    for (const x of [-861.8,-858.1]) {
        for (let i=0;i<6;i++) box(x,637.5+.84*i,5.9,.046,.046,1.32,steel);
        box(x,639.6,6.55,.052,4.24,.04,steel);
    }
    // South of the decks, the concrete stops at the first row of walls.
    // Long open slots between the piers are visible below the lintels.
    for (const x of [-861.1,-856.5,-851.9,-847.1]) {
        for (const z of [643.4,649.1,655.5]) {
            box(x,z,.52,.36,1.3,1.36,concrete);
            for (const dz of [-.46,0,.46]) box(x,z+dz,2.6,.05,.05,2.36,steel);
        }
        box(x,649.45,1.88,.36,13.4,.72,concrete);
        box(x,649.45,0,.36,13.4,.52,shade);
    }
}

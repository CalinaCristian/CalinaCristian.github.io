// Calea Plevnei 230 and the Afluentului convenience shop.
// Source patches and the limits of the sightlines in research/grozavesti-plevnei-infill.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { GROCERY } from './shop-furniture.js';

const outlines={
    w1453379411:[[544.8767,-654.1563],[538.3833,-648.7664],[537.5249,-649.7888],
        [536.0704,-648.5886],[535.1723,-649.6777],[528.3371,-644.0211],[529.1558,-643.032],
        [526.1753,-640.5648],[530.3638,-635.6084],[543.9389,-647.0327],[548.0559,-650.3222]],
    w1558619729:[[562.8867,-599.9906],[567.266,-604.1802],[571.375,-599.9128],[566.9958,-595.712]]
};
export function plevneiInfillFront(b) {
    const ring=outlines[b.sourceId], p=b.roofProfile;
    // The pack labels both as 'house'. The district's period pass can
    // promote the same small footprints to 'interwar' before extrusion.
    if (!ring || (b.style!=='house' && b.style!=='interwar') || b.levels!==1 || b.minH || b.skip || b.assembly || b.overlapCut ||
        b.holes?.length || b.passages?.length || b.sourceColour || b.sourceRoofColour ||
        p?.heightSource!=='OSM building:levels estimate' || p.eavesM!==3.2 || Math.abs(b.h-p.totalM)>.0001 ||
        ring.length!==b.ring.length || !ring.every(([x,z],i)=>Math.abs(x-b.ring[i][0])<.0001 && Math.abs(z-b.ring[i][1])<.0001)) return false;
    if (b.sourceId==='w1453379411') return !!b.reviewedNoShopfront && p.shape==='hipped' &&
        p.shapeSource==='street-level review estimate' && Math.abs(p.totalM-4.559346)<.000001;
    return !b.reviewedNoShopfront && p.shape==='flat' && p.totalM===3.2 && b.flags===16;
}

const iron=rgb('#413a39'), zinc=rgb('#918983'), porcelain=rgb('#ece9dc');
function house({box,panel,panes,detail},{L,k,h,y0},col) {
    panel(0,L,y0,h,col,0,TILE.plain);
    if (k!==7) return;
    // A single opening behind the trellis. Its lower part is screened by the
    // fence, which sits close to the wall to preserve the walkable verge.
    const x=L*.467;
    box(L/2,h-.132,L,.132,.50,iron,.22);
    box(L/2,h-.09,L,.09,.09,zinc,.465);
    box(x,2.64,2.27,.094,.18,shadeRgb(col,1.15));
    panes(x-1,x+1,.87,2.64,2,2,rgb('#574e4e'),.02);
    box(x,.81,2.17,.072,.19,zinc);
    for (let i=-4;i<=4;i++) box(x+.208*i,.92,.021,1.69,.024,iron,.148,detail);
    box(x,2.37,2,.026,.029,iron,.158,detail);
    box(L-.4,y0,.105,h-.14-y0,.11,zinc,.093);
    box(L-.4,h-.24,.108,.1,.434,zinc,.246);

    const pink=rgb('#c18572'), gate=1.26, span=(L-gate)/2;
    // The thin, offset screens sit beyond the normal 18 cm wall base.
    // Carry their footings down to grade, including the short end returns.
    box(L/2,0,L,y0+.009,.38,rgb('#877962'),.181);
    for (const u of [.047,L-.047]) box(u,y0,.094,1.77-y0,.34,u<1 ? iron : pink,.16);
    box(gate/2,y0,gate,1.77-y0,.097,iron,.315);
    for (let i=1;i<=8;i++) box(i*gate/9,y0,.028,1.77-y0,.033,rgb('#5c504c'),.373,detail);
    box(gate+span,y0,2*span,1.83-y0,.115,pink,.297);
    for (let i=0;i<2;i++) {
        const u=gate+i*span;
        panel(u+.189,u+span-.172,.35,1.661,rgb('#c7b49d'),.367,TILE.plain);
        box(u+span/2,1.645,span-.306,.027,.047,rgb('#895e53'),.377,detail);
    }
    for (const u of [gate+.077,gate+span,L-.077]) box(u,y0,.154,1.846-y0,.196,pink,.302);
    box(gate+span,1.84,span*2,.055,.245,porcelain,.302);
    for (const u of [.07,gate,gate+span,L-.077]) box(u,1.745,.034,.513,.052,iron,.388,detail);
    box(L/2,2.24,L,.033,.041,iron,.42,detail);
}

function corner(b,{box,panel,mb,detail},{ax,az,bx,bz,nx,nz,L,k,h,y0},col,shops,tile) {
    if (k!==3) {
        const buff=rgb('#e1dcc3');
        panel(0,L,y0,h,k===2 ? buff : col,0,TILE.plain);
        if (k!==2) return;
        // This edge runs from the rear towards the street. The pale screen
        // sits behind the buff lower barrier on the side-street view.
        for (let i=0;i<=4;i++) box(.048+(L-.096)*i/4,1.53,.085,h-1.53,.077,porcelain);
        for (const y of [1.64,2.47,3.015]) box(L/2,y,L,.067,.09,porcelain);
        box(L/2,0,L,1.57,.14,rgb('#b6a48b'));
        box(L/2,1.57,L,.049,.2,shadeRgb(buff,.9));
        return;
    }
    // OSM n2534635566. Edge 3 starts at the teal corner, so offset the
    // shutter phase as well as the bay to put one room in the glazed strip.
    const left=1.29, span=3.84, right=left+span, phase=4-left+(4-span)/2, top=2.704;
    panel(0,left,y0,h,col,0,TILE.plain);
    panel(right,L,y0,h,col,0,TILE.plain);
    panel(left,right,top,h,col,0,TILE.plain);
    shops.wall(b,k,nx,nz,y0,top-y0,phase,tile,left,right,GROCERY+1);
    mb.wall(ax+(bx-ax)*left/L,az+(bz-az)*left/L,ax+(bx-ax)*right/L,az+(bz-az)*right/L,
        y0,top,nx,nz,col,(phase+left)/16,(phase+right)/16,0,1,tile);
    for (const u of [.061,left-.035,right+.035,L-.061]) box(u,y0,.071,top-y0,.092,rgb('#324443'));
    box(L/2,top,L,.101,.173,iron);
    box(L/2,h-.09,L,.09,.105,rgb('#5e6863'));
    const centre=left+span/2;
    box(centre,top,span+.32,.063,.795,rgb('#948b79'),.405);
    box(centre,top-.072,span+.32,.146,.069,iron,.825);
    for (let i=0;i<25;i++) box(centre+(i-12)*.165,top-.069,.068,.137,.028,zinc,.862,detail);
    // Brown sheet enclosure, stopping short of the entrance.
    const end=left+span*.55;
    box(end/2,0,end,y0+.009,.29,rgb('#836f64'),.142);
    for (const u of [.034,end-.034]) box(u,y0,.068,1.45-y0,.235,iron,.105);
    box(end/2,y0,end,1.45-y0,.114,rgb('#53433c'),.231);
    for (let i=0;i<30;i++) box((i+.5)*end/30,y0,.034,1.45-y0,.036,iron,.296,detail);
    box(end/2,1.45,end,.049,.155,iron,.234);
}

export function emitPlevneiInfill(b,tools,edge,col,shops,tile) {
    if (b.sourceId==='w1453379411') house(tools,edge,col);
    else corner(b,tools,edge,col,shops,tile);
}

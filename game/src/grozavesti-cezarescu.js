// Historic street sections in research/grozavesti-cezarescu.md.
// Edge indices depend on the complete ordered OSM footprint in the district pack.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const sites={
    w312139188:[4.1,4.1,1,'flat',[[-30.9253,-167.9538],[-22.3575,-149.417],[-9.2355,-156.096],[-12.8438,-170.8988]]],
    w678756212:[4.42,3.22,1,'hipped',[[-85.8453,-48.9092],[-83.9537,-31.7949],[-75.7674,-32.695],[-77.659,-49.8205]]],
    w678756226:[5.68,4.88,1,'hipped',[[-60.261,-50.0094],[-50.9222,-52.4988],[-47.5762,-39.9964],[-53.2748,-38.4739],[-54.6419,-43.586],[-58.282,-42.608]]],
    w678756228:[6.34,5.8,2,'gabled',[[-95.2477,-51.2096],[-93.6581,-39.3741],[-95.9471,-39.074],[-94.5245,-28.5165],[-89.0166,-29.2499],[-92.0288,-51.643]]]
};
export function cezarescuFront(b) {
    const site=sites[b.sourceId], p=b.roofProfile;
    if (!site || !b.reviewedHeight || b.style!=='plain' || b.sourceColour || b.sourceRoofColour ||
        b.skip || b.overlapCut || b.passages?.length || b.holes?.length || b.minH || b.assembly) return false;
    const [h,eaves,levels,shape,ring]=site;
    return b.h===h && b.levels===levels && p?.totalM===h && p.shape===shape && p.eavesM===eaves &&
        (b.sourceId==='w678756212' ? !b.reviewedNoShopfront : !!b.reviewedNoShopfront) &&
        b.ring.length===ring.length && ring.every(([x,z],i)=>Math.abs(b.ring[i][0]-x)<.0001 && Math.abs(b.ring[i][1]-z)<.0001);
}

const masonry=rgb('#958a7d'), iron=rgb('#484544'), cream=rgb('#e2dfd5'), brick=rgb('#9e654f');
function court({box,panel,detail},{L,h,k,y0},col) {
    box(L/2,h-.12,L+.10,.12,.22,rgb('#70433d'),0);
    if (k!==0) return;
    // Render patches, end section, plinth and the four paired clerestories.
    panel(0,L,y0,.84,rgb('#898683'),.018,TILE.plain);
    panel(.865*L,L,.84,h-.12,rgb('#a88059'),.022,TILE.plain);
    panel(.398*L,.549*L,3.17,h-.12,rgb('#9c9a95'),.028,TILE.plain);
    panel(.548*L,.584*L,3.45,h-.12,rgb('#aaa8a2'),.026,TILE.plain);
    for (let i=0;i<4;i++) {
        const u=(.045+.164*i)*L, w=.146*L;
        panel(u,u+w,2.01,3.06,iron,.034);
        // The final pair has a separate narrow light at the left.
        for (const x of [u,u+w/2]) {
            const fill=i===3 ? cream : i===2 ? rgb('#857b6b') : rgb('#b1aa90');
            panel(x+.058,x+w/2-.058,2.09,2.973,fill,.056);
            for (let j=1;j<6;j++) panel(x+.058,x+w/2-.058,2.09+.148*j,2.104+.148*j,shadeRgb(fill,.79),.075);
        }
        if (i===3) box(u+w*.3,2.05,.056,.95,.06,iron,.08);
        box(u+w/2,1.98,w+.087,.087,.173,iron);
        box(u+w+.121,1.98,.23,h-2.13,.10,shadeRgb(col,.88));
    }
    for (const x of [1.85,2.6]) {
        panel(x-.28,x+.28,.31,.77,iron,.05);
        for (let j=0;j<5;j++) box(x,.32+.085*j,.55,.062,.07,cream,.091,detail);
    }
}

function coffeeAndGarage(b,{mb,box,panel,detail},{ax,az,bx,bz,L,k,nx,nz,h,y0},col,shops,tile) {
    if (k!==1) {
        panel(0,L,y0,h,col,0,TILE.plain);
        return;
    }
    // OSM node 13236285714 is just west of this frontage. Keep one
    // 3D café room here, leaving a continuous opaque wall behind the doors.
    const span=3.75, top=2.78, phase=(4-span)/2;
    shops.wall(b,k,nx,nz,y0,top-y0,phase,tile,0,span,1);
    mb.wall(ax,az,ax+(bx-ax)*span/L,az+(bz-az)*span/L,y0,top,nx,nz,col,phase/16,(phase+span)/16,0,1,tile);
    panel(0,span,top,h,col);
    panel(span,L,y0,h,col,0,TILE.plain);
    box(span/2,top,span,.425,.275,cream);
    const d=span+.14, end=L-.10, centre=(d+end)/2;
    panel(d,end,y0,2.64,iron,.028);
    for (let i=0;i<6;i++) {
        const u=d+i*(end-d)/6, v=d+(i+1)*(end-d)/6;
        panel(u+.014,v-.014,y0+.032,2.60,cream,.047);
        if (i===3) {
            for (const [y,t] of [[.81,1.45],[1.57,1.78],[1.91,2.37]])
                panel(u+.07,v-.07,y,t,iron,.076);
            for (let j=0;j<3;j++) box((u+v)/2,1.58+j*.068,v-u-.14,.019,.031,masonry,.09,detail);
        } else {
            for (const y of [.79,1.48,2.16]) box((u+v)/2,y,v-u-.027,.022,.024,masonry,.059,detail);
            for (const y of [.47,2.19]) box(u+.076,y,.106,.061,.066,iron,.065,detail);
        }
    }
    // Shallow canopy clear of the door opening and separate from the café fascia.
    box(centre,2.735,L-span,.091,1.22,rgb('#777879'),.57);
    box(centre,2.694,L-span+.043,.135,.067,rgb('#874739'),1.18);
    for (const x of [d,centre,end]) {
        box(x,2.635,.06,.10,1.14,iron,.56);
        box(x,2.33,.07,.32,.08,iron,.09);
        for (const side of [-.033,.033]) {
            const pt=(y,t)=>[ax+(bx-ax)*(x+side)/L+nx*t,y,az+(bz-az)*(x+side)/L+nz*t];
            detail.face4(pt(2.34,.08),pt(2.39,.08),pt(2.68,.83),pt(2.63,.83),iron,
                [(bx-ax)*Math.sign(side)/L,0,(bz-az)*Math.sign(side)/L]);
        }
    }
    for (let j=0;j<16;j++) box(d+j*(end-d)/15,2.82,.021,.027,1.16,masonry,.57,detail);
}

// Raised street window and the stepped brick return behind the low lean-to.
function twelve({box,panel,detail},{k,L,h,y0},col) {
    if (k!==2 && k!==3 && k!==4) return;
    box(L/2,h-.22,L+.02,.21,.12,masonry);
    panel(0,L,y0,.79,masonry,.022);
    if (k===2) {
        panel(.52,1.72,1.46,3.61,rgb('#71675b'),.053);
        panel(.61,1.63,1.53,3.53,cream,.071);
        panel(.68,1.56,1.62,3.45,rgb('#666362'),.082,TILE.glass);
        box(1.12,2.89,.93,.081,.062,cream,.106);
        box(1.12,1.415,1.37,.095,.236,masonry);
        box(1.12,3.61,1.32,.10,.124,masonry);
        panel(.77,1.48,.36,.68,iron,.061);
        for (let j=1;j<6;j++) box(.77+j*.118,.36,.027,.32,.04,masonry,.082,detail);
        box(L-.24,y0,.091,h-y0-.23,.12,rgb('#726b64'),.138);
    } else if (k===3) {
        // Brick shoulders rise above either end of the party wall.
        box(L/2,h-.21,L,.47,.22,col,-.06);
        for (const x of [.36,L-.38]) {
            box(x,h+.26,.63,.35,.32,shadeRgb(col,.81),-.08);
            box(x,h+.60,.70,.08,.376,brick,-.08);
            for (let j=0;j<3;j++) {
                const left=x-.26+(j%2)*.075;
                for (let i=0;i<2;i++) panel(left+i*.24,left+i*.24+.21,h+.275+j*.102,h+.36+j*.102,
                    i===j ? brick : masonry,.097);
            }
        }
        panel(.66,L-.68,3.96,4.45,shadeRgb(col,.87),.04);
        for (let j=0;j<3;j++) {
            const left=2.33+j*.11;
            for (let i=0;i<5-j;i++) panel(left+.23*i,left+.23*i+.20,3.79+j*.102,3.877+j*.102,brick,.072);
        }
        // The upper part of a shallow lean-to is visible above a separate
        // boundary gate. Close the ends back to the wall within the notch.
        box(3.37,y0,3.72,3.68-y0,.59,shadeRgb(col,1.13),.278);
        box(3.37,3.68,3.72,.118,.64,masonry,.318);
        box(3.37,3.62,3.75,.104,.071,iron,.64);
        box(2.34,2.43,1.44,.078,.61,iron,.849);
        panel(1.74,2.81,2.03,2.41,iron,.598);
        box(2.27,2.03,.062,.38,.076,masonry,.635);
    } else {
        const width=L-.60;
        box(L-width/2,2.6,width,.13,1.13,brick,.52);
        box(L-width/2,2.54,width,.11,.08,iron,1.085);
        for (const u of [.72,L-.16]) box(u,2.37,.066,.235,.85,iron,.39,detail);
    }
}

function twentyTwo({box,panel,detail},{L,k,h,y0}) {
    if (k!==2 && k!==3 && k!==4) return;
    const left=k===2 ? L-4.10 : 0, right=k===4 ? 3.73 : L;
    // The side panel is seen just over the green canopy of number 24.
    if (k===2) panel(L-2.54,L-1.64,3.88,5.23,rgb('#666260'),.036);
    box((left+right)/2,h-.171,right-left,.171,.36,iron,.119);
    for (let j=0;j<7;j++) box((left+right)/2,3.16+.35*j,right-left,.019,.038,rgb('#201f22'),.058,detail);
    if (k!==3) return;
    // The very dark sample is from the broad shaded field. Folded edges
    // catch side light even when the face is almost black.
    for (let j=0;j<24;j++) box((j+.5)*L/24,3.02,.092,2.605,.061,rgb('#1e2027'),.024,detail);
    const post=rgb('#514344');
    box(L/2,y0,L,.69,.15,post);
    box(L/2,y0+.66,L,.093,.22,masonry);
    box(L/2,2.90,L+.045,.095,.46,iron);
    for (let i=0;i<13;i++) {
        const y=y0+.75+i*(2.87-.75-y0)/13, top=y+(2.87-.75-y0)/13-.005;
        panel(.025,L-.025,y,top,shadeRgb(rgb('#856351'),.92+((i*7)%5)*.04),.117);
        panel(.025,L-.025,top-.018,top,rgb('#69503e'),.133);
    }
    for (const u of [.10,1.05,3.39,L-.11]) {
        box(u,y0,.136,2.12,.225,post);
        box(u,y0+2.11,.20,.062,.256,iron);
        box(u,1.03,.066,.067,.044,masonry,.224,detail);
    }
    box(L-.07,y0,.08,2.73,.086,rgb('#863330'),.27);
}

export function emitCezarescu(b,tools,edge,col,shops,tile) {
    const {L,y0,h}=edge;
    if (b.sourceId==='w678756212') coffeeAndGarage(b,tools,edge,col,shops,tile);
    else {
        tools.panel(0,L,y0,h,col,0,TILE.plain);
        if (b.sourceId==='w312139188') court(tools,edge,col);
        else if (b.sourceId==='w678756226') twelve(tools,edge,col);
        else if (b.sourceId==='w678756228') twentyTwo(tools,edge);
    }
}

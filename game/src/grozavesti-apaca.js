// APACA podium, Cotroceni Business Center and the two small industrial tanks.
// Image bearings, date and limitations in research/grozavesti-apaca.md.
import { rgb, shadeRgb } from './geobuild.js';
import { wallTools } from './grozavesti-entrances.js';
import { SMALL_SHOPS, emitSmallShop } from './grozavesti-small-shops.js';
import { cezarescuFront, emitCezarescu } from './grozavesti-cezarescu.js';
import { bogdanFront, emitBogdan } from './grozavesti-bogdan.js';
import { plevneiInfillFront, emitPlevneiInfill } from './grozavesti-plevnei-infill.js';
import { comanaReturn, emitComanaReturn } from './grozavesti-comana.js';
import { TILE } from './world-shared.js';

// Decimetre checks on every corner. Edge indices are valid only in the
// original order, particularly on the 52 cm jog on the shop corner.
const sites = {
    ...SMALL_SHOPS,
    w905217288: ['gable','1064,3494 1158,3512 1206,3251 1112,3233'],
    w905217290: ['hall','1030,3624 1101,3642 1134,3513 1063,3495'],
    w779735499: ['shop','-4441,7705 -4274,7703 -4272,7840 -4440,7842'],
    w779735500: ['shop','-4265,7703 -4093,7701 -4092,7775 -4129,7775 -4128,7838 -4263,7840'],
    w779735501: ['shop','-4093,7701 -4064,7713 -4060,7717 -4041,7732 -4022,7753 -4011,7775 -4006,7803 -4006,7839 -4097,7839 -4128,7838 -4129,7775 -4092,7775'],
    w779735502: ['shop','-4097,7839 -4006,7839 -4005,8194 -4096,8195'],
    w246409113: ['office','-4440,7842 -4272,7840 -4263,7840 -4128,7838 -4125,8149 -4298,8151 -4332,8152 -4437,8153 -4439,7925'],
    w188107474: ['tank','1020,3843 1034,3845 1048,3841 1060,3833 1068,3822 1072,3810 1072,3796 1067,3783 1058,3772 1045,3765 1032,3763 1018,3765 1005,3772 993,3789 991,3803 993,3817 1000,3829 1010,3839'],
    w905217306: ['tank','1041,3745 1055,3746 1069,3743 1081,3735 1089,3724 1093,3712 1093,3698 1088,3684 1079,3674 1066,3667 1053,3664 1039,3667 1026,3674 1014,3690 1011,3704 1014,3718 1020,3731 1031,3740']
};
export function grozavestiFront(b) {
    if (cezarescuFront(b)) return 'cezarescu';
    if (bogdanFront(b)) return 'bogdan';
    if (plevneiInfillFront(b)) return 'plevneiInfill';
    if (comanaReturn(b)) return 'comanaReturn';
    const site=sites[b.sourceId], p=b.roofProfile;
    if (!site || b.sourceColour || b.skip || b.overlapCut || b.passages?.length || b.holes?.length ||
        b.minH || b.assembly || !p || !Number.isFinite(p.totalM) ||
        // Packed buildingDimensions store millimetres while the roof keeps
        // its calculated double. Allow only that final rounding on the units.
        (site[0]==='unit' ? Math.abs(p.totalM-b.h)>.0005 : p.totalM!==b.h) ||
        b.ring.map(([x,z])=>Math.round(x*10)+','+Math.round(z*10)).join(' ')!==site[1]) return false;
    const kind=site[0];
    if (kind==='unit') return b.levels===site[3] && Math.abs(b.h-site[2])<.0001 && p.shape===site[4] &&
        p.heightSource==='OSM building:levels estimate' && Math.abs(p.eavesM-site[5])<.0001 && kind;
    if (kind==='gable' || kind==='hall') {
        if (b.h!==3.2 || b.levels!==1 || b.style!=='plain' || p.heightSource!=='OSM building:levels estimate') return false;
        if (kind==='gable') return p.shape==='gabled' && p.riseM===.78 && Math.abs(p.axis[1])>.98 && kind;
    }
    if (p.shape!=='flat' || p.eavesM!==b.h) return false;
    if (kind==='shop' && (!b.reviewedHeight || b.reviewedNoShopfront || b.h!==4.65 || b.levels!==1 || b.style!=='shop')) return false;
    if (kind==='office' && (b.levels!==7 || b.h!==20.3 || p.heightSource!=='OSM building:levels estimate')) return false;
    if (kind==='tank' && (b.h!==10 || p.heightSource!=='OSM height' || b.style!=='plain')) return false;
    return kind;
}

const frame=rgb('#474645'), pale=rgb('#dbd6cb'), pier=rgb('#a6a9ad');
// The general tenant index excludes financial services. Use the 3D
// reception layout for the two mapped bank points, leaving the bakery,
// boutique and any future retail points in the normal proximity search.
export function apacaTenants(b,data,display) {
    if (b.sourceId!=='w779735502') return display;
    const tenants=Array.isArray(display) ? [...display] : [];
    for (const p of data.pois || []) if (p[6]===b.i && data.poiKinds[p[0]]==='bank') {
        const x=p[1]/data.q, z=p[2]/data.q;
        if (!tenants.some(t=>t.x===x && t.z===z)) tenants.push({x,z,id:16});
    }
    return tenants.length ? tenants : display;
}

function retail(b,{mb,panel,box},edge,col,shops,displayId,tile) {
    const {L,k,y0,h,nx,nz,ax,az,bx,bz,perim}=edge;
    const corner=b.sourceId==='w779735501', bank=b.sourceId==='w779735502';
    const front=corner ? k<=6 : bank ? k===1 : k===0;
    if (!front) {
        panel(0,L,y0,h,col);
        return;
    }
    const top=h-1.22;
    if (L>=1.25) {
        // A complete room fits between every pair of piers along the arc.
        // Align the UV shutter phase with the 3D fit even on the short bays.
        const phase=4*Math.round(perim/4)+(L<4 ? (4-L)/2 : 0);
        const first=shops.bays.length;
        shops.wall(b,k,nx,nz,y0,top-y0,phase,tile,0,L,displayId);
        // Layout 15 is a furniture variant, outside the base trade range.
        // Keep a neutral trade for the fallback and pin the actual lobby.
        if (bank) for (let j=first;j<shops.bays.length;j++) {
            const bay=shops.bays[j];
            if (bay.slot===15) {
                bay.slot=9;
                bay.mappedLayout=displayId.some(t=>t.id===16 && Math.abs(t.z-bay.z)<2.1) ? 15 : 14;
            }
        }
        mb.wall(ax,az,bx,bz,y0,top,nx,nz,corner ? pier : col,phase/16,(phase+L)/16,0,1,tile);
    } else panel(0,L,y0,top,pier);
    const fascia=corner && k===6 ? pale : col;
    panel(0,L,top,h,fascia);
    box(L/2,top,L,.088,.15,frame);
    box(L/2,h-.074,L,.074,.11,frame);
    if (b.sourceId==='w779735500') {
        const cut=L*.41;
        panel(0,cut,top+.09,h-.08,rgb('#a62123'),.045);
        panel(cut,L,top+.09,h-.08,rgb('#ba245d'),.045);
    }
}
function office({panel,box},{L,h},start,col) {
    // Keep the narrow open joint between the two retail volumes. No office
    // glazing descends through either of the clipped, shared party walls.
    const base=4.65, floor=(h-base)/6;
    if (start<base) panel(0,L,start,base,col);
    const n=Math.max(1,Math.round(L/1.54));
    for (let row=0;row<6;row++) {
        const y=base+floor*row, top=y+floor, sill=y+.68, head=top-.22;
        panel(0,L,y,sill,col);
        panel(0,L,sill,head,rgb('#b7cbd5'),0,TILE.glass);
        panel(0,L,head,top,pale);
        box(L/2,sill-.055,L,.055,.08,frame);
        box(L/2,head-.56,L,.05,.07,frame);
        // Thin dark steel mullions, flush at the edge of the floor plate.
        for (let j=0;j<=n;j++) {
            const x=.031+(L-.062)*j/n;
            panel(x-.031,x+.031,sill,head,frame,.05);
        }
    }
}

function serviceHall(b,{panel,box,mb},{ax,az,bx,bz,nx,nz,L,y0,h},col,gable) {
    // Only the western elevations are visible above the fence. Separate dark
    // window groups sit below the long gable. The shorter hall has a slit.
    panel(0,L,y0,h,col);
    if (!gable) {
        panel(L*.14,L*.49,1.86,2.25,frame,.026);
        box(L/2,h-.12,L,.12,.12,frame);
        return;
    }
    for (const t of [.13,.41,.62,.86]) {
        const x=t*L;
        panel(x-1.04,x+1.04,1.02,2.16,frame,.018);
        for (const j of [-1,0,1]) panel(x+j*.65-.293,x+j*.65+.293,1.08,2.10,pier,.039,TILE.glass);
    }
    // OSM gable infill is built by the roof mesh. The narrow verge follows
    // its two slopes, with no new geometry across the adjoining east wall.
    const at=(t,y)=>[ax+(bx-ax)*t+nx*.045,y,az+(bz-az)*t+nz*.045];
    for (const t of [0,1])
        mb.face4(at(t,h-.105),at(.5,b.h-.105),at(.5,b.h),at(t,h),rgb('#804137'),[nx,0,nz]);
}

function shell(b,{panel,detail},{ax,az,k,L,y0,h},col) {
    const seam=shadeRgb(col,.54), lip=shadeRgb(col,.72);
    panel(0,L,y0,h,col);
    for (let i=1;i<6;i++) panel(0,L,i*h/6-.025,i*h/6+.025,seam,.026);
    panel(0,L,h-.16,h,lip,.033);
    if (k%2) return;
    panel(0,.038,y0,h-.16,seam,.014);
    // Nine narrow ribs across the existing flat cap, kept strictly inside
    // the OSM circle. These are visual details, not a second roof or collider.
    const dx=b.c[0]-ax, dz=b.c[1]-az, radius=Math.hypot(dx,dz);
    detail.box(ax+dx*.5,h+.008,az+dz*.5,.068,.032,radius-.38,Math.atan2(dx,dz),rgb('#574338'));
}

export function emitGrozavestiFront(b,kind,mb,detail,edge,faces,col,shops,displayId,tile,letter) {
    const {k,h,y0}=edge;
    if (h!==b.roofProfile.eavesM || (faces && (faces.length!==1 || faces[0].t0!==0 ||
        faces[0].t1<1-1e-8 || faces[0].y1!==h))) return false;
    const start=faces ? faces[0].y0 : y0;
    if (kind==='office' ? k>3 || (start!==y0 && start!==4.65) : start!==y0) return false;
    const tools=wallTools(mb,detail,edge);
    if (kind==='cezarescu') emitCezarescu(b,tools,edge,col,shops,tile);
    else if (kind==='bogdan') emitBogdan(b,tools,edge,col,letter);
    else if (kind==='plevneiInfill') emitPlevneiInfill(b,tools,edge,col,shops,tile);
    else if (kind==='comanaReturn' && k===5) emitComanaReturn(tools,edge);
    else if (kind==='shop') retail(b,tools,edge,col,shops,displayId,tile);
    else if (kind==='unit') emitSmallShop(b,tools,edge,col,shops,displayId,tile,letter);
    else if (kind==='office') office(tools,edge,start,col);
    else if (kind==='tank') shell(b,tools,edge,col);
    else if ((kind==='gable' || kind==='hall') && k===3) serviceHall(b,tools,edge,col,kind==='gable');
    else return false;
    return true;
}

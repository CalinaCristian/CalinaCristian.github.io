// Property INDEX, Smârdan 33 (research/smardan-33.md). The plaster, joinery
// and shutters share one batch above the existing 3D shops and terraces.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const north = 'w1560544905', south = 'w1560544908';
export function smardan33(ctx, signs) {
    const batch = new GeoBatch();
    for (const b of ctx.data.buildings) {
        if ((b.id !== north && b.id !== south) || b.estimatedHeight !== 7.4) continue;
        const [[x,z0],[x1,z1]] = b.poly;
        const width = Math.abs(z1-z0), mid = (z1+z0)/2;
        if (Math.abs(x-x1) > .01 || width < 4.5 || width > 5) continue;
        const {datum, profile} = sourceRecord(b,0,ctx.ground);
        const base = datum+4.3, top = datum+profile.eavesM;
        const wall = spotWallColour(b);
        if (!wall) continue;
        const arch = b.id === north;
        const trim = arch ? '#946141' : '#e9d4b2', wood = arch ? '#674531' : '#e3dfca';
        const box = (s,y,out,w,h,d,col) => batch.boxC(x-out,y,mid+s,d,h,w,col,'paint');
        box(0,(base+top)/2,.03,width-.012,top-base-.08,.055,wall);
        const fascia = arch ? '#45332c' : '#e5d7b8';
        box(0,base-.40,.096,width-.014,.82,.18,fascia);
        box(0,base-.79,.155,width-.026,.08,.17,arch ? '#735141' : '#aa8862');
        box(0,base+.012,.132,width-.022,.075,.205,trim);
        box(0,top-.045,.126,width-.012,.09,.252,wall);
        box(0,top-.16,.144,width-.014,.10,.18,'#e4c39b');
        for (let i=0;i<16;i++) box((i-7.5)*width/16,top-.26,.115,.13,.105,.105,trim);
        const sill = base+.18, head = top-(arch ? 1.05 : .79), h = head-sill;
        for (const s of [-1.42,0,1.42]) {
            const r = arch ? .385 : .33;
            box(s,sill+h/2,.074,2*r,h,.026,'#344048');
            box(s,sill-.052,.132,2*r+.22,.11,.19,trim);
            for (const side of [-1,1]) box(s+side*r,sill+h/2,.103,.078,h,.088,wood);
            box(s,sill+h/2,.108,.035,h,.04,wood);
            box(s,head-.035,.105,2*r,.072,.046,wood);
            if (arch) {
                const point = (a,out) => [x-out,head+r*Math.sin(a),mid+s+r*Math.cos(a)];
                for (let i=0;i<12;i++) {
                    const a = Math.PI*i/12, b = Math.PI*(i+1)/12;
                    // Pair adjacent sectors of the fan in each quad.
                    if (i%2 === 0) batch.quad([x-.078,head,mid+s], point(a,.078), point(b,.078),
                        point(Math.PI*(i+2)/12,.078), '#465155','paint');
                    batch.rod(point(a,.105),point(b,.105),.055,wood,'paint',6);
                }
            } else {
                box(s,head+.082,.115,2*r+.31,.15,.15,trim);
                box(s,head-.39,.112,2*r,.039,.045,wood);
                for (const side of [-1,1]) {
                    const at = s+side*(r+.208);
                    box(at,sill+h/2,.099,.286,h,.072,'#687d7e');
                    for(let i=1;i<14;i++) box(at,sill+i*h/14,.147,.245,.043,.032,'#94a4a1');
                }
            }
        }
        if (!arch) {
            batch.cyl(x-.16,base-.12,mid+width/2-.065,.054,top-base+.04,'#58483c','paint',8);
            const sign = signs.find(s => s.source === 'n4957277421');
            if (sign) Object.assign(sign,{ x:x-.211, y:base-.36, z:mid, yaw:-Math.PI/2, w:3.5, h:.54,
                bg:'#e5d7b8', fg:'#4b3132', border:false });
        }
    }
    if (!batch.tris) return;
    const trim = batch.build('smardan-33', {castShadow:false});
    trim.userData.noFloor = true;
    ctx.add(trim);
}

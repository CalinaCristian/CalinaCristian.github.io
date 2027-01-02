// Street elevations documented in research/serban-voda.md and research/calarasi107.md.
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { emitStelea } from './stelea.js';
import { emitMosilor } from './mosilor-corner.js';
import { emitBalcesti } from './balcesti.js';
import { emitRobescuCorner } from './robescu-corner.js';
import { emitFetitelor } from './fetitelor.js';
import { emitConstantinescu } from './constantinescu.js';
import { emitMitrita, mitritaFronts } from './mitrita.js';

const fronts = {
    ...mitritaFronts,
    w1480407691: { h:10.2, rise:1.6, ring:[[784.1,-382.23],[778.75,-352.04],[783.74,-351.17],[785.26,-359.79],[789.07,-381.35]] },
    w1480407692: { h:6.6, rise:1.1, ring:[[789.07,-381.35],[785.26,-359.79],[788.89,-359.05],[789.26,-360.47],[794.92,-359.6],[798.41,-379.85]] },
    w1464553528: { h:11.9, rise:1.3, ring:[[731.56,-406.19],[731.47,-397.2],[740.38,-396.17],[743.25,-405.44]] },
    w1464553529: { h:4.7, rise:1.75, shape:'skillion', ring:[[744.46,-404.52],[742.23,-396.27],[748.55,-395.72],[749.75,-403.31]] },
    w245117723: { h:10.8, rise:2.1, shape:'mansard', ring:[[754.87,-404],[756.35,-410.88],[749.48,-412.37],
        [748.81,-409.27],[745.57,-409.97],[744.75,-406.19]] },
    w772667104: { h:26.4, ring:[[-450.89,802.53],[-479.97,805],[-479.64,808.91],[-490.59,809.84],
        [-489.74,819.69],[-471.59,818.14],[-471.79,815.82],[-449.92,813.96]] },
    w295281366: { h:10.7, ring:[[-486.52,791.87],[-470.97,791.95],[-470.57,803.84],
        [-487.16,804.22],[-487.8,795.71],[-485.69,795.77]] },
    w772667111: { h:6.5, rise:2, ring:[[-473.30,786.05],[-472.99,778.12],[-486.09,777.61],
        [-486.52,788.69],[-482.37,788.85],[-482.25,785.70]] },
};
const stone = rgb('#ede8dc'), glass = rgb('#344854'), sash = rgb('#49362f'), metal = rgb('#858788');

function fitted(b) {
    const ref = fronts[b.sourceId], p = b.roofProfile;
    if (!ref || b.sourceColour || !b.reviewedHeight || b.h !== ref.h || b.minH || b.flags & 1 ||
        b.holes?.length || b.assembly || b.passages?.length || b.overlapCut || b.passageSolids ||
        p?.shape !== (ref.shape || (ref.rise ? 'hipped' : 'flat')) || p.totalM !== ref.h || p.riseM !== (ref.rise || 0) ||
        p.raw?.['roof:shape'] || p.originalOSM?.['roof:shape'] || b.ring.length !== ref.ring.length ||
        b.ring.some(([x,z],i)=>Math.hypot(x-ref.ring[i][0],z-ref.ring[i][1])>.08)) return null;
    return true;
}

export function emitUniriiStreetFront(b, walls, trim, colour, buildings, contacts) {
    const special=emitMosilor(b,side,colour) || emitBalcesti(b,side,colour,contacts) || emitStelea(b,side,colour,contacts) || emitConstantinescu(b,side,colour) || emitFetitelor(b,side,colour) ||
        emitRobescuCorner(b,side,colour,buildings);
    if (special)return special;
    if (!fitted(b)) return null;
    const p=b.roofProfile;
    // Order each face from left to right as seen outside. Offsets are outward from
    // the original perimeter. The basic glazing stays visible at driving LOD.
    function side([x,z],[u,v],top,base=0,tile=TILE.plain,finish=colour) {
        const L = Math.hypot(u-x,v-z), dx = (u-x)/L, dz = (v-z)/L;
        const nx = -dz, nz = dx, yaw = Math.atan2(nz,-nx);
        walls.wall(x,z,u,v,base,top,nx,nz,finish,0,L/3.2,0,(top-base)/3.2,tile);
        function panel(s,y,w,h,col,t=.04) {
            const a = s-w/2, b = s+w/2;
            walls.wall(x+dx*a+nx*t,z+dz*a+nz*t,x+dx*b+nx*t,z+dz*b+nz*t,y,y+h,nx,nz,col);
        }
        function box(s,y,w,h,d,col,off=0) {
            trim.box(x+dx*s+nx*(off+d/2),y,z+dz*s+nz*(off+d/2),d,h,w,yaw,col);
        }
        function pediment(s,y,w) {
            const point = (a,b)=>[x+dx*a+nx*.2,b,z+dz*a+nz*.2];
            trim.face3(point(s-w/2,y),point(s+w/2,y),point(s,y+.39),stone,[nx,0,nz]);
        }
        function triangle(points,col,direction) {
            const pts=points.map(([s,y,t])=>[x+dx*s+nx*t,y,z+dz*s+nz*t]);
            trim.face3(...pts,col,direction || [nx,0,nz]);
        }
        function surface(points,col,direction) {
            const pts=points.map(([s,y,t])=>[x+dx*s+nx*t,y,z+dz*s+nz*t]);
            trim.face4(...pts,col,direction || [nx,0,nz]);
        }
        return {L,panel,box,pediment,triangle,surface};
    }
    if (mitritaFronts[b.sourceId]) return emitMitrita(b,side,colour,buildings,fitted);
    if (b.sourceId==='w1480407691' || b.sourceId==='w1480407692') {
        const other=buildings?.find(o=>o.sourceId===(b.sourceId==='w1480407691' ? 'w1480407692' : 'w1480407691'));
        if (!other || other.skip || !fitted(other)) return null;
        for (const block of [b,other]) {
            // Only the previously surveyed shared boundary may have clipped walls.
            const seam=block.sourceId==='w1480407691' ? 3 : 0;
            if (block.sourceSurface?.walls.some((f,i)=>i!==seam && (f.length!==1 || f[0].t0!==0 || f[0].t1!==1))) return null;
        }
        return pairedArches(b,side,colour);
    }
    if (b.sourceId==='w1464553528' || b.sourceId==='w1464553529' || b.sourceId==='w245117723')
        return calarasi(b,side,colour);
    if (b.sourceId==='w772667104') return tower(b,side,colour);

    const ornate = b.sourceId==='w295281366';
    const ring = ornate ? b.ring.slice().reverse() : b.ring;
    const top = p.eavesM, old = ornate ? 5.65 : top;
    const base = shadeRgb(colour,.71), grey = rgb('#948c83');
    ring.forEach((a,i)=>{
        const {L,panel,box,pediment} = side(a,ring[(i+1)%ring.length],top);
        const front = i===(ornate ? 1 : 2);
        panel(L/2,0,L,ornate ? 1.23 : .92,base,.016);
        box(L/2,old-.3,L+.09,.3,.22,stone);
        box(L/2,old-.48,L,.095,.14,stone);
        if (ornate) {
            // The broad upper room spans the narrow glazed floor. Its street
            // face is blank, while the south return has paired openings.
            panel(L/2,old,L,1.45,glass);
            for (let s=1.35; s<L-.1; s+=1.35) panel(s,old,.06,1.45,sash,.08);
            box(L/2,7.1,L,top-7.1,front ? .67 : .15,grey);
            box(L/2,top-.13,L,.13,front ? .73 : .21,sash);
            if (i===2 || i===4) for (const s of [1.85,3.68,L-3.68,L-1.85]) {
                panel(s,8.05,1.5,1.94,glass,.18);
                panel(s,8.05,.07,1.94,sash,.22);
            }
            if (!i) {
                panel(L/2,.15,L-.23,old-.38,glass);
                panel(L/2,.15,.08,old-.38,metal,.08);
            }
        }
        if (ornate && i===5) {
            // The main stair occupies the stepped bay north of the four windows.
            panel(L/2,.08,L-.24,old-.18,glass);
            box(.78,.11,.075,old-.21,.13,metal);
            box(L/2,2.73,L-.22,.075,.13,metal);
            box(L/2,4.4,L-.22,.06,.13,metal);
            box(L-.28,.23,.095,2.3,.16,stone);
        } else if (front) {
            const w = ornate ? 1.27 : 1.38, y = ornate ? 2 : 1.29, h = ornate ? 2.36 : 2.39;
            box(L/2,y-.72,L,.11,.105,stone);
            for (let j=0;j<4;j++) {
                const s = L*(.14+.24*j);
                panel(s,y,w,h,sash);
                panel(s,y+.1,w-.19,h-.2,glass,.068);
                box(s,y+h*.72,w,.085,.11,sash);
                if (!ornate) box(s,y,.072,h,.1,sash);
                box(s,y-.1,w+.29,.12,.22,stone);
                box(s,y+h,w+.34,.14,.24,stone);
                if (ornate) pediment(s,y+h+.14,w+.42);
                for (const sign of [-1,1]) {
                    box(s+sign*(w/2+.07),y,.125,h,.135,stone);
                    if (ornate) box(s+sign*.53,y-.32,.145,.22,.16,stone);
                }
            }
        } else if (!ornate && (i===5 || i===3)) {
            // Sheltered side gallery above the cellar, away from the street.
            const count = Math.round(L/2.22), bay = L/count;
            for (let j=0;j<count;j++) {
                const s = bay*(j+.5);
                panel(s,1.36,bay-.13,2.05,sash);
                for (let t=0;t<9;t++) {
                    const w = (bay-.13)/9;
                    panel(s+(t-4)*w,3.41,w,.46-.024*(t-4)**2,sash);
                }
                box(s-bay/2+.07,1.25,.14,2.74,.14,sash);
            }
        } else if (ornate && i===2) {
            panel(1.44,2,1.28,2.36,sash);
            box(1.44,4.36,1.65,.17,.19,stone);
            panel(5.2,.1,4.65,4.5,glass);
        }
    });
    return roofMesh(ring,[],p,triangulate);
}

// Călărașilor 106 and 108 share one boundary and one street eaves line.
// Only the rear section behind the end of the common wall rises above it.
function pairedArches({sourceId,ring:r,roofProfile:p},side,colour) {
    const single=sourceId==='w1480407691', eaves=5.5;
    const surround=shadeRgb(colour,.56), plinth=shadeRgb(colour,.71), buff=shadeRgb(colour,1.12);
    function arch({panel,box,triangle},s,w,ornate) {
        const y=1.55,h=1.88, head=y+h, rise=w*.37;
        function relief(x,y,r) {
            const point=i=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),.256];
            for (let i=0;i<12;i++) triangle([[x,y,.319],point(i),point(i+1)],i%2 ? buff : plinth);
        }
        const shape=(width,t,col,extra,covered=0)=>{
            panel(s,y-extra,width,h+extra-covered,col,t);
            if (covered) panel(s,head-covered,width,covered,stone,t);
            const point=i=>[s+width*.5*Math.cos(i*Math.PI/14),head+(rise+extra)*Math.sin(i*Math.PI/14),t];
            for (let i=0;i<14;i++) triangle([[s,head,t],point(i),point(i+1)],covered ? stone : col);
        };
        if (ornate) {
            box(s,1.33,w+.38,3.41,.12,surround);
            panel(s,1.45,w+.21,3.19,buff,.14);
            for (const dir of [-1,1]) {
                relief(s+dir*w*.424,4.3,.176);
                relief(s+dir*w*.253,4.405,.117);
            }
            relief(s,4.468,.09);
        } else {
            relief(s,head+rise+.205,.187);
            for (const dir of [-1,1]) {
                relief(s+dir*(w/2+.06),head,.099);
                relief(s+dir*.27,head+rise+.16,.114);
            }
        }
        shape(w+.24,.17,surround,.12);
        shape(w,.19,sash,.055);
        const covered=w<1.5;
        shape(w-.18,.22,glass,0,covered ? .33 : 0);
        box(s,y-.14,w+.38,.12,.31,plinth);
        if (covered) {
            box(s,head-.38,w,.083,.08,stone,.18);
            box(s,y,.078,h-.38,.08,stone,.18);
        } else {
            box(s,head-.12,w,.082,.08,sash,.18);
            for (const f of [-.23,0,.23]) box(s+f*w,y,.071,h+rise*Math.sqrt(1-4*f*f)-.04,.073,sash,.175);
        }
    }
    function wall(a,b,street=false,west=false) {
        const face=side(a,b,eaves), {L,panel,box}=face;
        panel(L/2,0,L,.86,plinth);
        box(L/2,.86,L,.082,.09,surround);
        box(L/2,5.18,L,.12,.22,plinth);
        box(L/2,5.37,L,.13,.46,sash);
        if (street) {
            const n=single ? 20 : 11;
            for (let i=0;i<n;i++) box((i+.5)*L/n,single ? 5.24 : 4.92,.111,single ? .15 : .45,.31,buff);
            if (single) {
                arch(face,L/2,2.03,true);
                for (const s of [.13,L-.13]) box(s,.92,.26,4.31,.09,plinth);
            } else {
                for (let j=0;j<10;j++) panel(L/2,1.12+j*.385,L,.04,surround,.066);
                arch(face,L*.305,2.04,false);
                arch(face,L*.725,1.33,false);
            }
        }
        if (west) {
            arch(face,2.54,1.83,true);
            box(.78,2.41,.79,.66,.36,stone);
            panel(.78,2.51,.45,.44,metal,.398);
            panel(7.42,.35,2.18,3.43,sash);
            box(7.42,3.8,2.89,.18,.7,plinth);
        }
    }
    if (!single) {
        for (let i=1;i<r.length;i++) wall(r[i],r[(i+1)%r.length],i===5);
        return roofMesh(r,[],p,triangulate);
    }
    const [a,b,c,d,e]=r;
    const fraction=Math.hypot(e[0]-d[0],e[1]-d[1])/Math.hypot(a[0]-b[0],a[1]-b[1]);
    const q=[a[0]+fraction*(b[0]-a[0]),a[1]+fraction*(b[1]-a[1])];
    wall(e,a,true);
    wall(a,q,false,true);
    const back=[q,b,c,d];
    back.forEach((a,i)=>{
        const {L,panel,box}=side(a,back[(i+1)%4],p.eavesM,i===3 ? eaves : 0);
        box(L/2,p.eavesM-.14,L,.14,.25,sash);
        if (!i) for (const s of [2.1,4.4,6.7]) {
            panel(s,5.85,1.32,1.91,glass);
            box(s,5.85,.082,1.91,.13,sash);
            box(s,5.71,1.59,.15,.21,plinth);
        }
    });
    const upper=roofMesh(back,[],p,triangulate);
    const low=roofMesh([a,q,d,e],[],{...p,eavesM:eaves,totalM:6.6,riseM:1.1},triangulate);
    return {faces:[...upper.faces,...low.faces],walls:[],
        heightAt:(x,z,radius)=>upper.heightAt(x,z,radius) ?? low.heightAt(x,z,radius)};
}

// The ochre residence, the lower garage and the house behind it are
// separate OSM ways. Their street faces are all on the south edge.
function calarasi({sourceId,ring,roofProfile:p},side,colour) {
    const garage=sourceId==='w1464553529', back=sourceId==='w245117723';
    const top=p.eavesM, sill=shadeRgb(colour,.83), buff=shadeRgb(colour,1.18);
    // A cross slope falls east from the high party wall beside No. 107.
    const xs=ring.map(([x])=>x);
    const roof=roofMesh(ring,[],garage ?
        {...p,axis:[1,0],low:Math.min(...xs),high:Math.max(...xs)} : p,triangulate);
    ring.forEach((a,i)=>{
        const b=ring[(i+1)%ring.length];
        const {L,panel,box,pediment,triangle}=side(a,b,top);
        const front=i===(back ? 5 : 1);
        if (!garage) {
            box(L/2,top-.24,L+.02,.23,.23,buff);
            box(L/2,top-.38,L,.08,.15,sill);
        }
        if (!front) {
            if (!back && !garage && i===2) panel(L/2,.1,L,top-.5,rgb('#908886'));
            return;
        }
        if (garage) {
            // Dark tiled upper apron follows the actual fitted slope.
            const tile=rgb('#624642'), seam=rgb('#463333'), grey=rgb('#b6b9bc');
            const height=s=>roof.heightAt(...a)+(roof.heightAt(...b)-roof.heightAt(...a))*s/L;
            const edge=s=>[s,height(s),.045], lip=s=>[s,top-.13,.32];
            triangle([lip(0),lip(L),edge(L)],tile);
            triangle([lip(0),edge(L),edge(0)],tile);
            for (let u=.1;u<L-.06;u+=.21) {
                const p=[u,top-.13,.341], q=[u+.041,top-.13,.341];
                const r=[u,height(u),.07], s=[u+.041,height(u+.041),.07];
                triangle([p,q,r],seam);
                triangle([r,s,q],seam);
            }
            box(L/2,top-.22,L+.12,.11,.38,metal);
            box(1.88,0,3.21,2.55,.08,grey);
            for (let j=0;j<4;j++) panel(.3+j*1.05,.015,.04,2.5,metal,.11);
            for (let j=0;j<6;j++) panel(1.88,1.47+j*.17,3.14,.026,metal,.11);
            box(4.91,1.61,2.06,.94,.09,grey);
            for (let j=0;j<3;j++) {
                const s=4.27+j*.64;
                panel(s,1.69,.56,.79,glass,.12);
                for (const dir of [-1,1]) {
                    triangle([[s,1.69,.16],[s+dir*.04,1.69,.16],[s+dir*.28,2.48,.16]],grey);
                }
            }
            return;
        }
        function window(s,y,w,h,col) {
            box(s,y,w,h,.07,col);
            panel(s,y+.085,w-.16,h-.17,glass,.096);
            box(s,y,.065,h,.13,col);
            box(s,y+h*.72,w,.07,.12,col);
            box(s,y-.095,w+.24,.09,.2,buff);
        }
        function rail(s,y,w) {
            box(s,y,w,.12,.55,buff);
            box(s,y+.58,w,.09,.14,buff,.41);
            for (let j=0;j<9;j++) box(s+(j-4)*w/9,y+.115,.078,.47,.11,sill,.428);
        }
        if (back) {
            box(L/2,4.17,L,.17,.16,sill);
            for (let j=0;j<4;j++) {
                const s=L*(.13+.238*j);
                // Four dormers with rounded heads on the pale metal roof.
                box(s,top-.1,1.14,1.08,1.4,metal,-1.375);
                panel(s,top+.015,.69,.82,glass,.061);
                for (let k=0;k<10;k++) {
                    const point=i=>[s+.57*Math.cos(Math.PI*i/10),top+.98+.52*Math.sin(Math.PI*i/10),.065];
                    triangle([[s,top+.98,.065],point(k),point(k+1)],metal);
                }
                if (j===3) {
                    box(s,4.75,2.32,2.95,.45,buff);
                    panel(s,4.97,2.16,2.49,glass,.49);
                    for (let k=-1;k<=1;k++) box(s+k*.52,4.95,.074,2.52,.09,buff,.46);
                } else {
                    window(s,4.84,1.15,2.63,stone);
                    box(s,7.51,1.52,.17,.17,buff);
                }
                if (j===1) rail(s,4.35,1.94);
            }
            for (const s of [.36,5.04]) {
                box(s,5.1,.62,.59,.27,stone);
                panel(s,5.19,.44,.39,metal,.3);
            }
            return;
        }
        // No. 107. Raised lower windows, cellar grilles and the gate under
        // the right-hand balcony identify this front from both directions.
        const gate=L-1.44;
        for (const y of [1.47,2.19]) box((gate-1.15)/2,y,gate-1.15,.108,.18,buff);
        for (const y of [5.63,5.89,9.8]) box(L/2,y,L,.108,.18,buff);
        for (let j=0;j<9;j++) panel((L-2.88)/2,2.54+j*.35,L-2.88,.031,sill,.053);
        for (const s of [1.58,4.43,gate]) {
            window(s,6.53,1.32,2.23,sash);
            for (const sign of [-1,1]) {
                box(s+sign*.79,6.34,.13,2.74,.17,buff);
                box(s+sign*.79,8.85,.26,.18,.22,buff);
            }
            if (s===gate) {
                rail(s,5.91,2.63);
                for (let j=0;j<12;j++) {
                    const point=i=>[s+1.07*Math.cos(Math.PI*i/12),9+.66*Math.sin(Math.PI*i/12),.24];
                    triangle([[s,9,.24],point(j),point(j+1)],buff);
                }
                continue;
            }
            pediment(s,9.07,1.96);
            box(s,8.98,2.01,.11,.26,buff);
            window(s,2.42,1.36,2.23,stone);
            panel(s,.37,1.03,.94,glass,.071);
            for (let j=-2;j<=2;j++) panel(s+j*.19,.37,.042,.94,sash,.12);
            for (const sign of [-1,1]) for (let j=0;j<6;j++)
                box(s+sign*.91,2.4+j*.39,.34,.3,.138,buff);
        }
        panel(gate,.05,2.26,3.09,sash,.21);
        box(gate,.05,.081,3.1,.26,metal);
        for (let j=-6;j<=6;j++) panel(gate+j*.172,2.24,.045,.85,metal,.277);
        window(gate,4.05,1.26,.94,stone);
        for (let s=.22;s<L;s+=.39) box(s,top-.54,.115,.18,.19,buff);
    });
    return roof;
}

// No. 39. Continue the north edge of the tower back to the south
// re-entrant corner. Both roofs meet on one internal edge.
function tower({ring:r,roofProfile:p,h},side,colour) {
    const deck = 15.1, a = r[2], b = r[3], c = r[6];
    const dx = b[0]-a[0], dz = b[1]-a[1];
    const t = ((c[0]-a[0])*dx+(c[1]-a[1])*dz)/(dx*dx+dz*dz);
    const q = [a[0]+dx*t,a[1]+dz*t];
    const front = [a,b,r[4],r[5],c,q], rear = [r[0],r[1],a,q,c,r[7]];
    const upper = roofMesh(front,[],p,triangulate);
    const lower = roofMesh(rear,[],{...p,totalM:deck,eavesM:deck},triangulate);
    const blue = rgb('#434c67'), white = rgb('#ececee'), silver = rgb('#c1c4c6');
    rear.forEach((a,i)=>{
        if (i===3) return;
        const {L,panel,box} = side(a,rear[(i+1)%rear.length],deck);
        box(L/2,deck-.15,L,.15,.115,metal);
        if (L<5) return;
        for (let k=0;k<5;k++) {
            panel(L/2,k*2.95+.63,L-1.1,1.86,glass);
            for (let s=2;s<L-.7;s+=1.63) panel(s,k*2.95+.63,.085,1.86,silver,.078);
        }
    });
    front.forEach((a,i)=>{
        const {L,box,panel} = side(a,front[(i+1)%front.length],h,i===4 ? deck : 0);
        box(L/2,h-.135,L,.135,.125,metal);
        if (i===0) {
            for (let k=0;k<9;k++) {
                const y = k<2 ? k*3.52+.21 : 7.18+(k-2)*2.87;
                const rise = k<2 ? 3 : 2.56;
                panel(L/2,y,L-.87,rise,glass);
                for (let s=2.44;s<L-.5;s+=2.01) panel(s,y,.085,rise,silver,.085);
                // Both terraces wrap around the corner at the same elevation.
                if (k===3 || k===4) {
                    box(L-2.19,y,6.42,1.03,1.02,blue);
                    box(L-2.17,y+.98,6.5,.055,1.08,metal);
                }
            }
        }
        if (i!==1) return;
        // Stone plinth and grille beneath the wide louvred floor.
        panel(L/2,0,L,3.44,rgb('#cdbdac'));
        panel(1.01,.07,1.96,3.26,glass,.08);
        panel(7.87,0,1,3.44,metal,.08);
        for (let j=0;j<20;j++) panel(7.87,.085+j*.17,1,.038,silver,.112);
        box(L/2,3.44,L,1.71,.62,silver);
        panel(L/2,5.15,L,1.63,metal);
        for (let j=0;j<14;j++) box(L/2,5.19+j*.113,L,.046,.16,silver);
        for (let j=0;j<=5;j++) box(.05+(L-.1)*j/5,5.15,.08,1.63,.21,white);
        box(L/2,6.78,L,.4,.46,colour);

        // Left blue and right white terraces frame the full-height stone blade.
        panel(1.21,7.18,2.39,18.91,glass);
        for (let j=3;j<=6;j++) box(1.21,7.18+j*2.87,2.43,.2,.24,colour);
        box(.12,7.18,.23,h-7.31,.24,colour);
        box(4.31,7.18,3.8,h-7.33,.44,colour);
        for (let i=0;i<3;i++) {
            const y = 7.18+i*2.87;
            panel(8.02,y,3.54,2.64,glass);
            box(8.02,y,3.58,.98,1.02,white);
            box(1.21,y,2.4,1.03,1.02,i ? blue : colour);
            if (i) box(1.21,y+.98,2.43,.055,1.08,metal);
        }
        panel(6.87,15.79,1.28,10.29,glass);
        box(8.55,15.79,2.06,h-15.94,.4,colour);
        for (let i=0;i<6;i++) {
            const y = 15.94+i*1.67;
            panel(6.87,y,1.17,.14,metal,.09);
            box(4.31,y,3.81,.031,.48,shadeRgb(colour,.71));
        }
    });
    return {faces:[...upper.faces,...lower.faces],walls:[],
        heightAt:(x,z,radius)=>upper.heightAt(x,z,radius) ?? lower.heightAt(x,z,radius)};
}

// OSM joint and photo checks in game/research/grozavesti-orhideea-towers.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { TILE } from './world-shared.js';
import { WALL_TONES } from './building-wall-tones.js';

const screenId='w1559344855', oldTop=52.4, screenTop=59.5;
const signatures={
    w1559344855:'h1:083021e1be46e5', w740780913:'h1:1b9e9c8fdea21e',
    w925541090:'h1:100239c20a8fb7', w661134294:'h1:0a175d7b92f591'
};

function fit(b,data,base,h,levels) {
    const p=b?.roofProfile;
    if (!p || b.skip || b.overlapCut || b.reviewedHeight || b.sourceColour || b.sourceRoofColour ||
        !WALL_TONES[b.sourceId] || b.holes?.length || b.passages?.length || b.minH!==base ||
        b.levels!==levels || b.h!==h || p.totalM!==h || p.shape!=='flat' || p.eavesM!==h ||
        !b.sourceSurface?.roof?.length || b.sourceSurface.walls?.length!==b.ring.length ||
        data.buildingUnions?.sources?.find(row=>row.i===b.i)?.signature!==signatures[b.sourceId]) return false;
    const ring=data.buildingFootprints?.[b.i];
    return b.ring.length===ring?.length && ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.001);
}

// Run after the engine verifies the pack and assigns the exposed faces.
// The only moved cut is the horizontal line shared by edges 7 and 12.
// Source surfaces can be reused on repeat visits, so never mutate their arrays.
export function fitOrhideea(buildings,data) {
    if (!data?.buildingIds) return false;
    const group=data.buildingAssemblies?.[data.buildingIds.indexOf('w1559344858')];
    if (group?.geometry?.signature!=='h1:1056e145740daa' || group.parts?.length!==3) return false;
    const [south,north,link]=group.parts.map(i=>buildings[i]);
    const cap=buildings[data.buildingIds.indexOf(screenId)];
    if (!fit(north,data,0,64,16) || !fit(south,data,0,50,12) || !fit(link,data,0,46,11) ||
        !fit(cap,data,46,oldTop,0) || cap.assembly || cap.sourceId!==screenId ||
        north.sourceId!=='w740780913' || south.sourceId!=='w661134294' || link.sourceId!=='w925541090' ||
        north.assembly?.length!==3 || north.assembly!==south.assembly || link.assembly!==north.assembly ||
        cap.roofProfile.heightSource!=='style estimate above source minimum' ||
        [cap.roofProfile.raw,cap.roofProfile.originalOSM,data.buildingSourceTags?.[screenId]].some(tags=>
            tags && Object.keys(tags).some(k=>k==='height'||k.startsWith('roof:')||k==='building:levels'))) return false;
    const joint=north.sourceSurface.walls[7], walls=cap.sourceSurface.walls;
    if (joint?.length!==1 || joint[0].y0!==oldTop || joint[0].y1!==64 ||
        Math.abs(joint[0].t1-1)>1e-6 || joint[0].t0!==0 || walls.length!==13 ||
        !walls.every((w,i)=>i===12 ? !w.length :
            w.length===1 && w[0].y0===46 && w[0].y1===oldTop && w[0].t0===0 && w[0].t1===1) ||
        [0,12].some((j,i)=>Math.hypot(...cap.ring[j].map((u,n)=>u-north.ring[7+i][n]))>.001)) return false;
    north.sourceSurface={...north.sourceSurface,walls:north.sourceSurface.walls.map((w,i)=>
        i===7 ? [{...joint[0],y0:screenTop}] : w)};
    cap.sourceSurface={...cap.sourceSurface,walls:walls.map(w=>w.map(f=>({...f,y1:screenTop})))};
    cap.h=screenTop;
    cap.reviewedHeight=true;
    cap.roofProfile={...cap.roofProfile,totalM:screenTop,eavesM:screenTop,heightSource:'oblique image review estimate'};
    cap.roofColour='#ded9d0';
    cap.orhideeaScreen=true;
    link.orhideeaDeck=cap.orhideeaDeck=true;
    for (const b of [north,south]) {
        b.orhideeaWing=true;
        b.roofColour='#b4aaa0';
    }
    return true;
}

// Use all and only the exposed roof fragments on the raised body and
// the connector below it. Its OSM floor remains solid under the screen.
export function orhideeaDeck(b) {
    const roof=roofMesh(b.ring,b.holes,b.roofProfile,triangulate);
    roof.faces=b.sourceSurface.roof.flatMap(ring=>{
        const {pts,tris}=triangulate(ring);
        return tris.map(t=>t.map(i=>[pts[i][0],b.h,pts[i][1]]));
    });
    return roof;
}

const bright=rgb('#c6d1de'), pewter=rgb('#94a1b3'), dark=rgb('#273443'), trim=rgb('#56616e');
export function orhideeaScreenWall(b,mb,{ax,az,bx,bz,L,nx,nz},faces,col) {
    const n=Math.max(1,Math.round(L/.51));
    for (const {y0,y1} of faces) {
        const stripe=(a,c,lo,hi,d,tint)=>mb.wall(ax+(bx-ax)*a+nx*d,az+(bz-az)*a+nz*d,
            ax+(bx-ax)*c+nx*d,az+(bz-az)*c+nz*d,lo,hi,nx,nz,tint);
        stripe(0,1,y0,y1,0,col);
        stripe(0,1,y1-.19,y1,.032,bright);
        for(let i=0;i<n;i++) {
            stripe((i+.29)/n,(i+.54)/n,y0,y1-.19,.027,shadeRgb(col,.43));
            stripe((i+.54)/n,(i+.69)/n,y0,y1-.19,.052,shadeRgb(col,1.38));
        }
    }
    return true;
}

// Silver spandrels grouped in pairs and separated by a dark, offset fin.
// The unbroken curtain behind them retains the original night response.
export function orhideeaWingWall(b,mb,{ax,az,bx,bz,L,nx,nz,k,y0},faces,col) {
    const step=(b.h-y0)/b.levels, n=Math.max(1,Math.round(L/3.03));
    const glass=shadeRgb(col,2.62);
    const x=(u,d)=>ax+(bx-ax)*u+nx*d, z=(u,d)=>az+(bz-az)*u+nz*d;
    for (const {t0,t1,y0:base,y1:top} of faces) {
        mb.wall(x(t0,0),z(t0,0),x(t1,0),z(t1,0),base,top,nx,nz,glass,
            n*t0/2,n*t1/2,(base-y0)/(step*2),(top-y0)/(step*2),TILE.glass+13*16);
        for (let row=0;row<b.levels;row++) {
            const bottom=y0+row*step, u=Math.max(base,bottom), v=Math.min(top,bottom+step);
            if (u>=v-.01) continue;
            const y=Math.max(u,bottom+step*(row===b.levels-1 ? .88 : .651));
            const shift=(k+row)%2 ? .54 : .08;
            for (let i=0;i<n;i++) {
                const l=Math.max(t0,i/n),r=Math.min(t1,(i+1)/n);
                if (r<=l) continue;
                const a=Math.max(l,(i+shift)/n),c=Math.min(r,(i+shift+.246)/n);
                // The river photo has dark pairs interspersed with light
                // ones, switching panel positions between successive floors.
                const tone=row===b.levels-1 ? trim :
                    (i+row+k)%2 ? bright : (i+2*row+k)%5<2 ? trim : pewter;
                if (y<v) mb.wall(x(l,.035),z(l,.035),x(r,.035),z(r,.035),y,v,nx,nz,tone);
                if(c<=a) continue;
                mb.wall(x(a,.078),z(a,.078),x(c,.078),z(c,.078),u,v,nx,nz,dark);
            }
        }
    }
    return true;
}

// The end bays in photo 6 hold pale ducts and steel rails. Recess these
// decorative wells so that no added object projects above the OSM height.
// The support query uses the same box footprints, including the narrow rails.
export function orhideeaWingRoof(b,mb) {
    const banks=b.sourceId==='w740780913'
        ? [[25,-330.8,24,9,-.055],[68,-332.2,19,8,.36]]
        : [[35,-302.1,16,7.4,.365],[80,-302.6,21,8,-.06]];
    const deck=b.h-1.47, wells=banks.map(([x,z,w,d,rot])=>{
        const c=Math.cos(rot), s=Math.sin(rot);
        const at=(a,q)=>[x+a*c+q*s,z-a*s+q*c];
        return {x,z,w,d,rot,c,s,at,boxes:[],ring:[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)]};
    });
    const roof=roofMesh(b.ring,wells.map(a=>a.ring),b.roofProfile,triangulate);
    for(const {ring,x,z,w,d,rot,at,boxes} of wells) {
        const vertex=([u,v],y)=>[u,y,v];
        for (let j=0;j<4;j++) {
            const a=ring[j],c=ring[(j+1)%4];
            mb.face4(vertex(a,deck),vertex(c,deck),vertex(c,b.h),vertex(a,b.h),trim,[x-a[0],0,z-a[1]]);
        }
        mb.face4(...ring.map(a=>vertex(a,deck)),dark,[0,1,0]);
        function box(u,v,width,depth,low,high,col) {
            const [a,c]=at(u,v);
            mb.box(a,deck+low,c,width,high-low,depth,rot,col);
            boxes.push({u,v,width,depth,y:deck+high});
        }
        for(const side of [-1,1]) {
            box(0,side*d*.268,w*.94,1.37,0,.66,bright);
            box(0,side*d*.132,w*.98,.21,1.22,1.44,bright);
            for (let i=-1;i<=1;i++) {
                const u=w*.312*i;
                box(u,side*d*.26,w*.178,2.59,0,1.01,pewter);
                box(u,side*d*.26,w*.16,2.27,1.01,1.11,bright);
                box(u,side*d*.132,.15,.17,1.01,1.22,trim);
            }
        }
        for (let i=-2;i<=2;i++) box(w*.209*i,0,.18,d*.27,1.17,1.36,trim);
    }
    const deckHeight=roof.heightAt;
    roof.heightAt=(x,z,r=0)=>{
        for(const w of wells) {
            const u=(x-w.x)*w.c-(z-w.z)*w.s, v=(x-w.x)*w.s+(z-w.z)*w.c;
            if (Math.abs(u)>=w.w/2 || Math.abs(v)>=w.d/2) continue;
            if (Math.abs(u)+r>=w.w/2 || Math.abs(v)+r>=w.d/2) return b.h;
            let h=deck;
            for(const p of w.boxes) if (Math.abs(p.u-u)<=p.width/2+r && Math.abs(p.v-v)<=p.depth/2+r)
                h=Math.max(h,p.y);
            return h;
        }
        return deckHeight(x,z,r);
    };
    return roof;
}

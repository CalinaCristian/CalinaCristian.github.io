// North portals of Pasajul Unirii, beyond the Old Town walk. The dedicated
// surface replaces only the flat film over the open cuts. Source roads, their
// lane plan, paint coordinates and the terrain outside the pits are retained.
// See research/pasaj-north.md for the imagery and estimated dimensions.
import { DoubleSide, Vector3 } from '../../../vendor/three.module.min.js';
import { subtractConvex } from '../../building-overlap.js';
import { ASPHALT } from '../../road-surface.js';
import { ROAD_Y } from '../roads.js';
import { GeoBatch, mat, polyBox } from '../kit.js';
import { signAtlas } from '../buc.js';
import { panelFinish, panelUV } from './pasaj-panels.js';

// Last straight stretch of each open approach, ordered north to south.
// The eastern carriageway travels in the opposite direction.
const cuts = [
    ['w23782207','w241368617','down',319.9,89.7,323.7,187.3,3.56],
    ['w241368616','w1383050305','up',343.8,89.4,346.1,186.2,3.16]
];

function ramp(ctx, [id,covered,incline,x0,z0,x1,z1,hw]) {
    const road=ctx.roads.roads.find(r=>r.w.id===id), w=road?.w;
    const tunnel=ctx.data.ways.find(w=>w.id===covered);
    const down=incline==='down';
    const a=w?.pts.at(down?-2:1), b=w?.pts.at(down?-1:0), c=tunnel?.pts.at(down?0:-1);
    if(!a || !b || !c || a[0]!==x0 || a[1]!==z0 || b[0]!==x1 || b[1]!==z1 ||
        c[0]!==x1 || c[1]!==z1 || tunnel.tunnel!=='yes' || tunnel.layer!=='-1' ||
        w.name!=='Pasajul Unirii' || w.incline!==incline || w.width || w.lanes!=='2' ||
        w.oneway!=='yes' || tunnel.lanes!=='2' || tunnel.oneway!=='yes')return;
    const L=z1-z0, X=z=>x0+(z-z0)*(x1-x0)/L, at=(u,z)=>[X(z)+u,z];
    const poly=[at(-hw,z0),at(-hw,z1),at(hw,z1),at(hw,z0)];
    const g=ctx.ground;
    const start=g.heightAt(x0,z0)+ROAD_Y, end=g.heightAt(x1,z1)-4.55;
    const floor=(x,z)=>start+(end-start)*(z-z0)/L;
    const inside=(down?tunnel.pts:tunnel.pts.slice().reverse()).slice(0,4);
    if(inside.length<2 || inside.some(([x,z],i)=>i && z<=inside[i-1][1]))return;
    return {down,z0,z1,hw,X,at,poly,floor,end,road,inside};
}

function lining(ctx,b,cut,signs) {
    const {z0,z1,hw,X,at,floor,end}=cut;
    const steel='#313534', shell='#535756', cap='#878880';
    const p=(u,y,z)=>[X(z)+u,y,z];
    const slab=(a,c,u,v,y,col)=>b.quad(p(u,y(a),a),p(u,y(c),c),p(v,y(c),c),p(v,y(a),a),col);
    // Backing under the inset road bed closes the few centimetres at the
    // retaining walls, where the adjacent pavement and ramp share an edge.
    slab(z0,z1,-hw,hw,z=>floor(0,z)-.038,ASPHALT.RO);
    // The source ground varies across the width of the approach. Close the
    // short fascia where the flat film abuts the new descending slab.
    const start=floor(0,z0);
    b.quad(p(-hw,start,z0),p(hw,start,z0),p(hw,start-.22,z0),p(-hw,start-.22,z0),ASPHALT.RO);
    const n=Math.ceil((z1-z0)/3.2);
    for(const side of [-1,1]){
        const u=side*hw;
        const v=u+side*.23;
        const kerb=z=>ctx.ground.heightAt(X(z)+u,z)+.176;
        const top=z=>kerb(z)+.764+.47*(z-z0)/(z1-z0);
        ctx.poly([at(u,z0),at(u,z1),at(v,z1),at(v,z0)],{y0:end-.15,y1:Math.max(top(z0),top(z1))+.12});
        for(let j=0;j<n;j++){
            const a=z0+(z1-z0)*j/n, c=z0+(z1-z0)*(j+1)/n;
            const A=top(a), C=top(c), lowA=kerb(a), lowC=kerb(c);
            const outside=v-side*.099;
            b.quad(p(u,lowA,a),p(u,lowC,c),p(u,floor(0,c)-.04,c),p(u,floor(0,a)-.04,a),shell);
            b.quad(p(v,lowA,a),p(v,lowC,c),p(v,lowC-.29,c),p(v,lowA-.29,a),cap);
            slab(a,c,outside,v,kerb,'#aeadac');
            slab(a,c,u,outside,top,cap);
            // Folded edge, posts and panel above the raised concrete toe.
            // Both the toe and the cap stay inside the retaining collider.
            for(const edge of [u,outside]){
                const index=(j*5+Math.floor(j/5)+(side>0?3:0)+(cut.down?2:0))%8;
                b.quad(p(edge,A-.06,a),p(edge,C-.06,c),p(edge,lowC,c),p(edge,lowA,a),
                    '#ffffff','screen',panelUV(index));
                b.quad(p(edge,A,a),p(edge,C,c),p(edge,C-.06,c),p(edge,A-.06,a),steel);
            }
            const post=outside+side*.025;
            b.quad(p(post,A,a),p(post,A,a+.061),p(post,lowA,a+.061),p(post,lowA,a),steel);
        }
        const A=top(z0), B=kerb(z0), outside=v-side*.099;
        b.quad(p(u,A,z0),p(outside,A,z0),p(outside,B,z0),p(u,B,z0),steel);
        b.quad(p(u,B,z0),p(v,B,z0),p(v,B-.29,z0),p(u,B-.29,z0),cap);
    }
    // The short visible return under the deck is a backdrop, not a playable
    // tube. The next cover begins at the common OSM node, 3.6 m over the bed.
    const roof=end+3.6, top=end+5.95, path=cut.inside;
    for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1], [x2,z2]=path[i];
        const pt=(u,y,t)=>[x+u+(x2-x)*t,y,z+(z2-z)*t];
        b.quad(pt(-hw,end,0),pt(-hw,end,1),pt(hw,end,1),pt(hw,end,0),'#151516');
        b.quad(pt(-hw,roof,0),pt(-hw,roof,1),pt(hw,roof,1),pt(hw,roof,0),'#242526');
        for(const edge of [-hw,hw]){
            b.quad(pt(edge,end,0),pt(edge,roof,0),pt(edge,roof,1),pt(edge,end,1),'#545452');
            const d=edge*.99;
            b.quad(pt(d,roof-.22,0),pt(d,roof-.11,0),pt(d,roof-.11,1),pt(d,roof-.22,1),'#ffefc7');
            for(const t of [.1,.6])b.quad(pt(d,end+.24,t),pt(d,roof-.36,t),
                pt(d,roof-.36,t+.05),pt(d,end+.24,t+.05),'#bc9d35');
        }
        if(i===path.length-1)b.quad(pt(-hw,end,1),pt(hw,end,1),pt(hw,roof,1),pt(-hw,roof,1),'#090909');
    }
    const across=(z,y,Y,w,col)=>b.quad(p(-w,y,z),p(w,y,z),p(w,Y,z),p(-w,Y,z),col);
    const w=hw+.23;
    across(z1,roof,top,w,steel);
    across(z1+.55,roof,top,w,shell);
    slab(z1,z1+.55,-w,w,()=>top,cap);
    // Cap and panel seams continue around the back of each headwall.
    across(z1+.568,top-.105,top,w,cap);
    across(z1+.576,top-1.24,top-1.12,w,steel);
    for(let i=1;i<5;i++){
        const u=w*(i/2.5-1);
        b.quad(p(u-.025,top-1.12,z1+.569),p(u+.025,top-1.12,z1+.569),
            p(u+.025,top-.105,z1+.569),p(u-.025,top-.105,z1+.569),steel);
    }
    for(const s of [-w,w])b.quad(p(s,roof,z1),p(s,top,z1),p(s,top,z1+.55),p(s,roof,z1+.55),shell);
    ctx.poly([at(-w,z1),at(w,z1),at(w,z1+.55),at(-w,z1+.55)],{y0:roof,y1:top});
    if(cut.down)signs.push({text:'PASAJUL UNIRII',x:X(z1),y:top-.66,z:z1-.02,yaw:Math.PI,
        w:6.54,h:1.19,bg:steel,fg:'#f2f2ee',border:false,font:q=>'bold '+q+'px Arial, sans-serif'});
}

export function addPasajNorth(ctx, atlas=signAtlas) {
    if(ctx.data.id!=='buc-old-town'||!ctx.roads||ctx.roadOpts.look?.heightAt)return;
    const ramps=cuts.map(c=>ramp(ctx,c));
    if(ramps.some(c=>!c))return;
    const t=ctx.terrainOpts;
    const box=t.inner;
    // Terrain cuts use the fine grid only. Extend by whole apron cells.
    if(!box || box.x0>315 || box.z0>88 || !t.outerStep)return;
    const extend=(v,min)=>v+t.outerStep*Math.max(0,Math.ceil((min-v)/t.outerStep));
    t.inner={...box,x1:extend(box.x1,354),z1:extend(box.z1,202)};
    const batch=new GeoBatch(), signs=[];
    // Only the surface polygons change. Leave the road graph and all of the
    // planner's lane and collision queries intact for neighbouring streets.
    const pieces={...ctx.roads.pieces};
    for(const cut of ramps){
        // A round road stroke otherwise paints a six-metre crescent of road
        // and sidewalk across the park strip behind the portal.
        for(const op of ctx.painter.ops)if(op.pts===cut.road.w.pts)op.cap='butt';
        (t.cutouts??=[]).push(cut.poly);
        ctx.ground.addFloor(cut.poly,cut.floor);
        lining(ctx,batch,cut,signs);
        const {x0,z0,x1,z1}=polyBox(cut.poly);
        for(const k of ['C','S','K'])pieces[k]=pieces[k].flatMap(piece=>{
            const [x,z,a,c]=piece.bb;
            if(x>=x1||z>=z1||a<=x0||c<=z0)return piece;
            return subtractConvex(piece.poly,cut.poly).map(poly=>{
                const r=polyBox(poly);
                return {...piece,poly,bb:[r.x0,r.z0,r.x1,r.z1]};
            });
        });
        // Keep these vertices separate from those at street level so the
        // existing road renderer can drape both, including all lane paint.
        const {at,road,hw,down}=cut, a=z0+.04, c=z1-.04, u=hw-.04;
        const poly=[at(-u,a),at(-u,c),at(u,c),at(u,a)];
        pieces.C.push({poly,bb:[x0,z0,x1,z1],r:road,i:down?road.pts.length-2:0,cls:'C'});
    }
    ctx.roadOpts.look={...ctx.roadOpts.look,heightAt:(x,z)=>{
        for(const r of ramps)if(z>r.z0+.01&&z<r.z1-.01&&Math.abs(x-r.X(z))<r.hw-.01)
            return r.floor(x,z)-ROAD_Y;
        return ctx.ground.drawnHeightAt(x,z);
    }};
    ctx.roads={...ctx.roads,pieces};
    const group=batch.build('pasaj-north',{castShadow:false,
        matOverrides:{concrete:mat('concrete',{side:DoubleSide}),screen:panelFinish()}});
    const header=atlas(signs,{name:'pasaj-header'}), eye=new Vector3();
    group.add(header);
    ctx.onUpdate((dt,s)=>{
        s.camera.getWorldPosition(eye);
        header.visible=eye.z<signs[0].z && Math.hypot(eye.x-signs[0].x,eye.z-signs[0].z)<165;
    });
    ctx.add(group);
    return group;
}

// The two outline records meet at the stairs. Five mapped solids tile the
// whole building, including the long low gallery. See research/bloc-110.md.
import { GeoBatch, distPolyline } from '../kit.js';
import { roadWidth } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { streetWall } from '../street-wall.js';
import { Vector3 } from '../../../vendor/three.module.min.js';

// Check the shared vertices as well as the two projections. Always build
// from the current extract. A remap goes back to the general renderer.
const nodes = [
    [-488.9,181.8],[-488,170.4],[-491.6,170.1],[-491.4,167.8],[-511,166.3],[-513.3,166.1],
    [-518.3,165.8],[-519.6,183.2],[-508.1,184.1],[-507.6,177.2],[-505.6,177.4],[-505.8,180.5],
    [-488.7,178.6],[-483.1,182.2],[-482.9,179.1],[-480.7,179.3],[-481.1,184.4],[-473,185],
    [-465.3,185.6],[-464.8,180.3],[-461.9,180.5],[-461.4,174.1],[-468.2,173.5],[-468,170.7],
    [-471.9,170.4],[-475.6,170.2],[-475.6,169.1],[-482.1,168.6],[-484.4,168.5],[-484.6,170.6],
    [-514.1,175.4],[-505.5,176]
];
const plan = [
    ['w244021404',null,[0,1,2,3,4,5,6,7,8,9,10,11]],
    ['w53238150',null,[12,0,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,1]],
    ['w1473714483',4,[10,11,0,13,14,12]],
    ['w1473714484',25,[1,12,14,15,16,17,24,25,26,27,28,29]],
    ['w1473714485',25,[5,30,31,10,12,1,2,3,4]],
    ['w1473714486',22,[5,6,7,8,9,10,31,30]],
    ['w1473714487',22,[24,17,18,19,20,21,22,23]]
];
const dark='#484541', stone='#c2b69f', sill='#979287', metal='#454746', ivory='#e0d8c7';
const glass=['#414e55','#686862','#485660','#485153','#777674','#56524e','#87867d'];
const sky=['#67777f','#82837c','#6a7e8a','#66777a','#959690','#757574','#999d99'];

export function prepareBloc110(ctx) {
    const palace=ctx.data.id==='buc-parliament';
    if(!palace && ctx.data.id!=='buc-old-town')return;
    const points=[], rows=[];
    for(const [i,[id,height,ring]] of plan.entries()){
        const b=ctx.data.buildings.find(v=>v.id===id);
        if(!b || ctx.skipBuildings.has(id) || b.k!==(i<2?'apartments':'part') ||
            !!b.part!==(i>0) || !!b.hasParts!==(i===0) || b.holes?.length ||
            (b.h??null)!==height || b.lv!=null || b.minLv!=null || b.minH!=null ||
            b.estimatedHeight!=null || b.estimatedLevels!=null || b.roof || b.roofTags ||
            b.roofH!=null || b.estimatedRoof || b.mat || b.poly.length!==ring.length)return;
        for(const [j,key] of ring.entries()){
            const [x,z]=b.poly[j], [a,c]=nodes[key];
            if(Math.abs(x-a-(palace?716.62:0))>.11 || Math.abs(z-c+(palace?438.96:0))>.11 ||
                (points[key] && (points[key][0]!==x || points[key][1]!==z)))return;
            points[key]=b.poly[j];
        }
        rows.push(b);
    }
    for(const b of rows)ctx.skipBuildings.add(b.id);
    const [west,east,gallery,innerE,innerW,outerW,outerE]=rows;
    ctx.exclude.push(west.poly,east.poly);
    return ()=>{
        const batch=new GeoBatch();
        const profiles=rows.slice(2).map(b=>sourceRecord(b,0,ctx.ground));
        const y=Math.max(...profiles.map(p=>p.datum)), bottom=Math.min(...profiles.map(p=>p.bottom));
        const frameW=spotWallColour(west)||stone, frameE=spotWallColour(east)||ivory;
        for(const b of rows.slice(2)){
            const tint=spotWallColour(b)||b.c||frameE;
            const cap=b.rc||sill;
            batch.prism(b.poly,bottom,y+b.h,(x,Y,z,nx,ny)=>ny>.9?cap:tint,'paint');
            const parents=b===gallery?[west.id,east.id]:[b===innerW||b===outerW?west.id:east.id];
            ctx.poly(b.poly,{source:b.id,sources:[b.id,...parents],y0:bottom,y1:y+b.h});
        }
        // All five closed solids precede the window frames, trim and balconies
        // in the single paint buffer. Keep the skyline even in long views.
        const shellIndices=batch.tris*3;
        const face=(a,b)=>streetWall(batch,points[a],points[b],y,true);
        const bay=(a,b,h,clad=frameE,low=0)=>{
            const f=face(a,b), w=f.span, x=w/2;
            // Weathered stone at shop level, then a lip below the first
            // apartment floor. Ground seams sit behind all the glazing.
            if(low===0){
                f.panel(x,bottom-y,w,7.04-(bottom-y),.013,clad);
                f.box(x,bottom-y,w,.34-(bottom-y),.087,.10,'#8c8477');
                for(let k=1;k<12;k++)f.panel(x,k*.58,w,.019,.024,'#847866');
                f.box(x,6.93,w,.135,.23,.24,sill);
                f.panel(x,6.82,w,.11,.028,'#8e8778');
            }
            for(let j=7.07;j<h-.9;j+=3){
                f.panel(x,j,w,2.7,.011,clad);
                f.panel(x,j-.04,w,.05,.016,stone);
            }
            f.box(x,h-.2,w,.2,.13,.15,sill);
            return f;
        };
        const side=bay(20,21,22);
        for(const x of [side.span*.22,side.span*.74]){
            windowAt(side,x,.46,1.91,2.84,2,2,ivory);
            windowAt(side,x,4.25,1.48,1.62,2,4);
        }
        for(let j=0;j<5;j++){
            windowAt(side,1.64,7.73+3*j,1.62,1.57,2,j);
            windowAt(side,5.7,7.68+3*j,.54,1.57,1,j+1);
        }
        unit(side,2.95,4.12);
        // The eastern corner is largely blind, with a column of tiny
        // openings and coiled cables beside the return.
        const blank=face(19,20);
        blank.panel(blank.span/2,bottom-y,blank.span,22+y-bottom,.012,frameE);
        for(let j=0;j<6;j++)windowAt(blank,1.3,5.21+3*j,.4,.41,1,2,dark);
        const rear=face(18,19);
        rear.panel(rear.span/2,bottom-y,rear.span,22+y-bottom,.012,frameE);
        rear.box(rear.span-.12,bottom-y,.072,19+y-bottom,.12,.13,metal);
        for(let j=0;j<7;j++){
            for(const x of [1.36,3.77])windowAt(rear,x,1.02+j*3,1.37,1.68,2,j);
        }
        for(const f of [rear,blank])f.box(f.span/2,bottom-y,f.span,.21+y-bottom,.063,.08,'#8c8377');
        cables(batch,rear,blank,bottom-y);
        const rearEnd=face(17,18);
        const rearMid=face(16,17);
        for(const [f,n] of [[rearEnd,7],[rearMid,8]]){
            for(let j=0;j<n;j++){
                const h=1.02+j*3;
                for(const x of [1.13,3.21,6.76])windowAt(f,x,h,1.23,1.58,2,j);
                if(j%3===1)unit(f,2.26,h-.06);
            }
        }
        bow(batch,rearEnd,4.94,2.58,4.04,6,true);
        // Stair glazing along the ends of the courtyard.
        for(const f of [face(15,16),face(8,9)]){
            for(let j=0;j<6;j++)windowAt(f,f.span*.54,3.85+j*3,1.4,1.62,2,j+1);
        }
        const link=spotWallColour(gallery)||frameE;
        galleryWall(face(11,0),bottom-y,link,true);
        galleryWall(face(0,13),bottom-y,link,false);
        paving(ctx,points);
        for(const [a,b] of [[10,12],[12,14]]){
            const f=bay(a,b,25,frameE,4);
            const n=Math.round(f.span/3.9);
            for(let j=0;j<7;j++)for(let k=0;k<n;k++)windowAt(f,(k+.5)*f.span/n,4.84+j*2.98,1.46,1.58,2,j+k);
        }
        const westRear=face(7,8);
        for(let j=0;j<7;j++)for(let k=0;k<4;k++)windowAt(westRear,westRear.span*(k+.5)/4,1.04+j*3,1.43,1.59,2,j+k);
        const westEnd=bay(6,7,22,frameW);
        westBays(batch,westEnd);
        boulevard(bay,frameW,frameE);
        const group=batch.build('bloc-110');
        group.userData={datum:y,parts:rows.slice(2).map(b=>b.id)};
        ctx.add(group);
        const geometry=group.children[0].geometry, eye=new Vector3();
        let detailed=true;
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            const near=eye.distanceToSquared(geometry.boundingSphere.center)<(detailed?410:390)**2;
            if(near===detailed)return;
            detailed=near;
            geometry.setDrawRange(0,detailed?Infinity:shellIndices);
        });
    };
}

function windowAt(f,x,y,w,h,n,k,frame=ivory,d=0){
    // Narrow reveals, a shadowed top, sun blinds on selected panes and
    // a sill with a visible return at pedestrian eye level.
    f.panel(x,y,w,h,d+.042,dark);
    f.panel(x,y+.052,w-.1,h-.1,d+.055,frame);
    const dx=(w-.17)/n;
    for(let i=0;i<n;i++){
        const u=x+(i-(n-1)/2)*dx;
        const shade=(k+i*5)%glass.length;
        const middle=f.base+y+h*.5;
        f.panel(u,y+.108,dx-.052,h-.22,d+.069,(_,height)=>height>middle?sky[shade]:glass[shade]);
        if((i*7+k*3)%11===3 && h>1.2)f.panel(u,y+h*.6,dx-.052,h*.4-.104,d+.083,'#aea793');
    }
    if(h>2.1)f.panel(x,y+h*.63,w-.12,.078,d+.088,frame);
    if(w>1)f.box(x,y-.037,w+.08,.061,d+.166,d+.185,sill);
}
function unit(f,x,y){
    f.box(x,y,.74,.52,.39,.34,ivory);
    f.panel(x-.1,y+.045,.45,.43,.408,'#504d4a');
    for(let i=0;i<6;i++)f.panel(x-.1,y+.073+i*.063,.44,.019,.421,sill);
    f.box(x+.31,y-.14,.039,.21,.18,.2,metal);
}
function rail(f,x,y,w,d){
    f.box(x,y-.047,w,.092,d+.09,d+.106,stone);
    for(const v of [.09,.74,.88])f.panel(x,y+v,w,.05,d+.021,metal);
    const n=Math.ceil(w/.165);
    for(let i=0;i<=n;i++)f.panel(x+w*(i/n-.5),y+.09,.036,.82,d,metal);
}
function galleryWall(f,bottom,tint,west){
    const c=f.span/2;
    f.panel(c,bottom,f.span,3.99-bottom,.02,tint);
    f.box(c,3.84,f.span,.16,.2,.21,sill);
    f.box(c,bottom,f.span,.18-bottom,.14,.15,'#837b73');
    if(west){
        for(const u of [3.49,5.05]){
            windowAt(f,u,.56,.94,2.46,1,3,metal);
            for(let i=-2;i<=2;i++)f.panel(u+.156*i,.61,.035,2.37,.13,metal);
        }
        windowAt(f,1.33,.19,2.03,3.14,2,2,metal);
        windowAt(f,7.17,.21,1.39,2.32,2,0,'#705842');
        f.box(2.57,.07,.058,3.77,.14,.15,'#a18146');
    }
    const offset=west?8.36:0;
    const n=west?4:3, dx=(f.span-offset)/n;
    for(let j=0;j<n;j++){
        const u=offset+(j+.5)*dx;
        windowAt(f,u,2.73,dx-.046,1.06,3,j,metal);
        if(j%2)continue;
        for(const sign of [-1,1])f.box(u+sign*.344,.23,.68,1.82,.065,.088,'#73797a');
        f.panel(u,2.1,1.38,.39,.066,metal);
        for(let k=0;k<5;k++)f.panel(u,2.13+k*.074,1.38,.022,.08,'#82837b');
        f.panel(u+.36,1.6,.19,.21,.084,'#d29b39');
    }
}

// Extend the finish from each recessed doorway to the mapped carriageway.
// Keep the path inside the curb and out of the driving lanes.
function paving(ctx,points){
    for(const [id,indices] of [['w23485337',[7,8,9,10,11,0,13,14,15,16,17,18,19,20]],
        ['w690300601',[6,7]],['w23484595',[20,21,22,23]],['w305920984',[23,24,25,26,27,28,29,1,2,3,4,5,6]]]){
        const road=ctx.data.ways.find(w=>w.id===id);
        if(!road)continue;
        const street=indices.map(k=>points[k]);
        const half=roadWidth(road)*.5;
        const edge=street.map(([x,z])=>{
            const {cx,cz,d}=distPolyline(x,z,road.pts);
            const t=Math.min(1,half/Math.max(.001,d));
            return [cx+(x-cx)*t,cz+(z-cz)*t];
        });
        ctx.painter.poly(street.concat(edge.reverse()),'#918d85','slab');
    }
}
function cables(batch,f,g,floor){
    const high=(q,x,y,d)=>{
        const [a,b]=q.point(x,d);return [a,q.base+y,b];
    };
    for(let k=0;k<3;k++){
        const y=3.13+k*.19;
        const bend=high(f,f.span+.14,y,.15);
        batch.tube([high(f,2.93,y+.43,.13),high(f,f.span-.1,y,.16),bend,
            high(g,.32,y-.05,.15),high(g,1.64,y-.12,.15),high(g,g.span,y+.12,.08)],.018,metal,'paint',4);
    }
    for(const [x,y,r] of [[4.72,3.31,.31],[4.22,3.39,.24]]){
        const loop=Array.from({length:10},(_,i)=>high(f,x+r*Math.cos(.62832*i),y+r*Math.sin(.62832*i),.175));
        batch.tube(loop,.054,'#383635','paint',5,true);
    }
    f.box(f.span-.58,floor,.78,1.39-floor,.39,.4,'#928f80');
    f.panel(f.span-.58,.14,.71,1.11,.405,'#b0aca0');
    f.panel(f.span-.71,.88,.29,.16,.417,'#68665c');
}

// The photograph shows glass wrapped around shallow segmental projections.
// Chords connect exactly so the bands stay closed above the pavement.
function bow(batch,f,x,width,start,levels,open){
    const p=[], n=6;
    for(let j=0;j<=n;j++){
        const t=(j/n-.5)*1.96;
        p.push(f.point(x+width*.5*Math.sin(t)/Math.sin(.98),.12+1.43*(Math.cos(t)-Math.cos(.98))));
    }
    const ring=[f.point(x-width*.5,-.025),...p,f.point(x+width*.5,-.025)];
    const edges=p.slice(1).map((q,i)=>streetWall(batch,p[i],q,f.base));
    for(let j=0;j<levels;j++){
        const y=f.base+start+j*3;
        const outside=open&&(j===2||j===levels-1);
        batch.prism(ring,y,y+.94,j%3===0?'#c1b498':'#d2c5ac','paint',{bottom:true});
        for(const edge of edges){
            const w=edge.span;
            if(!outside){
                edge.panel(w/2,start+j*3+.94,w,2.06,.001,glass[(j+2)%glass.length]);
                edge.panel(w/2,start+j*3+.94,w,.064,.015,ivory);
                edge.panel(w/2,start+j*3+2.86,w,.11,.017,ivory);
                edge.panel(.019,start+j*3+.94,.052,1.96,.02,ivory);
            }
            edge.panel(w/2,start+j*3+.09,w,.056,.02,sill);
        }
        if(outside)windowAt(f,x,start+j*3+.27,width-.45,2.32,2,j+1);
    }
    batch.prism(ring,f.base+start+levels*3-.09,f.base+start+levels*3,sill,'paint',{bottom:true});
}
function westBays(batch,f){
    const x=f.span*.5;
    for(const [u,w] of [[1.62,1.92],[5.14,2.5],[x,1.69],[12.3,2.43],[15.82,1.04]])
        windowAt(f,u,.43,w,3.02,w>1.5?2:1,3,'#67483d');
    for(const [u,w] of [[1.27,1.12],[3.53,1.82],[6.17,1.05],[11.09,1.28],[13.67,2.05],[15.9,1.24]]){
        for(let j=0;j<6;j++){
            const y=4.79+3*j;
            windowAt(f,u,y,w,1.58,w>1.4?2:1,j+Math.round(u));
            if(j>1 && (j+Math.round(u))%4===0)rail(f,u,y,w+.034,.21);
        }
    }
    for(const [u,y] of [[3.54,4.15],[7.31,9.95],[11.1,13.15],[10.33,3.4]])unit(f,u,y);
    bow(batch,f,x,2.93,3.94,6,false);
}

function boulevard(bay,west,east){
    // Runs westwards in the photo, from Sfinții Apostoli to Apolodor.
    const cap=bay(21,22,22,east);
    windowAt(cap,1.23,.49,.84,2.96,1,2);
    windowAt(cap,3.78,.44,2.84,3.05,2,2);
    for(let j=0;j<6;j++){
        windowAt(cap,1.27,4.73+3*j,.68,1.57,1,j);
        if(j>0)rail(cap,1.27,4.65+3*j,.87,.18);
    }
    loggia(cap,4.21,2.87,6);
    const returnE=bay(23,24,22,east);
    const stepE=bay(24,25,25,east);
    const tower=bay(26,27,25,east);
    const pier=bay(27,28,25,east);
    const inset=bay(29,1,25,west);
    const inlet=bay(1,2,25,west);
    const long=bay(3,4,25,west);
    const edge=bay(4,5,25,west);
    const end=bay(5,6,22,west);
    for(const f of [returnE,stepE,tower,pier,inset,inlet,long,edge,end]){
        const n=Math.max(1,Math.round(f.span/3.33)),dx=f.span/n;
        for(let j=0;j<n;j++){
            const x=dx*(j+.5);
            const shade=f===end||f===edge?'#766455':ivory;
            windowAt(f,x,.38,dx*.69,3.06,2,j,shade);
            if(f===tower||f===long)f.box(dx*j+.09,.14,.2,6.81,.29,.31,stone);
        }
    }
    // Two tall, pale piers surround the stacked bay and its inset top balcony.
    for(const x of [.48,tower.span-.48])tower.box(x,4.02,.92,20.76,.53,.56,ivory);
    tower.box(tower.span/2,23.83,tower.span,.99,.54,.56,ivory);
    loggia(tower,tower.span/2,tower.span-1.95,7);
    for(const f of [returnE,stepE,pier,inset,inlet,edge,end]){
        const n=f.span>4?2:1;
        for(let j=0;j<(f===end||f===returnE?6:7);j++){
            for(let i=0;i<n;i++){
                const x=(i+.5)*f.span/n;
                const hasRail=f!==returnE && (j+i)%3!==1;
                const y=4.83+j*3-(hasRail?.39:0);
                const w=Math.min(1.78,f.span/n*.57);
                windowAt(f,x,y,w,hasRail?1.98:1.58,2,j+i);
                if(hasRail)rail(f,x,y,w+.19,.34);
                if(j%3===1&&i===0&&f.span>3.2)unit(f,x-1.1,y+.08);
            }
        }
    }
    for(const offset of [1.72,5.03,14.83,18.01])loggia(long,offset,2.79,7);
    for(const offset of [7.96,11.67])for(let j=0;j<7;j++){
        windowAt(long,offset,4.79+j*3,1.57,1.61,2,j);
        if(j%3!==0)rail(long,offset,4.64+j*3,1.87,.22);
    }
    for(const x of [3.4,6.72,12.99,16.47])long.box(x,7.04,.35,17.72,.46,.47,ivory);
}

function loggia(f,x,w,levels){
    for(let j=0;j<levels;j++){
        const y=4+3*j;
        f.box(x,y,w,.17,.61,.615,stone);
        if(j===levels-1 || j===2&&levels===7){
            windowAt(f,x,y+.2,w-.44,2.33,3,j);
            rail(f,x,y+.14,w,.54);
        }else{
            f.box(x,y+.18,w-.042,.75,.565,.57,j%2?stone:'#b7b09f');
            windowAt(f,x,y+.93,w-.028,1.86,w>3?5:3,j+1,j%3?ivory:'#696259',.465);
        }
    }
}

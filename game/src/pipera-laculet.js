// Strada Lăculeț, historical street elevations. See research/pipera-laculet.md.
import {rgb,shadeRgb} from './geobuild.js';
import {roofMesh} from './building-roofs.js';
import {triangulate} from './triangulate.js';

export const LACULET = {
    w547396733: {
        h:6.71,levels:2,style:'house',roofShape:'gabled',riseM:.31,roofColour:'#ae493e',
        unmeasuredRoof:true,shopfront:false,
        note:'Lăculeț, long red roof. Pale western return, exposed brick and a raised block band along the north face.',
    },
    w547396760: {
        h:6.65,levels:2,style:'plain',roof:'flat',roofColour:'#d2b797',sourceType:'oblique',
        unmeasuredRoof:true,shopfront:false,
        note:'Lăculeț, pale stepped return with a dark upper opening. The lower metal roof to the south is separate.',
    },
    w547396700: {
        h:4.9,levels:2,style:'plain',roofShape:'gabled',riseM:1.7,roofColour:'#706e6e',unmeasuredRoof:true,
        note:'Lăculeț corner. One low counter frontage and a taller side with a single upper opening. Height to the rear roof.',
    },
    w543786196: {
        h:4.32,levels:1,style:'plain',roof:'flat',roofColour:'#91877c',unmeasuredRoof:true,
        note:'Low tan glazed shop west of Lăculeț opposite the counter. One storey with a short panel above the canopy.',
    },
    // Keep the intervening roofs below the visible walls. Neither of the
    // following low buildings acquires the finish of its taller neighbour.
    w547396717: {
        h:3.12,levels:1,style:'plain',roof:'flat',roofColour:'#a1a29c',sourceType:'oblique',
        unmeasuredRoof:true,shopfront:false,
        note:'Roof between the shop yard and the brick return. One tier estimated from the clear view to the masonry beyond.',
    },
    w547396706: {
        h:3.25,levels:1,style:'plain',roof:'flat',roofColour:'#b8b8ac',sourceType:'oblique',
        unmeasuredRoof:true,shopfront:false,
        note:'Long silver roof below the stepped return, retaining clearance to the exposed upper opening.',
    },
};

// Keep each detail on the specific surveyed edge, irrespective of winding.
const edges = {
    w543786196: [
        [-1423.3505,103.7639,-1442.6352,104.8197,'shop'],
        [-1422.2862,123.0009,-1423.3505,103.7639,'flank'],
    ],
    w547396733: [
        [-1409.991,147.0054,-1391.58,145.8719,'brick'],
        [-1409.6336,152.8621,-1409.991,147.0054,'return'],
    ],
    w547396760: [
        [-1439.482,133.2917,-1425.8445,132.7027,'south'],
        [-1425.8445,132.7027,-1425.9637,130.0244,'end'],
    ],
    w547396700: [
        [-1416.5914,108.1092,-1413.184,108.1092,'gate'],
        [-1413.184,108.1092,-1410.6265,105.7754,'corner'],
        [-1410.6265,105.7754,-1403.8117,105.342,'counter'],
        [-1416.1625,125.3347,-1416.5914,108.1092,'lane'],
    ],
};

// The front roof falls down to the lane. The two eaves touch the higher
// rear volume at the first east recess. Only the step above the slope is
// an exposed face. Sample both parts for the shared collision surface.
export function laculetRoof(b) {
    const r=b.ring,p=b.roofProfile;
    if(b.sourceId!=='w547396700'||!b.reviewedHeight||b.sourceColour||b.assembly||b.overlapCut||
        b.passages?.length||b.holes?.length||b.minH||p?.shape!=='gabled'||p.totalM!==4.9||
        p.eavesM!==3.2||p.heightSource!=='street-level review estimate'||r.length!==8)return null;
    const anchor=[[-1416.5914,108.1092],[-1413.184,108.1092],[-1410.6265,105.7754],
        [-1403.8117,105.342],[-1403.1683,117.4665],[-1396.568,116.8331],
        [-1396.3536,124.0678],[-1416.1625,125.3347]];
    if(!anchor.every(([x,z],i)=>Math.hypot(x-r[i][0],z-r[i][1])<.01))return null;
    const [a,c,d,e,f,g,j,k]=r;
    const cut=[a[0]+(k[0]-a[0])*(f[1]-a[1])/(k[1]-a[1]),f[1]];
    const front=roofMesh([a,c,d,e,f,cut],[],{
        ...p,axis:[1,0],low:a[0],high:f[0],totalM:4.49,riseM:1.29,
    },triangulate);
    const rear=roofMesh([cut,f,g,j,k],[],{
        ...p,shape:'flat',riseM:0,eavesM:4.9,
    },triangulate);
    const walls=[],wallNormals=[];
    for(const [i,face]of front.walls.entries()){
        const [v,w,t,s]=face;
        if(v[2]===f[1]&&w[2]===f[1]){
            walls.push([t,s,[s[0],4.9,s[2]],[t[0],4.9,t[2]]]);
            wallNormals.push([0,0,-1]);
        }else{
            walls.push(face);
            wallNormals.push(front.wallNormals[i]);
        }
    }
    const border=[f,g,j,k,cut];
    for(let i=0;i+1<border.length;i++){
        const [x,z]=border[i],[u,v]=border[i+1];
        walls.push([[x,3.2,z],[u,3.2,v],[u,4.9,v],[x,4.9,z]]);
        wallNormals.push([v-z,0,x-u]);
    }
    return {
        faces:front.faces.concat(rear.faces),walls,wallNormals,
        heightAt(x,z,radius=0){
            return rear.heightAt(x,z,radius)??front.heightAt(x,z,radius);
        },
    };
}

export function emitLaculetWall(solid,detail,id,{ax,az,bx,bz,nx,nz,L,h,y0},wall) {
    const s=LACULET[id];
    if (!edges[id] || Math.abs(h-s.h+(s.riseM||0))>.01 || y0>.19 ||
        Math.abs(L-Math.hypot(ax-bx,az-bz))>.01) return false;
    const [x,z,x1,z1]=(bx-ax)*nz-(bz-az)*nx>0?[ax,az,bx,bz]:[bx,bz,ax,az];
    const side=edges[id].find(([a,b,c,d])=>Math.min(
        Math.hypot(a-x,b-z,c-x1,d-z1),Math.hypot(a-x1,b-z1,c-x,d-z))<.015)?.[4];
    if(!side)return false;
    const at=(u,y,d)=>[x+nz*u+nx*d,y,z-nx*u+nz*d];
    function panel(a,b,lo,hi,d,col,mb=solid) {
        mb.wall(x+nz*a+nx*d,z-nx*a+nz*d,x+nz*b+nx*d,z-nx*b+nz*d,lo,hi,nx,nz,col);
    }
    function box(u,w,lo,hi,d,depth,col,mb=detail) {
        mb.box(x+nz*u+nx*d,lo,z-nx*u+nz*d,depth,hi-lo,w,Math.atan2(nz,-nx),col);
    }
    const red=rgb('#8e3532'),dark=rgb('#413635'),glass=rgb('#404349'),trim=rgb('#dedace');
    function light(mid,w,lo,hi) {
        panel(mid-w/2,mid+w/2,lo,hi,.034,dark);
        panel(mid-w/2+.064,mid+w/2-.064,lo+.072,hi-.07,.045,glass);
        box(mid,w+.12,lo-.073,lo,.067,.14,dark);
        box(mid,.044,lo,hi,.058,.038,dark);
    }
    if(side==='brick'){
        // Only the western bay is visible above the yard. Use shallow,
        // staggered faces in the detail mesh over continuous backing.
        const bay=3.45,post=.29,hi=h-.19,beam=hi-1.20,lo=beam-.2;
        panel(0,L,y0,3.17,0,wall);
        panel(0,L-bay,3.17,h,0,wall);
        panel(L-bay,L,3.17,lo,0,rgb('#965a49'));
        panel(L-bay,L,lo,beam,0,rgb('#91887e'));
        panel(L-bay,L,beam,hi,0,rgb('#b6b5ac'));
        panel(L-bay,L,hi,h,0,rgb('#9a8c7e'));
        const materials=[
            ['#8d4d40','#8d4936','#9f503a','#aa5c41','#974933'].map(rgb),
            ['#d3d0c6','#d9d6c9','#e3e0d3','#cdcfc8','#d1cec3'].map(rgb),
        ];
        for (const [tier,base,end,rows,pitch] of [[0,3.17,lo,24,.25],[1,beam,hi,6,.6]]) {
            for(let r=0;r<rows;r++){
                const y=base+r*(end-base)/rows;
                let i=0;
                for(let u=post-(r%2)*pitch*.5;u<bay;u+=pitch){
                    const a=Math.max(post,u+.009),b=Math.min(bay,u+pitch-.008);
                    if(b-a<.01)continue;
                    panel(L-b,L-a,y+.007,y+(end-base)/rows-.007,.018,
                        materials[tier][(r*7+i*i+3*i)%5],detail);
                    i++;
                }
            }
        }
        box(L-post/2,post,3.17,h,.022,.05,rgb('#978575'));
        box(L/2,L,h-.14,h,.053,.116,red,solid);
        return true;
    }
    if(side==='counter'){
        // Two serving hatches, separated by the menu strip. Shelves and
        // tiled rear wall sit behind the face, keeping the OSM perimeter.
        const a=1.41,b=3.23,c=4.04,e=5.86,low=1.01,high=2.42;
        panel(0,L,y0,low,0,wall);
        panel(0,L,high,h,0,wall);
        for(const [u,v]of [[0,a],[b,c],[e,L]])panel(u,v,low,high,0,wall);
        for(const [u,v]of [[a,b],[c,e]]){
            const mid=(u+v)/2,w=v-u;
            panel(u,v,low,high,-1.18,rgb('#94694c'));
            for(const t of [u,v])solid.face4(at(t,low,0),at(t,high,0),at(t,high,-1.18),at(t,low,-1.18),
                wall,t===u?[nz,0,-nx]:[-nz,0,nx]);
            for(const y of [low,high])solid.face4(at(u,y,0),at(v,y,0),at(v,y,-1.18),at(u,y,-1.18),
                y===low?trim:dark,[0,y===low?1:-1,0]);
            for(const t of [u,v])box(t,.063,low,high,.014,.088,trim);
            box(mid,w+.12,low-.09,low,.09,.25,trim);
            box(mid,w-.05,high-.082,high-.026,-.48,.12,rgb('#ffe4bd'));
            box(mid,w-.08,1.14,1.19,-.81,.55,dark);
            for(let i=0;i<6;i++){
                const t=u+.18+i*.29;
                box(t,.18,1.19,1.41+(i%3)*.054,-.83,.21,i%2?red:trim);
                box(t,.19,1.29,1.37,-.83,.22,i%2?trim:red);
            }
            if(u===a)box(mid,w-.05,1.05,1.31,-.16,.19,glass);
        }
        for(const i of [0,1,2,3,4,5]){
            const y=.42+i*.405;
            for(const [u,v]of y<low?[[0,L]]:[[0,a],[e,L]])panel(u,v,y,y+.014,.012,shadeRgb(wall,.71),detail);
        }
        for(let i=1;i<=15;i++){
            const t=i*.413;
            panel(t,t+.012,y0,(t>a&&t<e)?low:2.52,.013,shadeRgb(wall,.74),detail);
        }
        box((b+c)/2,.72,1.13,2.43,.049,.092,red);
        for(let i=0;i<9;i++)box((b+c)/2,.47-i%3*.06,1.26+i*.116,1.287+i*.116,.101,.018,trim);
        box(L/2,L-.08,2.54,3.06,.14,.35,rgb('#be3632'),solid);
        box(L/2,L-.03,3.06,3.13,.15,.43,dark);
        return true;
    }
    if(side==='shop'){
        panel(0,L,y0,h,0,wall);
        const metal=rgb('#c8c4ba');
        for(const [u,v]of [[1.2,6.46],[7.1,9.18],[10.03,14.56]]){
            panel(u,v,.29,2.87,.024,metal);
            const n=Math.round((v-u)/1.04);
            for(let j=0;j<n;j++){
                const end=u+(j+1)*(v-u)/n;
                panel(end-(v-u)/n+.045,end-.045,.57,2.79,.038,glass);
            }
            box((u+v)/2,v-u,.23,.32,.066,.15,dark);
        }
        panel(15.4,L-.51,.25,2.82,.023,rgb('#999495'));
        for(let i=1;i<14;i++)panel(15.4,L-.51,.25+i*.18,.262+i*.18,.04,dark,detail);
        box(L/2,L-.25,2.94,3.08,.27,.62,dark);
        box(L/2,L-.28,3.36,3.75,.031,.08,metal);
        return true;
    }
    const paint=(side==='lane'||side==='corner')?rgb('#c99077'):side==='flank'?rgb('#e1ccbe'):wall;
    panel(0,L,y0,h,0,paint);
    panel(0,L,y0,.37,.016,shadeRgb(paint,.71),detail);
    if(side==='return'){
        box(L/2,L,h-.14,h,.042,.095,red);
        light(L*.57,.84,3.72,4.98);
    }else if(side==='lane'){
        light(L*.78,1.15,3.36,4.55);
        box(L*.49,L*.96,2.77,2.81,.041,.069,dark);
        box(L*.56,.072,.32,2.77,.036,.084,dark);
        box(L*.56,.29,1.16,1.4,.087,.16,trim);
        for(const y of [1.2,1.27,1.34])panel(L*.56-.098,L*.56+.098,y,y+.014,.177,dark,detail);
        box(L*.29,L*.58,2.92,3.019,.113,.25,rgb('#605c58'));
    }else if(side==='gate'||side==='corner'){
        const tint=rgb('#746962');
        panel(.13,L-.13,1.15,2.36,.019,glass);
        for(let i=.17;i<L-.15;i+=.21)box(i,.032,1.12,2.44,.061,.042,tint);
        for(const y of [1.11,2.37])box(L/2,L-.12,y,y+.06,.067,.059,tint);
        box(L/2,L-.12,2.49,2.94,.094,.22,rgb('#b13332'));
    }else if(side==='flank'){
        box(L/2,L,h-.15,h,.068,.15,rgb('#787575'));
        box(.25,.108,.34,h-.05,.072,.121,rgb('#787575'));
        panel(L-.83,L-.6,2.86,3.42,.021,dark);
    }else{
        box(L/2,L,h-.18,h,.049,.109,shadeRgb(paint,.79));
        if(side==='end')light(L*.5,.79,4.34,5.67);
    }
    return true;
}

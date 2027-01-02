// East of the May 2026 Grigore Alexandrescu worksite. Source matching,
// sample areas and estimates are in research/alexandrescu-site.md.
import { rgb } from './geobuild.js';
import { streetFrame } from './mosilor-yard.js';
import { roofFromFaces } from './dinamo-north.js';
import { triangulate } from './triangulate.js';

const plans={
    w1449310924:[6.5,[[164.3586,-417.8563],[165.6619,-408.7102],[164.4063,-408.5323],
        [165.7494,-399.0972],[172.4327,-400.0419],[169.7864,-418.6231]]],
    w1449310925:[13,[[171.5904,-417.9341],[175.7307,-383.1498],[181.1187,-383.7832],
        [180.7055,-387.295],[182.2472,-387.4728],[181.4366,-394.263],[179.0843,-393.9852],
        [178.8618,-395.8077],[180.4035,-395.9855],[179.6724,-402.1867],[182.0088,-402.4645],
        [181.5797,-406.0986],[178.679,-405.754],[178.3214,-408.7991],[179.434,-408.9324],[178.2658,-418.7231]]],
    w1449310926:[8.1,[[165.7096,-397.8081],[168.7136,-377.9933],[175.8181,-379.0713],[172.8221,-398.8861]]]
};
const timber='#544134',metal='#606368',dark='#303339',sill='#bbb4a8';

function light(f,x,y,w,h){
    f.panel(x,y,w,h,.041,timber);
    f.panel(x,y+.068,w-.119,h-.13,.051,dark);
    f.panel(x,y+h*.773,w,.052,.063,timber);
    f.box(x,y-.082,w+.177,.08,.165,.178,sill);
}
function side(mb,ring,k,h,tone){
    const f=streetFrame(mb,ring[k],ring[(k+1)%ring.length],.13,0,h);
    f.panel(f.w*.5,.13,f.w,h-.13,0,tone);
    f.panel(f.w*.5,.13,f.w,.27,.027,'#88847d');
    return f;
}
function closeRoof(roof,colliders,id,ring,h,faces,finish){
    for(const face of faces)roof.face3(...face,rgb(finish),[0,1,0]);
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const hw=(Math.max(...xs)-Math.min(...xs))/2,hd=(Math.max(...zs)-Math.min(...zs))/2;
    colliders.push({sourceId:id,x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),
        poly:ring,holes:[],minH:0,y0:0,y1:h,h,estimated:true,angle:0,roofHeightAt:roofFromFaces(faces,[],[],3.2).heightAt});
}
function flat(roof,colliders,id,ring,h){
    const {pts,tris}=triangulate(ring);
    const faces=tris.map(t=>t.map(i=>[pts[i][0],h,pts[i][1]]));
    closeRoof(roof,colliders,id,ring,h,faces,'#8a8986');
}
function blend(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t);}

// Sloping panels and inset rooflights follow the plane of the rendered roof.
function pitch(mb,roof,colliders,id,ring,y,rise,colour,rear){
    const [a,b,c,d]=ring.map(([x,z])=>[x,y,z]);
    const left=blend(a,d,.5),right=blend(b,c,.5);
    const u=blend(left,right,.132),v=blend(right,left,.135);
    u[1]+=rise;v[1]+=rise;
    const faces=[[a,b,u],[b,v,u],[b,c,v],[c,d,v],[d,u,v],[d,a,u]];
    closeRoof(roof,colliders,id,ring,y+rise,faces,colour);
    const point=(s,t,dy)=>{
        const p=blend(blend(a,b,s),blend(u,v,(s-.132)/.733),t);
        p[1]+=dy;return p;
    };
    function strip(s,t,w,h,dy,col){
        mb.face4(point(s,t,dy),point(s+w,t,dy),point(s+w,t+h,dy),point(s,t+h,dy),rgb(col),[0,1,0]);
    }
    for(let j=1;j<10;j++)strip(.14,j*.091,.72,.012,.012,rear?'#602f2a':'#392e2d');
    if(rear)strip(.369,.42,.186,.386,.034,'#457464');
    else for(const s of [.186,.359,.532,.731]){
        strip(s,.487,.051,.327,.04,metal);
        strip(s+.005,.519,.041,.258,.058,'#526c80');
    }
}

export function emitAlexandrescuCourt(b,c,collision,tone,tags){
    const id=b.sourceId,plan=plans[id];
    if(!plan||!tone||!b.reviewedHeight||b.h!==plan[0]||b.heightSourceCode===0||b.minH||b.skip||
        b.sourceColour||b.sourceRoofColour||b.assembly||b.overlapCut||b.holes?.length||b.passages?.length||
        b.ring?.length!==plan[1].length||b.roofProfile?.heightSource?.startsWith('OSM'))return 0;
    const [dx,dz]=b.ring[0][0]<0?[-1001.085,1789.2252]:[0,0];
    if(!plan[1].every(([x,z],i)=>Math.hypot(x+dx-b.ring[i][0],z+dz-b.ring[i][1])<.015))return 0;
    for(const t of [tags,b.roofProfile?.raw,b.roofProfile?.originalOSM]){
        if(t&&Object.keys(t).some(k=>/^(?:height|min_height|building:(?:levels|colour|material|part)|roof:)/.test(k)))return 0;
    }
    const {solid:mb,roof}=c,r=b.ring,start=mb.ic;
    if(id==='w1449310924'){
        const seam=blend(r[2],r[3],.332),end=blend(r[5],r[4],.66);
        const high=[...r.slice(0,3),seam,end,r[5]],low=[seam,r[3],r[4],end];
        for(let k=0;k<high.length;k++){
            const f=side(mb,high,k,6.5,'#baa992');
            f.band(f.w*.5,6.34,f.w,.16,.093,metal);
            if(k===0||k===2){
                for(const x of k===0?[2.4,5.4,8.1]:[1.53])for(const y of [1.1,4.12])light(f,x,y,.921,1.66);
            }
            if(k===0)for(const x of [3.72,6.49]){
                f.box(x,6.5,1.37,.112,-2.14,1.73,metal);
                f.box(x,6.612,1.121,.041,-2.248,1.51,'#494c51');
            }
        }
        flat(roof,collision,id,high,6.5);
        for(let k=0;k<3;k++){
            const f=side(mb,low,k,3.81,tone);
            f.band(f.w*.5,3.67,f.w,.137,.112,'#59403a');
            if(k===0)for(const x of [1.86,4.18])light(f,x,.944,.91,1.92);
        }
        pitch(mb,roof,collision,id,low,3.81,1.05,'#85463a',true);
    }else if(id==='w1449310925'){
        for(let k=0;k<r.length;k++){
            const f=side(mb,r,k,13,tone);
            f.band(f.w*.5,12.872,f.w,.128,.055,'#cdcbca');
            if(k===0)for(const x of [10.08,25.65])f.box(x,.31,.105,12.571,.122,.145,metal);
            if(k===8||k===14)for(const x of [1.4,f.w-1.51])for(let j=0;j<4;j++)light(f,x,1.1+3.04*j,1.19,1.46);
        }
        flat(roof,collision,id,r,13);
    }else{
        for(let k=0;k<r.length;k++){
            const f=side(mb,r,k,6.52,tone);
            f.band(f.w*.5,6.346,f.w,.173,.132,'#58463a');
            f.panel(f.w*.5,3.215,f.w,.085,.032,sill);
            if(k===0){
                for(const x of [1.19,3.23,5.4,7.57,9.64,12.11,14.26,16.42,18.59]){
                    const door=x===5.4||x===14.26;
                    light(f,x,.965,.892,1.788);
                    light(f,x,door?3.484:4.147,.934,door?2.26:1.597);
                    if(door){
                        f.box(x,3.293,1.86,.186,.587,.613,sill);
                        f.box(x,4.15,1.836,.057,.574,.058,dark);
                        for(let j=-4;j<=4;j++)f.panel(x+j*.21,3.446,.038,.716,.578,dark);
                    }
                }
                for(const x of [2.152,10.75,17.6])f.box(x,.35,.086,6,.125,.146,metal);
            }
            if(k===1)for(const y of [1.11,4.136])light(f,4.48,y,1.186,1.646);
        }
        pitch(mb,roof,collision,id,r,6.52,1.58,'#56423e',false);
    }
    return (mb.ic-start)/3;
}

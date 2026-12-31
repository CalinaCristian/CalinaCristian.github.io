// Freestanding belfry southwest of Sfântul Dumitru Poștă. See research/dumitru-bells.md.
import { LatheGeometry, Matrix4, MeshStandardMaterial, Vector2 } from '../../../vendor/three.module.min.js';
import { centroid, GeoBatch } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const id='w657423394', ring=[[-70.5,66.7],[-69.9,68.8],[-67.5,68.1],[-68.1,66]];
const iron='#343337', recess='#221c19';

// Start inside the crown and work down to the open mouth, then turn back
// over the struck rim to the shoulder. The clapper is visible from below.
function bell(batch,point,box,mount,r) {
    const y=mount-2.08*r;
    const profile=[[.05,1.34],[.39,1.32],[.47,1.21],[.52,.77],[.63,.4],[.91,.045],
        [.925,0],[1,0],[.983,.094],[.859,.23],[.864,.283],[.796,.32],
        [.704,.51],[.613,.85],[.564,1.265],[.51,1.405],[.36,1.47],[.05,1.48]];
    const shell=new LatheGeometry(profile.map(p=>new Vector2(...p)),16);
    const [x,z]=point(0,0);
    const matrix=new Matrix4().makeScale(r,r,r).setPosition(x,y,z);
    batch.add(shell,'bronze',matrix,(a,b,c,nx,ny,nz)=>{
        const t=(b-y)/r;
        if ((a-x)*nx+(c-z)*nz<0 || ny<-.75) return '#4b4131';
        if (t<.10 || t>.21 && t<.30 || t>1.39) return '#ead6b2';
        return t<.42 ? '#a59276' : '#c7b699';
    });
    shell.dispose();
    batch.cyl(x,y-.34*r,z,.067*r,1.97*r,iron,'paint',7);
    batch.sphere(x,y-.06*r,z,.147*r,.18*r,.147*r,'#59493d','bronze',8,5);
    // The dark circular relief faces the street on the southern side.
    const stem=(d)=>{const [u,v]=point(0,d*r);return [u,y+.92*r,v];};
    batch.rod(stem(.535),stem(.643),.245*r,'#ead5b0','bronze',12);
    batch.rod(stem(.64),stem(.663),.197*r,'#79654e','bronze',12);
    batch.cyl(x,y+1.46*r,z,.196*r,.48*r,iron,'paint',8);
    box(0,0,mount-.085,1.26,.17,.205,iron);
    box(0,0,mount+.085,1.33*r,.121,.17,'#4c4b4d');
    for(const sign of [-1,1]) {
        box(sign*.26*r,0,y+1.456*r,.037,mount+.226-y-1.456*r,.237,'#252328');
        box(sign*.556,0,mount-.132,.078,.264,.286,'#22252a');
    }
}

export function prepareDumitruBells(ctx) {
    if(ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id))return;
    const b=ctx.data.buildings.find(v=>v.id===id);
    if(!b || b.k!=='tower' || b.h!==12 || b.part || b.hasParts || b.holes?.length ||
        b.lv!=null || b.minH!=null || b.minLv!=null || b.roof || b.roofH!=null || b.roofTags ||
        b.estimatedHeight!=null || b.estimatedLevels!=null || b.estimatedRoof ||
        b.c || b.mat || b.rc || b.shop || b.amenity || JSON.stringify(b.poly)!==JSON.stringify(ring))return;
    ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const {bottom,datum}=sourceRecord(b,0,ctx.ground);
        const batch=new GeoBatch(), [cx,cz]=centroid(b.poly);
        const [[ax,az],[bx,bz]]=b.poly.slice(1,3);
        const yaw=Math.atan2(az-bz,bx-ax), c=Math.cos(yaw), s=Math.sin(yaw);
        const point=(u,d)=>[cx+u*c+d*s,cz-u*s+d*c];
        const box=(u,d,y,w,h,depth,col)=>{
            const [x,z]=point(u,d);
            batch.box(x,y,z,w,h,depth,col,'paint',yaw);
        };
        // Recessed dark channels separate the weathered panels. Three fins
        // per upright give the frame its stepped silhouette at an angle.
        const rust=spotWallColour(b) || '#704531';
        const skins=[rust,'#77472f','#69402f','#75442c',rust,'#773f27'];
        for(const sign of [-1,1]) {
            const column=(u,w,depth,top,count,offset)=>{
                box(sign*u,0,bottom,w-.038,datum+top-bottom-.018,depth-.033,recess);
                for(let k=0;k<count;k++) {
                    const low=k ? datum+top*k/count : bottom;
                    const high=datum+top*(k+1)/count;
                    box(sign*u,0,low,w,high-low-.022,depth,skins[(k+offset)%skins.length]);
                }
            };
            column(.844,.55,.56,11.92,12,sign===1?1:0);
            column(1.119,.192,.395,8.92,9,2);
            column(.81,.181,2.06,8.41,9,4);
            box(sign*.844,0,datum+11.88,.187,.12,.127,iron);
        }
        for(const [height,r] of [[10.28,.32],[8.94,.409],[7.42,.50]])
            bell(batch,point,box,datum+height,r);
        const group=batch.build('dumitru-bells',{matOverrides:{
            bronze:new MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.42})
        }});
        group.userData.source=id;
        ctx.add(group);
        ctx.colliders.push({...polyCollider(b.poly,bottom-30,datum+b.h),holes:[],source:id,sources:[id]});
        ctx.painter.poly(b.poly,COL.building,'none');
    };
}

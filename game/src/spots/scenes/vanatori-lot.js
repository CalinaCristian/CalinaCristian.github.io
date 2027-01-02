// Strada Vânători 13–15. Archive and survey limits in research/vanatori19.md.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping } from '../../../vendor/three.module.min.js';
import { GeoBatch, rng, polyBox } from '../kit.js';
import { footprintCoverage } from '../../building-parts.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { buildTrees } from '../osm.js';

const former='w198264174';
const sites={
    'buc-old-town':{road:[[-514.4,279],[-423.7,234.8]],
        ring:[[-458.3,266.5],[-453.6,264.6],[-454.6,261.8],[-453.4,259.7],[-450.6,258.6],[-449.3,259.3],[-446.9,264.6],[-443.9,272.2],[-461.4,280.3],[-467.8,266.9],[-464,264.8],[-461.7,264],[-460.2,264.2]],
        west:[[-464,281],[-472.5,262.7]]},
    'buc-parliament':{road:[[202.2,-159.9],[292.9,-204.1]],
        ring:[[258.3,-172.4],[263,-174.3],[262,-177.1],[263.3,-179.2],[266.1,-180.3],[267.3,-179.6],[269.7,-174.3],[272.8,-166.7],[255.2,-158.6],[248.9,-172],[252.6,-174.1],[254.9,-175],[256.4,-174.7]],
        west:[[252.6,-157.9],[244.2,-176.2]]},
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function prepareVanatori(ctx) {
    const d=ctx.data, site=sites[d.id];
    if(!site)return;
    const find=id=>d.buildings.find(b=>b.id===id);
    const old=find(former), west=find('w1474146132'), rear=find('w198264087'), east=find('w198264094');
    const road=d.ways.find(w=>w.id==='w250493574');
    if(!old||old.k!=='yes'||old.h!=null||old.lv!=null||old.minH!=null||old.minLv!=null||
        old.part||old.hasParts||old.holes?.length||old.c||old.mat||old.addr||old.name||old.amenity||
        old.shop||old.roof||old.roofTags||old.roofH!=null||old.estimatedHeight||old.estimatedLevels||
        !same(old.poly,site.ring)||!same(west?.poly.slice(4,6),site.west)||
        !same(rear?.poly.slice(3,5),site.ring.slice(7,9))||!same(east?.poly[0],site.ring[5])||
        !same(east?.poly.at(-1),site.ring[6])||road?.k!=='residential'||road.lanes!=='2'||road.width!=null||
        !same(road.pts.slice(1),site.road)||[old,west,east,rear].some(b=>ctx.skipBuildings.has(b.id)||
            ctx.retiredSourceIds?.has(b.id)))return;

    // Local u runs northeast along the street, v away from the road into the parcel.
    const [[x,z],[x1,z1]]=site.road, L=Math.hypot(x1-x,z1-z);
    const ux=(x1-x)/L,uz=(z1-z)/L;
    const point=(u,v)=>[x+ux*(56+u)-uz*v,z+uz*(56+u)+ux*v];
    const plot=[point(-11.1,5.9),point(7.15,5.9),point(7.15,10.7),...old.poly.slice(5,9),point(-11.35,23.8)];
    const bounds=polyBox(plot);
    for(const b of d.buildings){
        if(b===old||!b.poly?.length)continue;
        const p=polyBox(b.poly);
        if(p.x0>bounds.x1||p.x1<bounds.x0||p.z0>bounds.z1||p.z1<bounds.z0)continue;
        const c=footprintCoverage(plot,[b.poly]);
        if(c.area-c.uncovered>.001)return;
    }
    (ctx.retiredSourceIds??=new Set()).add(former);
    ctx.extras.mapBuildings=(ctx.extras.mapBuildings||d.buildings).filter(b=>b.id!==former);
    return ()=>{
        const b=new GeoBatch();
        const y=(u,v)=>ctx.ground.heightAt(...point(u,v));
        const pos=(u,v,h)=>{const [a,c]=point(u,v);return [a,y(u,v)+h,c];};
        const panel=(u,v,w,h,d,tone,base=0)=>b.box(...pos(u,v,base),w,h,d,tone,'metal',Math.atan2(-uz,ux));
        ctx.painter.poly(plot,'#79805b','grass');
        ctx.painter.poly([point(7.2,5.9),point(11.2,5.9),old.poly[5],point(7.2,10.7)],'#b8b4ab','slab');
        // Keep the garage approach free at the east end. Only fence sections
        // and cabinet collide, the old polygon is deliberately walkable.
        function fence(a,c) {
            const f=streetWall(b,a,c,0);
            const N=Math.ceil(f.span/.16), step=f.span/N;
            for(let i=0;i<N;i++) {
                const t=i*step, h=2.02+.028*Math.sin(t*1.7)+.02*Math.sin(t*5);
                const p=(s,d,H)=>{const [x,z]=f.point(t+s*step,d);return [x,ctx.ground.heightAt(x,z)+H,z];};
                for(const [s,d,e,r,tone] of [[0,0,.7,0,'#adbbc3'],[.7,0,.85,.033,'#8696a0'],[.85,.033,1,0,'#cfdbdd']]){
                    const q=[p(s,d,-.1),p(e,r,-.1),p(e,r,h),p(s,d,h)];
                    b.quad(...q,tone,'metal');
                    b.quad(...q.reverse(),'#849095','metal');
                }
            }
            const [ax,az]=a,[bx,bz]=c,ya=ctx.ground.heightAt(ax,az),yb=ctx.ground.heightAt(bx,bz);
            b.rod([ax,ya+2,az],[bx,yb+2,bz],.048,'#78858b','metal',5);
            ctx.collider({wall:true,ax,az,bx,bz,y0a:ya-.15,y0b:yb-.15,y1a:ya+2.05,y1b:yb+2.05});
        }
        fence(plot[1],point(-11.2,5.9));
        fence(plot[2],plot[1]);
        panel(6.64,5.97,.96,1.76,.44,'#cbc9bd');
        panel(6.64,5.73,.89,1.62,.052,'#ebe8df',.08);
        for(const u of [6.2,6.64,7.08])panel(u,5.69,.023,1.61,.027,'#6f7b79',.08);
        ctx.box(...point(6.64,5.97),.48,.235,Math.atan2(-uz,ux),{prop:true,h:1.76,y:y(6.64,5.97)});
        // The peripheral Old Town tile is beyond the street seeding cap.
        // Use the same local, seasonal tree group in both projections.
        const plants=[];
        for(const [u,v,s] of [[5.35,7.5,1.02],[3,8,.83],[.2,13,1.07],[-4.1,17,.8],[-6.3,9,.71]]){
            const [x,z]=point(u,v);
            plants.push({x,z,kind:'broad',s,sx:.65});
        }
        for(const [u,v] of [[5.6,8.4],[4.1,8],[1.6,10.6],[-5,17],[-6.5,12],[-4,14]]){
            const [x,z]=point(u,v);
            plants.push({x,z,kind:'shrub',s:1.38});
        }
        const trees=buildTrees(plants,ctx.ground,{seed:6044});
        trees.group.name='vanatori-trees';
        ctx.add(trees.group);
        ctx.crownMeshes.push(...trees.crowns);
        ctx.colliders.push(...trees.colliders);
        // The cached plan clips the shared ground floors on the eastern
        // return against the demolished building. Close both exposed edges.
        const rEast=sourceRecord(east,0,ctx.ground);
        for(const i of [8,9,10]){
            const f=streetWall(b,east.poly[(i+1)%east.poly.length],east.poly[i],rEast.datum);
            f.box(f.span/2,rEast.bottom-rEast.datum,f.span,8.85+rEast.datum-rEast.bottom,.09,.16,'#c1c1bb');
            if(i===9)continue;
            for(const h of [2,5.5])for(const s of [.24,.75]){
                f.box(s*f.span,h,1.24,1.68,.14,.08,'#645a54');
                f.panel(s*f.span,h+.1,1.04,1.48,.146,'#313940');
            }
        }
        // Back and west party walls, including areas clipped by the retired
        // neighbour in the cached solid. Follow each live roof's own eaves.
        for(const [host,i] of [[west,4],[rear,3]]){
            const r=sourceRecord(host,0,ctx.ground), H=r.profile.eavesM;
            const f=streetWall(b,host.poly[i],host.poly[i+1],r.datum,true), w=f.span;
            const p=(u,h)=>{const [x,z]=f.point(u,.048);return [x,r.datum+h,z];};
            const low=r.bottom-r.datum;
            b.quad(p(0,low),p(w,low),p(w,H),p(0,H),'#ffffff','brick',
                [0,0,w/3,0,w/3,(H-low)/3,0,(H-low)/3]);
            if(host===west){
                for(let j=1;j<=3;j++)f.box(w/2,H*j/4,w,.28,.09,.06,'#b3a290');
                for(let j=1;j<=4;j++)f.box(w*j/5,.1,.25,H-.12,.108,.078,'#bcae99');
                f.panel(w/2,0,w,1.55,.069,'#c9b9a5');
            } else {
                f.box(7.5,2.31,1.46,1.21,.082,.06,'#413936');
                f.box(7.5,3.53,1.9,.28,.148,.13,'#ad9d89');
            }
        }
        const group=b.build('vanatori-lot',{matOverrides:{brick:brickwork()}});
        group.userData.retiredId=former;
        ctx.add(group);
    };
}

function brickwork() {
    const random=rng(6045), pixels=new Uint8Array(256*256*4);
    for(let y=0;y<256;y++){
        let lum=.9;
        for(let x=0;x<256;x++){
            const u=(x+(y&8?8:0))%16, v=y%8;
            if(!u||!x)lum=random.range(.64,1.15);
            const mortar=u===0||v===0;
            const value=random.range(.75,1.15)*(mortar?1:lum);
            const base=mortar?[135,104,75]:[128,51,26];
            const i=(y*256+x)*4;
            for(let k=0;k<3;k++)pixels[i+k]=Math.round(base[k]*value);
            pixels[i+3]=255;
        }
    }
    const map=new DataTexture(pixels,256,256);
    map.wrapS=map.wrapT=RepeatWrapping;
    map.generateMipmaps=true;
    map.magFilter=LinearFilter;
    map.minFilter=LinearMipmapLinearFilter;
    map.needsUpdate=true;
    return new MeshStandardMaterial({map,roughness:.96});
}

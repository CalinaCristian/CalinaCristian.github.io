// Old Town and the Unirii drive share the same fitted elevations, but
// each uses its own source polygons and ground heights.
import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder, rgb } from '../../geobuild.js';
import { baratiaParts, baratiaRoof, church, eastFront, fitsEast } from '../../unirii-east.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const structures = [church,'w658582889','w658582890','w658582886','w1078908531'];
const counter = 'n1814904360';

function intact(ctx,b) {
    return b && !ctx.skipBuildings.has(b.id) && !ctx.retiredSourceIds?.has(b.id) &&
        !b.holes?.length && b.h==null && b.lv==null && b.minH==null && b.minLv==null &&
        !b.roof && !b.roofTags && b.roofH==null && !b.c && !b.mat && !b.rc &&
        fitsEast(b.id,b.poly,true) && spotWallColour(b);
}

export function prepareBaratia(ctx) {
    const list=ctx.data.buildings, byId=new Map(list.map(b=>[b.id,b]));
    const parts=baratiaParts.map(id=>byId.get(id));
    const grouped=parts.every(b=>intact(ctx,b) && b.k==='part' && b.part && !b.estimatedHeight);
    const keep=structures.map(id=>byId.get(id)).filter(b=>{
        if(!intact(ctx,b) || b.k!=='yes' || b.part)return false;
        if(b.id===church) return b.hasParts && grouped && !b.estimatedHeight &&
            replacedBuildingParts(list,new Set([church,...baratiaParts])).size===8;
        return !b.hasParts && b.estimatedHeight===({
            w658582889:4,w658582890:9.6,w658582886:4,w1078908531:3.9
        })[b.id] && replacedBuildingParts(list,new Set([b.id])).size===1;
    });
    if(!keep.length)return;
    for(const b of keep) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
        if(b.id===church)for(const id of baratiaParts)ctx.skipBuildings.add(id);
    }
    const tenant=ctx.data.pois?.find(p=>p.id===counter && p.shop==='bakery' && p.name==='Covrigi Calzi');
    let sign;
    return {
        build(){
            const mb=new MeshBuilder(), ids=[];
            for(const b of keep) {
                const {datum,bottom,profile}=sourceRecord(b,0,ctx.ground);
                const first=mb.vc;
                const cap=b.id===church ?
                    baratiaRoof(mb,mb,new Map(parts.map(p=>[p.id,p.poly])),bottom-datum) :
                    eastFront(b.id,b.poly,mb,mb,profile,rgb(spotWallColour(b)),bottom-datum);
                const bodies=b.id===church ? parts : [b];
                for(const [i,body] of bodies.entries()) {
                    const roof=cap.pieces?.[i] || cap;
                    const top=Math.max(...roof.faces.flat().map(p=>p[1]));
                    ctx.colliders.push({...polyCollider(body.poly,bottom-30,datum+top),
                        holes:[],source:body.id,sources:[body.id]});
                }
                for(const [i,t] of cap.faces.entries())mb.face3(...t,cap.colours?.[i]||rgb('#787573'),[0,1,0]);
                for(const [i,q] of cap.walls.entries())mb.face4(...q,rgb(spotWallColour(b)),cap.wallNormals[i]);
                for(let i=first;i<mb.vc;i++)mb.p[3*i+1]+=datum;
                ids.push(b.id);
                if(b.id===church)ids.push(...baratiaParts);
                if(cap.plaque && tenant) {
                    const q=cap.plaque;
                    sign={source:tenant.id,text:tenant.name,x:q.x,z:q.z,y:datum+q.centreY,
                        yaw:Math.atan2(q.nx,q.nz),w:q.width,h:q.height,bg:'#1b5b82',fg:'#ffffff',border:false};
                }
            }
            const mesh=new Mesh(mb.build(),new MeshStandardMaterial({vertexColors:true,roughness:.85}));
            mesh.name='baratia';
            mesh.userData.sourceIds=ids;
            mesh.receiveShadow=mesh.castShadow=true;
            ctx.add(mesh);
        },
        get sign(){return sign}
    };
}

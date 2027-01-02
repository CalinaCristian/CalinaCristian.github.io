// The church on Calea Victoriei 47, not the palace on Știrbei Vodă.
// All source dimensions and visual estimates are in research/cretulescu-church.md.
import { MeshStandardMaterial, DoubleSide } from '../../../vendor/three.module.min.js';
import { roofMesh } from '../../building-roofs.js';
import { GeoBatch, centroid, canvas, canvasTexture, rng, inPoly, distPolyline } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { pt } from './courts-detail.js';

// Exact guard on the original local extract. Keys are OSM way suffixes.
// height, minimum height, roof shape and rise, colour, material, ring in metres.
const plans={
    60553: [null,null,null,null,null,null,
        [[418.7,-128.2],[419.8,-128.3],[421.3,-128.6],[422.4,-128.8],[423.9,-129.1],[424.4,-129.2],[424.3,-130],
        [425,-131],[427.7,-131.4],[428.6,-130.8],[428.8,-130],[431.4,-130.4],[431.6,-129.4],[433,-129.7],
        [433.5,-130.6],[434.7,-131.8],[436.1,-132.5],[438,-132.8],[439.7,-132.5],[441.3,-131.5],[441.6,-131.1],
        [444,-131.6],[444.1,-131.3],[444.4,-131.3],[445.9,-131.1],[447.3,-130.4],[448.4,-129.3],[449.1,-128],
        [449.4,-126.4],[449.2,-124.9],[448.5,-123.5],[447.4,-122.4],[446,-121.7],[446,-121.4],[443.4,-120.8],
        [443.2,-120.4],[442.1,-119],[440.6,-118.1],[438.8,-117.7],[437.1,-117.9],[435.6,-118.7],[434.8,-119.4],
        [433.6,-119.2],[433.8,-117.8],[427.3,-116.7],[426.8,-116.6],[426.3,-116.5],[424.7,-116.2],[423.7,-116],
        [422.1,-115.7],[421,-115.5],[420.8,-116.5],[420.6,-117.9],[420.4,-118.8],[420.2,-120.2],[420,-121.2],
        [419.9,-121.9],[419.7,-122.6],[419.5,-123.6],[419.3,-124.9],[419.1,-125.8],[418.9,-127.2]]],
    60554: [14,7,"pyramidal",1,null,"brick",
        [[425.2,-126.5],[426.5,-119.6],[433.7,-121],[432.4,-127.8]]],
    60555: [20,7,"dome",3,null,"brick",
        [[430.2,-127],[427.5,-126.6],[426.1,-124.3],[426.6,-121.8],[428.7,-120.4],[431.2,-120.8],[432.9,-122.9],
        [432.4,-125.4]]],
    60556: [20,null,"dome",3,null,"brick",
        [[438.8,-128.7],[436.1,-128.2],[434.7,-126],[435.2,-123.5],[437.3,-122.1],[439.8,-122.5],[441.4,-124.5],
        [441,-127]]],
    60557: [14,null,"pyramidal",1,null,"brick",
        [[433.8,-128.4],[435.2,-121.2],[442.4,-122.5],[441.1,-129.6]]],
    60558: [1,null,null,null,null,null,
        [[424.4,-129.2],[423.9,-129.1],[422.4,-128.8],[421.3,-128.6],[419.8,-128.3],[418.7,-128.2],[418.9,-127.2],
        [419.1,-125.8],[419.3,-124.9],[419.5,-123.6],[419.7,-122.6],[420.1,-122.7],[420.4,-122.7],[420.8,-122.8],
        [420.9,-122.1],[421,-121.4],[420.7,-121.3],[420.3,-121.3],[420,-121.2],[420.1,-120.3],[420.4,-118.8],
        [420.6,-117.9],[420.8,-116.5],[421,-115.5],[422.1,-115.7],[423.7,-116],[424.7,-116.2],[426.3,-116.5],
        [426.8,-116.6],[426.8,-116.9],[426.7,-117.3],[426.6,-117.5],[425.7,-122.2],[426.3,-122.3],[426.1,-123.7],
        [425.5,-123.6],[424.6,-128.2],[424.5,-128.5],[424.5,-128.8]]],
    60561: [1,null,null,null,null,null,
        [[424.4,-129.2],[424.5,-128.8],[424.5,-128.5],[424.6,-128.2],[425.5,-123.6],[426.1,-123.7],[426.3,-122.3],
        [425.7,-122.2],[426.6,-117.5],[426.7,-117.3],[426.8,-116.9],[426.8,-116.6],[427.3,-116.7],[433.8,-117.8],
        [433.6,-119.2],[434.8,-119.4],[435.6,-118.7],[437.1,-117.9],[438.8,-117.7],[440.6,-118.1],[442.1,-119],
        [443.2,-120.4],[443.4,-120.8],[446,-121.4],[446,-121.7],[447.4,-122.4],[448.5,-123.5],[449.2,-124.9],
        [449.4,-126.4],[449.1,-128],[448.4,-129.3],[447.3,-130.4],[445.9,-131.1],[444.4,-131.3],[444.1,-131.3],
        [444,-131.6],[441.6,-131.1],[441.3,-131.5],[439.7,-132.5],[438,-132.8],[436.1,-132.5],[434.7,-131.8],
        [433.5,-130.6],[433,-129.7],[431.6,-129.4],[431.4,-130.4],[428.8,-130],[428.6,-130.8],[427.7,-131.4],
        [425,-131],[424.3,-130]]],
    60562: [1,null,null,null,null,null,
        [[424.4,-129.2],[423.9,-129.1],[422.4,-128.8],[421.3,-128.6],[419.8,-128.3],[418.7,-128.2],[418.9,-127.2],
        [419.1,-125.8],[419.3,-124.9],[419.5,-123.6],[419.7,-122.6],[420.1,-122.7],[420.4,-122.7],[420.8,-122.8],
        [420.6,-123.8],[420.3,-125.1],[420.2,-126],[419.9,-127.4],[421.5,-127.6],[422.6,-127.8],[424.1,-128.1],
        [424.6,-128.2],[424.5,-128.5],[424.5,-128.8]]],
    60564: [1,null,null,null,null,null,
        [[426.8,-116.6],[426.3,-116.5],[424.7,-116.2],[423.7,-116],[422.1,-115.7],[421,-115.5],[420.8,-116.5],
        [420.6,-117.9],[420.4,-118.8],[420.2,-120.2],[420,-121.2],[420.3,-121.3],[420.7,-121.3],[421,-121.4],
        [421.2,-120.4],[421.4,-119],[421.6,-118.1],[421.9,-116.7],[423.5,-117],[424.5,-117.2],[426.1,-117.4],
        [426.6,-117.5],[426.7,-117.3],[426.8,-116.9]]],
    60584: [7,1,null,null,null,"brick",
        [[424.4,-129.2],[424.5,-128.8],[424.5,-128.5],[424.6,-128.2],[425.5,-123.6],[426.1,-123.7],[426.3,-122.3],
        [425.7,-122.2],[426.6,-117.5],[426.7,-117.3],[426.8,-116.9],[426.8,-116.6],[427.3,-116.7],[433.8,-117.8],
        [433.6,-119.2],[434.8,-119.4],[435.6,-118.7],[437.1,-117.9],[438.8,-117.7],[440.6,-118.1],[442.1,-119],
        [443.2,-120.4],[443.4,-120.8],[446,-121.4],[446,-121.7],[447.4,-122.4],[448.5,-123.5],[449.2,-124.9],
        [449.4,-126.4],[449.1,-128],[448.4,-129.3],[447.3,-130.4],[445.9,-131.1],[444.4,-131.3],[444.1,-131.3],
        [444,-131.6],[441.6,-131.1],[441.3,-131.5],[439.7,-132.5],[438,-132.8],[436.1,-132.5],[434.7,-131.8],
        [433.5,-130.6],[433,-129.7],[431.6,-129.4],[431.4,-130.4],[428.8,-130],[428.6,-130.8],[427.7,-131.4],
        [425,-131],[424.3,-130]]],
    60585: [1.7,1,null,null,null,"brick",
        [[424.4,-129.2],[423.9,-129.1],[422.4,-128.8],[421.3,-128.6],[419.8,-128.3],[418.7,-128.2],[418.9,-127.2],
        [419.1,-125.8],[419.3,-124.9],[419.5,-123.6],[420.6,-123.8],[420.3,-125.1],[420.2,-126],[419.9,-127.4],
        [421.5,-127.6],[422.6,-127.8],[424.1,-128.1],[424.6,-128.2],[424.5,-128.5],[424.5,-128.8]]],
    60586: [1.7,1,null,null,null,"brick",
        [[426.8,-116.6],[426.3,-116.5],[424.7,-116.2],[423.7,-116],[422.1,-115.7],[421,-115.5],[420.8,-116.5],
        [420.6,-117.9],[420.4,-118.8],[420.2,-120.2],[420,-121.2],[420.3,-121.3],[420.7,-121.3],[421,-121.4],
        [421.2,-120.4],[421.4,-119],[421.6,-118.1],[421.9,-116.7],[423.5,-117],[424.5,-117.2],[426.1,-117.4],
        [426.6,-117.5],[426.7,-117.3],[426.8,-116.9]]],
    60587: [7,6,null,null,null,"brick",
        [[423.9,-129.1],[422.4,-128.8],[421.3,-128.6],[419.8,-128.3],[418.7,-128.2],[418.9,-127.2],[419.1,-125.8],
        [419.3,-124.9],[419.5,-123.6],[419.7,-122.6],[419.9,-121.9],[420.9,-122.1],[420.8,-122.8],[420.6,-123.8],
        [420.3,-125.1],[420.2,-126],[419.9,-127.4],[421.5,-127.6],[422.6,-127.8],[424.1,-128.1],[424.6,-128.2],
        [424.5,-128.5],[424.5,-128.8],[424.4,-129.2]]],
    60588: [7,6,null,null,null,"brick",
        [[426.8,-116.6],[426.3,-116.5],[424.7,-116.2],[423.7,-116],[422.1,-115.7],[421,-115.5],[420.8,-116.5],
        [420.6,-117.9],[420.4,-118.8],[420.2,-120.2],[420,-121.2],[419.9,-121.9],[420.9,-122.1],[421,-121.4],
        [421.2,-120.4],[421.4,-119],[421.6,-118.1],[421.9,-116.7],[423.5,-117],[424.5,-117.2],[426.1,-117.4],
        [426.6,-117.5],[426.7,-117.3],[426.8,-116.9]]],
    74051: [11,7,"hipped",2,null,"brick",
        [[424.4,-129.2],[423.9,-129.1],[421.3,-128.6],[418.7,-128.2],[419.7,-122.6],[420,-121.2],[421,-115.5],
        [426.8,-116.6],[427.3,-116.7],[433.8,-117.8],[433.6,-119.2],[434.8,-119.4],[435.6,-118.7],[437.1,-117.9],
        [438.8,-117.7],[440.6,-118.1],[442.1,-119],[443.2,-120.4],[443.4,-120.8],[446,-121.4],[446,-121.7],
        [447.4,-122.4],[448.5,-123.5],[449.2,-124.9],[449.4,-126.4],[449.1,-128],[448.4,-129.3],[447.3,-130.4],
        [445.9,-131.1],[444.4,-131.3],[444.1,-131.3],[444,-131.6],[441.6,-131.1],[441.3,-131.5],[439.7,-132.5],
        [438,-132.8],[436.1,-132.5],[434.7,-131.8],[433.5,-130.6],[433,-129.7],[431.6,-129.4],[431.4,-130.4],
        [428.8,-130],[428.6,-130.8],[427.7,-131.4],[425,-131],[424.3,-130]]],
    74921: [5,5,null,null,"#8b4513","wood",
        [[419.2,-127.9],[420.1,-122.7],[420.3,-121.3],[421.4,-116],[426.8,-116.9],[426.7,-117.3],[421.6,-116.4],
        [420.7,-121.3],[420.4,-122.7],[419.6,-127.6],[424.5,-128.5],[424.5,-128.8]]],
};
const prefix='w14767';
const way=n=>prefix+n;
const id=n=>way(60000+n);
const entrance=60558, nave=60584, shell=60553, roof=74051;
const codes=Object.keys(plans).map(Number);
// Shaft centres and plinth outlines from the smaller mapped parts absent
// from the extract, clockwise around the covered west entrance.
const posts=[
    [563,571,424.46,-128.68,[[423.87,-129.08],[424.05,-128.1],[424.59,-128.2],[425.07,-128.29],[424.89,-129.27],[424.4,-129.18]]],
    [580,572,421.99,-128.24,[[421.33,-128.62],[421.53,-127.64],[422.58,-127.83],[422.39,-128.81]]],
    [579,570,419.36,-127.75,[[418.73,-128.16],[418.9,-127.19],[419.95,-127.36],[419.76,-128.34]]],
    [581,574,419.73,-125.44,[[419.14,-125.83],[419.3,-124.89],[420.34,-125.07],[420.18,-126.01]]],
    [576,569,420.12,-123.2,[[419.55,-123.59],[419.72,-122.61],[420.07,-122.67],[420.41,-122.73],[420.75,-122.79],[420.57,-123.78]]],
    [577,568,420.58,-120.81,[[419.98,-121.21],[420.14,-120.33],[420.15,-120.24],[421.18,-120.43],[421.01,-121.4],[420.66,-121.33],[420.33,-121.28]]],
    [582,575,421.03,-118.42,[[420.41,-118.83],[420.6,-117.85],[421.63,-118.05],[421.44,-119.03]]],
    [578,567,421.47,-116.1,[[420.84,-116.51],[421.02,-115.52],[422.07,-115.71],[421.87,-116.7]]],
    [583,573,424.08,-116.59,[[423.49,-116.98],[423.66,-115.99],[424.7,-116.18],[424.52,-117.17]]],
    [565,566,426.69,-117.04,[[426.11,-117.44],[426.29,-116.47],[426.82,-116.57],[427.32,-116.65],[427.14,-117.63],[426.63,-117.54]]],
];
const step=[[419.72,-122.61],[419.85,-121.94],[419.98,-121.21],[420.33,-121.28],[420.66,-121.33],
    [421.01,-121.4],[420.87,-122.12],[420.75,-122.79],[420.41,-122.73],[420.07,-122.67]];
const wood='#593b2e', stone='#d2b892', dark='#37291f', terracotta='#99634c';

export function prepareCretulescuChurch(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const buildings=ctx.data.buildings, rows={};
    for(const n of codes){
        const b=buildings.find(v=>v.id===way(n));
        if(!b || !b.backdrop || ctx.skipBuildings.has(b.id) || b.shop || b.holes?.length ||
            b.lv!=null || b.minLv!=null || b.roofTags || b.estimatedHeight!=null || b.estimatedLevels!=null ||
            b.estimatedRoof || b.reviewedFloors!=null ||
            JSON.stringify([b.h,b.minH,b.roof,b.roofH,b.c,b.mat,b.poly])!==JSON.stringify(plans[n]))return;
        if(n===shell){
            if(b.k!=='church' || !b.hasParts || b.part || b.addr!=='47 Calea Victoriei' ||
                b.amenity!=='place_of_worship' || b.name!=='Biserica Ortodoxă "Crețulescu"')return;
        }else if(b.k!=='part' || !b.part || b.hasParts || b.amenity || b.name)return;
        rows[n]=b;
    }
    const parent=rows[shell];
    if(buildings.some(b=>!codes.some(n=>way(n)===b.id) && b.part && b.poly?.length &&
        b.poly.some(([x,z])=>x>418&&x<450&&z> -134&&z< -114) &&
        (inPoly(...centroid(b.poly),parent.poly) || b.id===id(559))))return;
    for(const n of codes)ctx.skipBuildings.add(way(n));
    ctx.exclude.push(parent.poly);
    return ()=>{
        // Keep mapped lamps. A synthetic road light intersects the northern porch moulding.
        const outline=parent.poly.concat([parent.poly[0]]);
        ctx.lampPoints=ctx.lampPoints.filter(p=>!p.rot || p.noPost ||
            distPolyline(p.x,p.z,outline).d>.5);
        const batch=new GeoBatch(), source=sourceRecord(parent,0,ctx.ground), y=source.datum;
        const tone=n=>spotWallColour(rows[n]);
        const q=n=>rows[n].poly;
        const p={batch,y,ctx,q,tone,rows};
        // Resolve solid masonry and walkable space separately. The old
        // parent prism sealed the entire porch from grade to 14 metres.
        batch.prism(q(60561),source.bottom,y+1.005,tone(60561),'paint');
        batch.prism(q(nave),y+1,y+7,tone(nave),'brick',{noTop:true});
        ctx.poly(q(nave),{source:way(nave),sources:[parent.id,way(nave),way(60561),way(roof)],
            y0:source.bottom-30,y1:y+11});
        batch.prism(q(roof),y+7,y+9,tone(roof),'brick');
        batch.flat(q(roof),y+7.018,wood,'tile');
        const profile=sourceRecord(rows[roof],0,ctx.ground).profile;
        for(const tri of roofMesh(q(roof),[],profile,triangulateSource).faces){
            const [a,b,c]=tri.map(([x,h,z])=>[x,h+y,z]);
            const uv=[a,b,c,a].flatMap(([x,,z])=>[x,z]);
            batch.quad(a,b,c,a,terracotta,'tile',uv);
        }
        porch(p,source.bottom);
        wallRelief(p);
        tower(p,60554,60555);
        tower(p,60557,60556);
        const group=batch.build('cretulescu-church',{matOverrides:{brick:surface(false),tile:surface(true)}});
        group.userData={sources:codes.map(way),y,posts,step};
        ctx.add(group);
    };
}

function surface(tile){
    const c=canvas(384,256),g=c.getContext('2d'), rand=rng(60553);
    g.fillStyle=tile?'#756157':'#ffe8cd';
    g.fillRect(0,0,384,256);
    for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
        const t=rand.range(209,255)|0;
        g.fillStyle='rgb('+t+','+(t-8)+','+(t-13)+')';
        g.fillRect(24*i+(j%2)*12,j*8,23,7);
    }
    const map=canvasTexture(c,{repeat:true,aniso:4});
    map.repeat.set(1/4.1,1/2.32);
    return new MeshStandardMaterial({map,vertexColors:true,roughness:.89,side:DoubleSide});
}

function porch({batch,ctx,q,y,tone},bottom){
    // Only the entrance floor is common to the two plinth solids. A
    // duplicate full extrusion would overlap their vertical stonework.
    batch.flat(q(entrance),y+1,tone(entrance),'paint');
    ctx.ground.addPoly(q(entrance),y+1,bottom);
    for(const [a,b,c] of [[60562,60585,60587],[60564,60586,60588]]){
        batch.prism(q(a),bottom-.01,y+1.036,tone(a),'paint');
        batch.prism(q(b),y+1.036,y+1.7,tone(b),'brick');
        batch.prism(q(c),y+6,y+7.001,tone(c),'brick');
        ctx.poly(q(b),{source:way(b),sources:[way(b),way(a)],y0:bottom-.3,y1:y+1.7});
    }
    const top=step[7],end=step[5],first=step[0],last=step[2];
    const at=(a,b,t)=>[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t];
    for(let i=0;i<5;i++){
        const low=i/5,high=(i+1)/5,h=y+(i+1)/5;
        const ring=[at(first,top,low),at(last,end,low),at(last,end,high),at(first,top,high)];
        batch.prism(ring,bottom,h,i%2?'#baa891':'#c6b8a8','paint');
        ctx.ground.addPoly(ring,h,bottom);
    }
    for(const [i,[shaft,pedestal,x,z,ring]] of posts.entries()){
        batch.prism(ring,y+1.7,y+2,stone,'paint');
        batch.cyl(x,y+2,z,.419,.19,stone,'paint',12,.73);
        batch.cyl(x,y+2.18,z,.29,2.51,stone,'paint',14,.81);
        batch.cyl(x,y+4.68,z,.247,.23,stone,'paint',12,1.64);
        batch.prism(ring,y+4.9,y+5.03,stone,'paint');
        ctx.poly(ring,{source:id(pedestal),sources:[id(shaft),id(pedestal)],y0:y+1.65,y1:y+5});
        if(i===0)continue;
        const [, ,u,v]=posts[i-1];
        const f=streetWall(batch,[u,v],[x,z],y);
        const centre=f.span/2,r=centre-.32,c=tone(i<=5?60587:60588);
        const arch=(j,d,t=0)=>{
            const a=Math.PI*j/12;
            return pt(f,centre-r*Math.cos(a),4.97+(.84+t)*Math.sin(a),d);
        };
        f.box(centre,4.95,f.span,.074,.05,.1,tone(74921));
        f.box(centre,5.005,f.span,.055,.23,.46,c);
        for(const a of [.157,f.span-.157])f.box(a,5,.34,1,.51,1.02,c);
        for(let j=0;j<12;j++){
            const a=arch(j,.51),b=arch(j+1,.51),d=arch(j,-.51),e=arch(j+1,-.51);
            const cap=([x,,z])=>[x,y+6.023,z];
            f.quad(a,b,cap(b),cap(a),c);
            f.quad(e,d,cap(d),cap(e),c);
            f.quad(b,a,d,e,'#663a2e');
            f.quad(arch(j,.54),arch(j+1,.54),arch(j+1,.54,.164),arch(j,.54,.164),j%2?'#b87352':'#d59871');
            f.quad(arch(j,.546,.164),arch(j+1,.546,.164),arch(j+1,.546,.218),arch(j,.546,.218),stone);
        }
    }
    const door=streetWall(batch,[425.48,-123.61],[425.74,-122.2],y);
    door.box(door.span/2,.99,door.span,3.01,.023,.64,'#8b4513');
    for(const x of [.34,1.05]){
        door.box(x,1.04,.675,2.88,.061,.05,wood);
        for(const level of [1.15,2.17])door.box(x,level,.49,.78,.08,.023,'#753d1c');
    }
    // Individual exterior stone courses on the paired raised plinths.
    for(const [a,b] of [[0,2],[2,4],[5,7],[7,9]]){
        const f=streetWall(batch,posts[a].slice(2,4),posts[b].slice(2,4),y);
        const x=f.span/2;
        const base=b<5?60562:60564;
        f.box(x,.78,f.span+1,.26,.605,.21,tone(base));
        f.box(x,1.015,f.span+1,.055,.649,.226,stone);
        f.box(x,1.492,f.span+1,.122,.608,.18,stone);
        for(let u=.36;u<f.span+.25;u+=.79)f.box(u,.024,.016,.743,.583,.176,'#776554');
        for(let u=-.45;u<f.span+.47;u+=.079)f.panel(u,1.528,.025,.065,.618,'#896a46');
    }
}

function wallRelief({batch,y,q}){
    const ring=q(roof);
    for(let i=0;i<ring.length;i++){
        const f=streetWall(batch,ring[i],ring[(i+1)%ring.length],y);
        const x=f.span/2;
        if(f.span<.15)continue;
        // Alternating brick, braided stone line and deep eaves continue
        // over both round apses and the open porch.
        for(const [h,size,d,col] of [[6.58,.13,.086,'#793f2d'],[6.72,.196,.166,stone],
            [6.94,.12,.093,dark],[8.75,.17,.29,wood],[8.92,.151,.48,dark]])
            f.box(x,h,f.span+.045,size,d,d+.045,col);
        if(f.span<.56)continue;
        const count=i===4?2:Math.max(1,Math.round(f.span/.91)), w=f.span/count;
        // The central relief above the steps occupies two blind bays.
        if(i===4){
            f.box(x,7.06,.16,1.38,.19,.206,'#834531');
            f.box(x,7.92,1.17,.143,.199,.215,'#864933');
        }
        for(let j=0;j<count;j++){
            const x=(j+.5)*w;
            if(i!==4 || j===0)f.box(x-w/2+.048,7.034,.085,1.31,.092,.111,'#ab7351');
            for(let n=0;n<6;n++){
                const p=(k,r)=>pt(f,x-Math.cos(Math.PI*k/6)*(.5*w-.019)*r,
                    8.32+Math.sin(Math.PI*k/6)*.394*r,.096);
                f.quad(p(n,.78),p(n+1,.78),p(n+1,1),p(n,1),n%2?'#7d4632':'#7b402e');
                f.quad(p(n,1),p(n+1,1),p(n+1,1.09),p(n,1.09),stone);
            }
        }
    }
    const outer=q(nave);
    for(let i=11;i<outer.length;i++){
        const f=streetWall(batch,outer[i],outer[(i+1)%outer.length],y);
        if(f.span<.42)continue;
        const n=Math.max(1,Math.round(f.span/1.72));
        f.box(f.span/2,.82,f.span+.041,.22,.183,.193,'#b19b87');
        for(let j=0;j<n;j++){
            const x=f.span*(j+.5)/n;
            f.box(f.span*j/n+.049,1.22,.093,5.15,.077,.093,'#b7764f');
            for(const a of [1.19,6.33])f.box(x,a,f.span/n,.091,.082,.087,'#8e573b');
            // North elevation in Jurcă's July 2015 photograph. A low
            // ventilation window, three larger grilles and a slit stair.
            if(i===48 && j===0){
                for(const h of [3.26,5.29,7.12,8.05])f.panel(x,h,.133,.61,.124,'#211b18');
            }
            if(i===35 && j===0){
                f.box(x,1.69,.53,1.31,.127,.14,'#b89c78');
                f.panel(x,1.79,.29,.98,.149,'#211b18');
            }
            if(!(i===12 && j%3===0 || [17,19,23,25,28,31,39,43].includes(i) || i===45 && j===1))continue;
            if(i===39 || i===45){
                f.box(x,7.005,.81,.852,.156,.17,'#c2a071');
                f.panel(x,7.092,.629,.674,.17,'#241f19');
                for(const d of [-.16,0,.16]){
                    f.panel(x+d,7.092,.025,.674,.174,'#93724b');
                    f.panel(x,7.401+d,.629,.024,.175,'#93724b');
                }
            }
            const w=Math.min(.86,f.span/n-.12);
            f.box(x,1.72,w,3.57,.114,.13,'#95704d');
            f.panel(x,1.89,w-.17,3.13,.133,'#221d1b');
            f.box(x,1.64,w+.136,.138,.197,.226,'#b79d7c');
            for(const delta of [-.19,0,.19])f.panel(x+w*delta,1.89,.023,3.13,.145,'#887457');
            for(const h of [2.46,4.31])f.panel(x,h,w-.16,.046,.148,'#836d55');
        }
    }
}

function tower({batch,y,q,tone},base,drum){
    const square=q(base),ring=q(drum), [cx,cz]=centroid(ring);
    batch.prism(square,y+9.02,y+13,tone(base),'brick');
    for(let i=0;i<4;i++){
        const a=square[i],b=square[(i+1)%4];
        const f=streetWall(batch,a,b,y);
        f.box(f.span/2,12.81,f.span+.7,.2,.39,.49,dark);
        for(const x of [.69,f.span-.69]){
            for(const s of [-.48,.48])f.box(x+s,10.8,.095,.737,.092,.11,'#935934');
            for(let k=0;k<8;k++){
                const p=(j,r)=>pt(f,x-r*Math.cos(Math.PI*j/8),11.52+r*Math.sin(Math.PI*j/8),.098);
                f.quad(p(k,.435),p(k+1,.435),p(k+1,.534),p(k,.534),'#935934');
            }
        }
        batch.quad(pt(f,-.4,13,.39),pt(f,f.span+.4,13,.39),[cx,y+14,cz],[cx,y+14,cz],terracotta,'tile');
    }
    batch.prism(ring,y+13,y+17,tone(drum),'brick');
    for(let i=0;i<8;i++){
        const a=ring[i],b=ring[(i+1)%8];
        const f=streetWall(batch,a,b,y),x=f.span*.5;
        f.panel(x,13.5,.35,2.78,.045,'#211c1a');
        f.box(x,14.76,.418,.074,.108,.109,stone);
        for(let row=0;row<3;row++){
            const r=.46+row*.202,d=.19-row*.045;
            for(const sign of [-1,1])f.box(x+sign*r,13.26,.161,2.71,d,d+.015,'#965638');
            for(let j=0;j<10;j++){
                const p=(k,r)=>pt(f,x-Math.cos(Math.PI*k/10)*r,15.96+Math.sin(Math.PI*k/10)*r,d);
                f.quad(p(j,r-.08),p(j+1,r-.08),p(j+1,r+.08),p(j,r+.08),tone(drum));
            }
        }
        f.box(x,16.93,f.span+.41,.17,.35,.39,wood);
        const p=(a,f,h)=>[cx+(a[0]-cx)*f,y+h,cz+(a[1]-cz)*f];
        for(const [r,h,R,H] of [[1.115,17.1,.886,17.35],[.886,17.35,.735,18.1],
            [.735,18.1,.49,18.84],[.49,18.84,.154,19.38],[.154,19.38,0,19.43]])
            batch.quad(p(a,r,h),p(b,r,h),p(b,R,H),p(a,R,H),terracotta,'tile');
    }
    const brass='#cfac61';
    batch.cyl(cx,y+19.33,cz,.061,.67,brass,'paint',8);
    batch.sphere(cx,y+19.68,cz,.172,.235,.172,brass,'paint',8,6);
    // The finial is attached above the mapped 20 m roof, like an antenna.
    batch.cyl(cx,y+19.96,cz,.049,1.24,brass,'paint',8);
    for(const h of [20.38,20.77]){
        batch.rod([cx,y+h,cz-.415],[cx,y+h,cz+.415],.043,brass,'paint',6);
        for(const sign of [-1,1])batch.sphere(cx,y+h,cz+.415*sign,.08,.08,.08,brass,'paint',6,4);
    }
}

// South side of Bd. Regina Elisabeta. See research/shared-centre.md.
// Keep the original OSM solids and expose just the photographed north edges.
import { GeoBatch } from '../kit.js';
import { Vector3 } from '../../../vendor/three.module.min.js';
import { signAtlas } from '../buc.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { SHARED_CENTRE } from '../shared-centre.js';
import { shopPane, shopPaneMaterial, shopSlot, streetTenant } from '../shop-pane.js';
import { SHAWARMA } from '../../shop-furniture.js';
import { poianaFinish, plaster, windowBay, at, air } from './poiana-finish.js';

const stone='#e0d2bc', shadow='#89796c', iron='#403936', chalk='#ece2d3', slate='#494748';
const fronts=[
    ['w1151081660',17,82.82,eforiePalace],
    ['w1151081661',1,12.2,ornament],
    ['w1151081662',1,14.6,arcade],
    ['w1151081663',1,14.1,terrace],
    ['w1151081664',6,9.6,pharmacy],
];

function band(f,y,h,d,c) {
    f.box(f.span/2,y,f.span-.012,h,d,d+.012,c);
}

// Cast iron across the projecting platforms, with returns to the wall.
function balcony(f,x,y,w,depth,stonework=false) {
    const ink=stonework?stone:iron;
    f.box(x,y-.14,w,.15,depth,depth+.01,shadow);
    f.box(x,y-.07,w+.03,.083,depth+.03,.16,stone);
    f.box(x,y+.831,w,.064,depth,.075,ink);
    f.panel(x,y+.14,w,.048,depth-.029,ink);
    const count=Math.ceil(w/.19);
    for(let i=0;i<=count;i++) {
        f.panel(x+(i/count-.5)*(w-.06),y+.012,stonework?.083:.033,.825,depth-.017,ink);
    }
    for(const s of [-1,1]) {
        const end=x+s*(w/2-.03);
        f.box(end,y,.061,.84,depth+.008,.073,ink);
        f.box(end,y+.83,.063,.064,depth-.062,depth-.12,ink);
    }
}

function surround(f,x,y,w,h,d,seed,trim=stone) {
    f.panel(x,y-.093,w+.38,h+.27,d+.006,shadow);
    f.panel(x,y-.05,w+.261,h+.172,d+.022,trim);
    windowBay(f,x,y,w,h,d+.046,2,seed,'#60514a');
    f.panel(x,y+h*.716,w,.063,d+.105,trim);
    if(d<.09)f.panel(x,y+h+.095,w+.52,.107,d+.155,trim);
    else f.box(x,y+h+.095,w+.52,.107,d+.203,d+.22,trim);
}

// Elliptical arch spandrels with a physical intrados and a narrow trim.
function arch(f,x,y,w,r,d,trim) {
    const step=Math.PI/14;
    const p=(i,t,q)=>at(f,x+(w/2+t)*Math.cos(i*step),y+(r+t)*Math.sin(i*step),q);
    for(let i=0;i<14;i++) {
        f.quad(p(i,0,d),p(i,.13,d),p(i+1,.13,d),p(i+1,0,d),trim);
        f.quad(p(i,0,.104),p(i,0,d),p(i+1,0,d),p(i+1,0,.104),shadow);
        const base=j=>at(f,x+w*.5*Math.cos(j*step),y-.012,.098);
        f.quad(p(i,0,.098),p(i+1,0,.098),base(i+1),base(i),slate);
    }
    f.box(x,y+r-.035,.24,.244,d+.037,d+.045,trim);
}

// The 2018 photos establish the openings. Use the current extract to
// assign a tenant, including its actual 3D room, and to spell its name.
export function storefront(f,x,w,n,tone,id) {
    const {ctx}=f, poi=id && ctx.data.pois.find(p=>p.id===id && streetTenant(p));
    const floor=ctx.ground.heightAt(...f.point(x,.44))-f.base+.12;
    f.box(x,f.bottom,w,3.6-f.bottom,.146,.17,tone);
    const step=(w-.37)/n;
    // Measure one opening for the entire tenant. The last pane may be
    // farther from the POI than the search radius for a standalone shop.
    const slot=poi?shopSlot([poi],...f.point(x,.187)):9;
    // Separate sales counters, shelves and display plinths for neighbouring
    // retail units. Keep just one cooking station in a multi-window grill.
    const plan=slot===SHAWARMA ? [SHAWARMA,12,13,6]
        : poi?.shop==='fashion_accessories' ? [14,16,15]
        : poi?.shop==='e-cigarette' ? [9,15,16,9] : null;
    for(let j=0;j<n;j++){
        const u=x+step*(j-(n-1)/2),[X,Z]=f.point(u,.187);
        shopPane(ctx,f.batch,X,f.base+floor,Z,f.yaw,step-.115,2.49,slot,plan?.[j]);
        f.panel(u,floor+2.52,step-.116,.29,.179,slate);
        if(j===n-1)f.box(u-step*.31,floor+.82,.038,.434,.278,.116,stone);
    }
    f.box(x,floor-.127,w,.126,.344,.39,shadow);
    if(!poi)return;
    (ctx.extras.fittedShopIds ??= new Set()).add(id);
    const [X,Z]=f.point(x,.319), bg=poi.shop==='pharmacy'?'#275849':'#34332c';
    f.box(x,3.03,w,.624,.293,.235,bg);
    f.signs.push({x:X,y:f.base+3.345,z:Z,yaw:f.yaw,w:w-.12,h:.536,source:id,text:poi.name,
        bg,fg:'#fff6e5',border:false});
}

function ornament(f) {
    const pitch=f.span/5, row=(f.top-4.38)/2;
    storefront(f,f.span*.568,f.span*.829,4,'#414238');
    windowBay(f,1,.11,1.37,2.93,.124,2,4,iron);
    band(f,3.67,.16,.24,stone);
    for(let i=0;i<5;i++){
        const x=(i+.5)*pitch;
        for(let j=0;j<2;j++){
            const y=4.05+row*j;
            surround(f,x,y,1.36,row*.676,.075,11*i+j,'#ccbda8');
            const apex=y+row*.676+.516;
            if(!j)for(const s of [-1,1]) {
                const tip=x+s*1.012, a=Math.min(tip,x), b=Math.max(tip,x);
                const left=apex-(s<0?.317:0), right=apex-(s>0?.317:0);
                f.quad(at(f,a,left-.147,.294),at(f,b,right-.147,.294),
                    at(f,b,right,.294),at(f,a,left,.294),chalk);
            }
        }
        if(i) {
            const u=x-.5*pitch;
            f.box(u,4.097,.307,f.top-4.61,.159,.174,'#b9ab9a');
            for(const y of [6.71,f.top-1.079])f.box(u,y,.493,.34,.28,.296,stone);
        }
        f.box(x,f.top-.587,.44,.253,.249,.256,stone);
        for(const s of [-1,1]) {
            const u=x+s*.426;
            f.panel(u,f.top-.55,.348,.108,.197,shadow);
            f.panel(u,f.top-.485,.274,.108,.208,stone);
        }
    }
    balcony(f,f.span*.5,3.888,f.span-.48,.964);
    balcony(f,f.span*.5,3.924+row,2.55,.763);
}

// Three high openings over six tiers. Model the smaller top level behind
// the projecting arch face. The attic stays within the cached roof.
function arcade(f) {
    const pitch=(f.span-.92)/3, step=(f.top-5.89)/6, w=pitch-.67;
    band(f,3.49,.65,.245,'#625d56');
    windowBay(f,1.976,.21,2.62,2.89,.146,2,4,iron);
    windowBay(f,5.38,.09,1.7,3.13,.158,2,3,iron);
    storefront(f,10.38,6.01,3,'#afa89d','n14099789801');
    for(let i=0;i<=3;i++) {
        const x=.46+i*pitch;
        f.box(x,4.12,.663,f.top-6.03,.859,.89,f.colour);
        f.panel(x,4.178,.515,f.top-6.14,.874,'#b3a38d');
        if(i===3)break;
        const u=x+pitch/2;
        f.panel(u,4.13,w+.015,f.top-7.329,.074,'#635c54');
        for(let j=0;j<6;j++){
            const y=4.198+j*step;
            windowBay(f,u,y+.12,w-.288,step*(j===5?.53:.701),.102,3,7*j+i,j%3===1?chalk:'#544e4b');
            if(j || !i)balcony(f,u,y+.012,w-.04,.823);
            if((j===1 && i>0) || (j===4 && !i) || (j===2 && i===1))air(f,u-.919,y+.161,.156);
        }
        arch(f,u,f.top-3.18,w,1.051,.873,'#c5b49d');
        windowBay(f,u,f.top-1.565,w+.42,1.244,.08,4,26+i,slate);
    }
    band(f,f.top-1.97,.141,.957,stone);
    band(f,f.top-1.86,.526,.523,'#aea799');
}

function terrace(f) {
    const pitch=f.span/5, rise=(f.top-4.56)/2;
    windowBay(f,1.43,.075,1.45,2.458,.102,2,3,iron);
    arch(f,1.43,2.51,1.579,.73,.229,shadow);
    storefront(f,5.61,5.35,2,'#807569');
    storefront(f,11.078,5.539,2,'#3c3634');
    band(f,3.71,.142,.317,shadow);
    for(let i=0;i<5;i++){
        const x=(i+.5)*pitch;
        if(!i)f.box(x,3.77,pitch-.04,f.top-3.82,.235,.258,'#c2b19b');
        for(let j=0;j<2;j++) surround(f,x,4.199+j*rise,1.18,rise*.735,i?.068:.247,3*i+j);
        if(i) f.box(x,3.76,.23,.298,.485,.504,stone);
    }
    balcony(f,f.span*.599,4.07,f.span*.758,.974);
    band(f,f.top-.46,.116,.239,shadow);
}

function pharmacy(f) {
    const pitch=f.span/5, rise=(f.top-4.11)/3;
    windowBay(f,1.019,.135,1.15,2.069,.115,2,4,iron);
    arch(f,1.019,2.18,1.264,.698,.201,shadow);
    storefront(f,5.552,6.808,3,'#88745f','n1814904474');
    for(let i=0;i<5;i++) {
        const x=(i+.5)*pitch;
        for(let j=0;j<3;j++) {
            const y=3.852+j*rise;
            surround(f,x,y,1.015,rise*(j===2?.54:.739),.081,i+j*5,'#c8b699');
            if(!j)f.panel(x,y-.274,.855,.14,.139,shadow);
        }
        f.box(x,f.top-.323,.213,.226,.279,.301,stone);
    }
    for(const y of [3.398,3.69+2*rise])band(f,y,.136,.234,stone);
    balcony(f,f.span*.5,3.744,2.21,.781);
    balcony(f,f.span*.5,3.744+rise,2.34,.753);
}

function eforiePalace(f) {
    const pitch=f.span/29, middle=f.span/2;
    band(f,3.774,.203,.37,shadow);
    band(f,10.287,.238,.495,stone);
    band(f,10.595,.126,.38,shadow);
    for(let i=0;i<29;i++) {
        const x=(i+.5)*pitch, end=i<3 || i>25, centre=Math.abs(i-14)<=1;
        const d=centre?.46:end?.237:.083;
        if(end||centre)f.box(x,3.989,pitch-.009,f.top-4,d,d+.02,'#d1bc9c');
        if(centre) {
            windowBay(f,x,.074,2.189,2.367,.215,2,i,'#324a40');
            arch(f,x,2.441,2.281,1.09,.464,stone);
            f.box(x-1.267,.05,.31,3.708,.435,.478,shadow);
            for(const s of [-1,1])f.box(x+s*1.13,4.112,.254,6.194,.755,.803,stone);
            f.box(x,10.386,pitch+.011,.452,.873,.891,stone);
            arch(f,x,12.327,1.937,.632,.651,stone);
        } else if(i%2===1 || i===28 || i===12) {
            const n=i===28 || i===12?1:2;
            const m=x-(n-1)*pitch/2;
            windowBay(f,m,.253,pitch*n-.693,2.734,.102,n*2,i,iron);
            f.panel(m,3.02,pitch*n-.465,.493,.178,i%3===1?'#867366':'#bdb4aa');
        }
        for(let j=0;j<2;j++){
            const y=4.484+j*3.16;
            surround(f,x,y,1.427,j?1.942:2.341,d,2*i+j,stone);
            if(!j && !end)f.panel(x,7.046,1.89,.152,d+.29,shadow);
        }
        const n=centre||end?1:2;
        for(let j=0;j<n;j++)
            windowBay(f,x+pitch*((j+.5)/n-.5),10.991,centre?1.9:pitch/n-.288,centre?1.366:f.top-11.451,d,2,i+j,stone);
        if(i){
            const u=x-pitch/2;
            f.box(u,4.034,.338,5.963,d+.109,d+.131,'#d3be9e');
            f.panel(u,9.693,.627,.417,d+.281,stone);
            f.panel(u,7.624,.263,1.373,d+.132,shadow);
            f.panel(u,7.712,.188,1.275,d+.145,stone);
            f.panel(u,10.071,.48,.125,d+.303,shadow);
        }
    }
    f.box(middle+pitch*1.5,.05,.31,3.708,.435,.478,shadow);
    for(const i of [1,8,14,20,27]) balcony(f,pitch*(i+.5),4.127,pitch*(i===14?3.14:i===1||i===27?1.21:2.99),1.04,true);
}

export function addElisabeta(ctx) {
    const volumes=ctx.extras.buildings?.geometryCache?.volumes;
    if(!volumes)return;
    const batch=new GeoBatch(), signs=[], ids=[];
    for(const [id,end,width,render] of fronts) {
        const b=ctx.data.buildings.find(b=>b.id===id), profile=SHARED_CENTRE[id];
        if(!b || ctx.skipBuildings.has(id) || b.c || b.mat || b.estimatedHeight!==profile.h ||
            b.reviewedFloors!==profile.floors || b.estimatedRoof!==profile.roofShape || !b.poly[end]) continue;
        const v=volumes.find(v=>v.source===id);
        if(!v || v.residual || Math.abs(v.roofTop-v.datum-profile.h)>.001 ||
            v.h-v.datum<profile.h*.72)continue;
        const f=streetWall(batch,b.poly[0],b.poly[end],v.datum,true);
        const colour=spotWallColour(b);
        if(!colour || Math.abs(f.span-width)>.17 || Math.cos(f.yaw)>-.99)continue;
        Object.assign(f,{batch,ctx,signs,colour,top:v.h-v.datum,bottom:v.minH-v.datum,ochre:render===arcade});
        plaster(f,f.span/2,f.bottom,f.span,f.top-f.bottom,.054);
        band(f,f.top-.168,.168,.551,stone);
        render(f);
        ids.push(id);
    }
    if(!ids.length)return;
    const group=batch.build('elisabeta-south',{castShadow:false,matOverrides:{
        finish:ctx.scene.getObjectByName('poiana-narciselor:finish')?.material ?? poianaFinish('elisabeta-masonry'),
        'pp-shop':shopPaneMaterial(),
    }});
    if(signs.length)group.add(signAtlas(signs,{name:'elisabeta-shops',night:.49}));
    group.userData.ids=ids;
    group.userData.noFloor=true;
    ctx.add(group);
    // Only the north faces have this relief. From behind the block,
    // skip the draw calls while keeping the original solids visible.
    const eye=new Vector3(), limit=ctx.data.buildings.find(b=>b.id===ids[0]).poly[0][1]+10;
    ctx.onUpdate((dt,s)=>{
        s.camera.getWorldPosition(eye);
        group.visible=eye.z<limit || eye.y>24;
    });
}

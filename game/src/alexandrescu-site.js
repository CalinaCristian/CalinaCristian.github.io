// Grigore Alexandrescu, May 2026. The two 2020 ways predate the works.
// See research/alexandrescu-site.md for the plan and temporary surfaces.
import { rgb } from './geobuild.js';
import { footprintCells } from './building-parts.js';
import { streetFrame } from './mosilor-yard.js';

const ward='w231445031',south='w559463174',north='w472067728';
// Anchor in the Romană projection. Floreasca has a slightly different
// east-west scale. All vertices are checked in the corresponding pack.
const anchors=[
    [[106.8546,-408.8657],[122.5736,-411.6885],[121.1352,-419.6567],[126.0544,-420.5346],
        [127.5166,-412.4664],[141.9403,-415.0669],[145.1747,-397.1747],[110.1128,-390.8624]],
    [[114.9843,-384.1278],[120.8332,-385.0279],[121.3895,-381.405],[148.0754,-385.5058],
        [147.2568,-390.7957],[157.9375,-392.4404],[159.2567,-383.8722],[155.8554,-383.3498],
        [156.2687,-380.6604],[116.4545,-374.5593]],
    [[95.2123,-427.8026],[100.3301,-428.7361],[99.2414,-434.7262],[110.1049,-436.7043],
        [109.0082,-442.7165],[147.3125,-449.6845],[151.0157,-429.4029],[122.9948,-424.3131],
        [123.718,-420.3457],[97.4454,-415.567]]
];
const grey='#bab6ac',cast='#a19c93',shade='#756f64',iron='#564439',beam='#a86e26';
const brick=['#bb754e','#bf7953','#ae6b4b','#c48359'];
const aisle=[17.5,25.45],first=4.76,lift=3.93,thick=.32;
const cap=storey=>first+(storey-1)*lift;
// Bounds [west, north, east, south, decks]. The western pour is a
// floor below the top slab, which steps in at the rear stair.
const blocks=[[-20,5,-10,35.4,4],[-10,5,5,17.5,4],[-10,17.5,5,35.4,5],
    [5,5,11,35.4,5],[11,-6,46.5,35.4,5]];
const cranes=[
    {x:1,z:-2,h:37,angle:2.59,span:49,paint:'#148168'},
    {x:51,z:14,h:30,angle:-2.24,span:43,paint:'#da8e19'}
];

function sameSource(b,expected,levels,dx,dz,tags){
    if(!b || b.type!=='hospital'||b.skip||b.minH||b.holes?.length||b.passages?.length||
        b.overlapCut||b.assembly||b.sourceColour||b.sourceRoofColour||b.reviewedHeight||
        b.levels!==levels||Math.abs(b.h-levels*3.2)>.001||b.ring?.length!==expected.length||
        b.roofProfile?.heightSource!=='OSM building:levels estimate')return false;
    for(const t of [tags,b.roofProfile.raw,b.roofProfile.originalOSM]){
        if(t && Object.keys(t).some(k=>k==='building:levels'?Number(t[k])!==levels:
            /^(?:height|min_height|building:(?:min_level|colour|material|part)|roof:|construction|demolished)/.test(k)))return false;
    }
    return expected.every(([x,z],i)=>Math.hypot(x+dx-b.ring[i][0],z+dz-b.ring[i][1])<.023);
}

export function alexandrescuSite(records,data,district,polyOnRibbon){
    if(district!=='floreasca'&&district!=='romana')return null;
    const rows=[ward,south,north].map(id=>records.find(b=>b.sourceId===id));
    const [dx,dz]=district==='romana'?[0,0]:[-1001.068,1789.2252];
    if(!rows.every((b,j)=>sameSource(b,anchors[j],j===0?1:6,dx,dz,data.buildingSourceTags?.[b?.sourceId])))return null;
    const [x,z]=rows[0].ring[0], angle=Math.atan2(z-rows[0].ring[5][1],rows[0].ring[5][0]-x);
    const u=Math.cos(angle),v=Math.sin(angle);
    const pt=(a,d)=>[x+u*a+v*d,z-v*a+u*d];
    const rect=(a,b,c,d)=>[pt(a,b),pt(a,d),pt(c,d),pt(c,b)];
    const replaced=new Set(rows.slice(0,2));
    const obstacles=[];
    for(const b of records){
        if(!b.ring?.length||replaced.has(b)||b.x1<x-30||b.x0>x+60||b.z1<z-20||b.z0>z+42)continue;
        obstacles.push(b.ring);
    }
    // The Romană pack still has a public driveway ending within the site.
    // Keep the car route open only while it exists. A changed route or a
    // new conflicting footprint aborts the substitution.
    const drive=Object.values(data.roadSourceGeometry||{}).find(r=>r.sourceId==='w813353249');
    if(drive && (drive.nodeIds?.join(',')!=='3583959270,3583963644'||drive.tags?.service!=='driveway'))return null;
    const colliders=[];
    function add(poly,h,minH=0){
        if(!minH && polyOnRibbon(poly))return false;
        const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
        const hw=(Math.max(...xs)-Math.min(...xs))*.5,hd=(Math.max(...zs)-Math.min(...zs))*.5;
        colliders.push({x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),
            angle:0,poly,holes:[],h,minH,y0:minH,y1:h,estimated:true});
        return true;
    }
    for(const [a,b,c,d,floors] of blocks){
        if(footprintCells(rect(a,b,c,d),obstacles).some(cell=>cell.covered.length))return null;
        const cuts=[b,...(drive?aisle.filter(t=>t>b&&t<d):[]),d];
        for(let i=1;i<cuts.length;i++){
            const lo=cuts[i-1],hi=cuts[i];
            const liftOff=drive&&lo>=aisle[0]&&hi<=aisle[1];
            if(!add(rect(a,lo,c,hi),cap(floors),liftOff?first-thick:0))return null;
        }
    }
    for(const {x,z,h} of cranes){
        const base=rect(x-1.52,z-1.52,x+1.52,z+1.52);
        if(footprintCells(base,obstacles).some(cell=>cell.covered.length)||!add(base,h))return null;
    }
    return {pt,angle,drive:!!drive,replaced,colliders,c:pt(12,15)};
}

// A bay is backed by a shadowed interior and has real slab edges, masonry
// returns and exposed reinforced concrete. No shop or window textures.
function elevation(mb,site,a,b,n,storeys,outer=false,offset=0,skipGround=false){
    const f=streetFrame(mb,site.pt(...a),site.pt(...b),.13,0,cap(storeys));
    const {panel,box,w,line}=f,span=w/n;
    panel(w*.5,skipGround?first:.05,w,cap(storeys)-(skipGround?first:.05),-1.74,'#302d2c');
    for(let i=0;i<n;i++){
        const x=(i+.5)*span,bay=offset+i;
        for(let j=skipGround?1:0;j<storeys;j++){
            const y=j?cap(j):.11,h=cap(j+1)-thick-y;
            const clay=brick[(3*bay+j)%4];
            if(i===0)box(.25,y,.5,h,.05,1.95,cast);
            box((i+1)*span-.25,y,.5,h,.05,1.95,(i+j)%3?grey:cast);
            if(j===4){
                // Deck shoring and the ends of timber formwork joists.
                for(let t=0;t<8;t++){
                    const s=i*span+.61+t*(span-1.22)/7;
                    panel(s,y,.080,h,-.175,'#817f78');
                    panel(s,y+h-.179,.139,.171,.453,beam);
                    f.surface(f.p(s-.069,y+h-.179,.453),f.p(s+.069,y+h-.179,.453),
                        f.p(s+.069,y+h-.179,-.31),f.p(s-.069,y+h-.179,-.31),beam,0,-1,0);
                }
                line(x-span*.39,y+.12,x+span*.39,y+h-.17,.085,-.125,shade);
                continue;
            }
            if(j<2||j===2&&(bay<4||bay===6)||!outer&&j===3&&bay%3===2){
                const width=span-1.02;
                box(x,y,width,.926,-.091,.32,clay);
                box(x,y+h-.357,width,.357,-.09,.322,clay);
                for(const sign of [-1,1])box(x+sign*(width/2-.463),y+.926,.926,h-1.283,-.092,.31,clay);
                if(bay%3!==1)box(x,y+.926,.289,h-1.283,-.092,.31,cast);
                for(const v of [.234,.468,.704])panel(x,y+v,width,.023,-.075,'#d9a986');
            }else{
                // Scaffolding, guard rails and partially laid courses.
                if((bay+j)%3)box(x,y,span-1.02,.481,-.09,.3,clay);
                panel(x,y+1.13,span-.97,.066,.01,iron);
                panel(x,y+.68,span-.97,.047,.017,iron);
                line(x-span*.39,y+.05,x+span*.39,y+1.147,.041,.024,iron);
                if(j===2&&bay%2===1)box(x+.82,y+.49,1.16,.86,-.1,.337,clay);
            }
        }
    }
}

function crane(mb,site,{x,z,h,angle,span,paint}){
    const [cx,cz]=site.pt(x,z);
    const boom=site.angle-angle;
    mb.box(cx,0,cz,3.04,1.04,3.04,site.angle,rgb(cast));
    const p=(u,v)=>[cx+Math.cos(boom)*u+Math.sin(boom)*v,cz-Math.sin(boom)*u+Math.cos(boom)*v];
    const block=(u,y,v,w,H,d,c)=>{const [X,Z]=p(u,v);mb.box(X,y,Z,w,H,d,boom,rgb(c));};
    for(const a of [-.84,.84])for(const d of [-.84,.84])block(a,1,d,.152,h-1,.152,paint);
    for(let j=0;j<4;j++){
        const endpoints=[[1,-1],[1,1],[-1,1],[-1,-1]];
        const side=i=>p(...endpoints[i%4].map(n=>n*.84));
        const f=streetFrame(mb,side(j),side(j+1),1,0,h);
        const steps=Math.round((h-1)/2.123),step=(h-1)/steps;
        for(let i=0;i<steps;i++){
            const y=1+i*step;
            f.panel(.84,y,1.68,.09,0,paint);
            f.line(i%2?0:1.68,y,i%2?1.68:0,y+step,.108,.01,paint);
        }
    }
    block(0,h-.85,0,2.87,.75,2.82,paint);
    block(1.11,h-.12,1.14,1.76,1.93,1.16,'#c7cbc2');
    block(1.17,h+.53,1.14,1.73,1.057,1.23,'#364746');
    block(-9,h-.22,0,4.09,2.35,1.93,'#87887e');
    for(const sign of [-1,1]){
        block((span-11)/2,h,sign*.724,span+11,.156,.158,paint);
        const start=sign>0?-11:span,end=sign>0?span:-11;
        const f=streetFrame(mb,p(start,.71*sign),p(end,.71*sign),0,0,h+1.6);
        const n=Math.ceil(f.w/1.77);
        for(let i=0;i<n;i++)f.line(i*f.w/n,h+(i%2?1.36:.12),(i+1)*f.w/n,h+(i%2?.12:1.36),.11,0,paint);
    }
    block((span-11)/2,h+1.32,0,span+11,.18,.23,paint);
    block(span*.69,h-5.78,0,.045,5.86,.045,iron);
    block(span*.69,h-6.14,0,.46,.5,.33,beam);
}

export function drawAlexandrescuSite(mb,site,collision){
    const start=mb.ic;
    function cube(x,y,z,w,h,d,c){
        const [X,Z]=site.pt(x,z);
        mb.box(X,y,Z,w,h,d,site.angle,rgb(c));
    }
    for(const [a,b,c,d,n] of blocks){
        for(let j=1;j<=n;j++)cube((a+c)/2,cap(j)-thick,(b+d)/2,c-a,thick,d-b,j===n?grey:cast);
    }
    const side=(...args)=>elevation(mb,site,...args);
    side([-20,35.4],[-10,35.4],1,4,true);
    side([-10,35.4],[46.5,35.4],7,5,true,1);
    side([46.5,-6],[11,-6],5,5);
    side([11,5],[5,5],1,5);
    side([5,5],[-20,5],4,4);
    side([11,-6],[11,5],2,5);
    for(const [a,b,c,n] of [[5,17.5,25.45,4],[-6,17.5,25.45,5]]){
        const x=n===4?-20:46.5;
        for(const [lo,hi,cells] of [[a,b,n===4?2:3],[b,c,1],[c,35.4,1]]){
            const top=[x,lo],bottom=[x,hi];
            side(n===4?top:bottom,n===4?bottom:top,cells,n,false,4,site.drive&&lo===b);
        }
    }
    if(site.drive){
        // The top slab of the driveway is shared with the first floor.
        for(const [z,sign] of [[aisle[0],-1],[aisle[1],1]]){
            cube(13.25,0,z+sign*.114,66.50,first-thick,.228,shade);
            for(let i=0;i<9;i++)cube(-19.5+i*8.17,0,z-sign*.109,.47,first-thick,.24,cast);
        }
    }
    // Close the three step faces over the lower western deck.
    cube(-9.87,cap(4),26.45,.26,lift-thick,17.9,cast);
    cube(-2.5,cap(4),17.63,15,lift-thick,.26,cast);
    cube(5.13,cap(4),11.25,.26,lift-thick,12.5,cast);
    for(const x of [-18,-11,-4,3])for(const z of [6.3,14.23])
        cube(x,cap(4),z,.685,2.114,.681,cast);
    // Boarded northeast pour, exposed bars, pallets and timber stocks.
    const deck=cap(5);
    for(let j=0;j<5;j++){
        cube(28.73,deck,-4.049+j*4,35.30,.067,3.979,j%2===0?'#9c7951':'#ab885f');
        cube(28.73,deck+.067,-4.049+j*4,35.31,.084,.125,iron);
    }
    for(let i=0;i<7;i++)cube(12+i*5.6,deck+.069,4.01,.097,.113,19.64,iron);
    for(const [u,v,n] of [[-4,29,3],[8,16,4],[17,26,2],[31,19,5],[42,31,1]]){
        cube(u,deck,v,2.78,.332,1.92,beam);
        for(let j=0;j<n;j++)cube(u,deck+.332+j*.151,v,2.34,.151,1.68,j%2?'#983832':'#d6cfc2');
        cube(u-1,deck,v-2.7,6+n,.357,.44,iron);
    }
    // Southeast corner core, working platform and roof reinforcement.
    cube(45.07,.12,34.13,3.11,deck-.12,2.84,cast);
    cube(17.3,cap(2),35.92,56.45,.143,1.11,'#907662');
    cube(17.3,cap(2)+1.18,36.41,56.45,.07,.076,iron);
    for(let i=0;i<17;i++)cube(-10+i*3.43,cap(2),36.42,.067,1.31,.069,iron);
    for(const [x,z] of [[-8,33],[5,33],[13,32],[41,25],[29,22],[9,7],[25,1]]){
        for(let j=0;j<8;j++)cube(x+j*.259,deck,z,.05,1.239,.05,iron);
        for(let j=0;j<3;j++)cube(x+.91,deck+j*.4+.27,z,1.98,.053,.065,iron);
    }
    cube(-4,cap(4),10,5,1.9,4.183,cast);
    cube(-4,cap(4)+1.9,10,4.75,.081,3.88,shade);
    for(const spec of cranes)crane(mb,site,spec);
    collision.push(...site.colliders);
    return (mb.ic-start)/3;
}

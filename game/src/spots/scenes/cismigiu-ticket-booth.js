// Historical appearance of the hut at the landing. The source does not
// describe the present paint finish. See research/cismigiu-ticket-booth.md.
import { GeoBatch,centroid } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { signAtlas } from '../buc.js';
import { polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const id='w197638023';
const ring=[[-17.9,112.4],[-19.9,108.5],[-16.1,106.6],[-14.1,110.4]];
const trim='#18492e', edge='#514037', oak='#8b6549', dark='#302a24', ivory='#f0e6ca';

export function prepareTicketBooth(ctx) {
    if(ctx.data.id!=='cismigiu'||ctx.skipBuildings.has(id)||ctx.retiredSourceIds?.has(id))return;
    const b=ctx.data.buildings.find(v=>v.id===id);
    if(!b || b.k!=='yes' || b.amenity!=='boat_rental' || b.shop || b.name ||
        b.part || b.hasParts || b.holes?.length || b.h!=null || b.lv!=null ||
        b.minH!=null || b.minLv!=null || b.estimatedHeight!=null || b.estimatedLevels!=null ||
        b.roof || b.roofH!=null || b.roofTags || b.rc || b.estimatedRoof || b.mat || b.c ||
        b.poly?.length!==4 || ring.some(([x,z],i)=>b.poly[i][0]!==x || b.poly[i][1]!==z) ||
        !spotWallColour(b))return;
    ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const {datum:y,bottom}=sourceRecord(b,0,ctx.ground);
        const [cx,cz]=centroid(b.poly);
        const scale=k=>b.poly.map(([x,z])=>[cx+k*(x-cx),cz+k*(z-cz)]);
        const batch=new GeoBatch(), colour=spotWallColour(b);
        batch.prism(b.poly,bottom,y+.135,'#928976','paint');
        batch.prism(b.poly,y+.135,y+1.01,colour,'paint');
        batch.prism(b.poly,y+2.07,y+2.69,colour,'paint',{bottom:true});
        batch.prism(scale(1.14),y+2.69,y+2.855,edge,'paint',{bottom:true});
        batch.prism(scale(1.156),y+2.855,y+2.972,trim,'paint',{bottom:true});
        const [sw,nw,ne,se]=b.poly;
        const wall=(p,q)=>streetWall(batch,p,q,y);
        const lake=wall(se,ne), landing=wall(ne,nw), back=wall(nw,sw), south=wall(sw,se);
        for(const f of [lake,landing,back,south]) {
            const solid=f===back || f===lake;
            if(solid)f.box(f.span/2,1.01,f.span,1.06,0,.11,colour);
            for(const x of [.027,f.span-.027])f.box(x,.13,.079,2.56,.054,.075,trim);
            f.box(f.span/2,.135,f.span,.12,.029,.042,trim);
            f.box(f.span/2,2.51,f.span,.085,.041,.056,trim);
            // Pressed seams on the sheet-metal sides.
            for(let i=1;i<20;i++) {
                const x=i*f.span/20;
                if(solid || Math.abs(x-f.span/2)>1.31)f.box(x,.255,.019,2.251,.013,.018,'#23643f');
                else if(f===landing)f.box(x,.255,.019,.731,.013,.018,'#23643f');
            }
        }
        for(let i=0;i<21;i++)lake.box((i-.55)*lake.span/20,2.97,.032,.03,.29,4.87,'#396247');
        // The two service windows share a shelf. Each recess has a
        // separate frame, return walls and an inset counter.
        const centre=landing.span/2;
        const flank=centre-1.25;
        for(const x of [flank/2,landing.span-flank/2])landing.box(x,1.01,flank,1.06,0,.16,colour);
        landing.box(centre,1.01,.61,1.06,0,.16,colour);
        landing.box(centre,1.78,2.5,.29,0,.16,colour);
        landing.box(centre,.14,3.87,2.4,-1.67,.095,dark);
        for(const x of [centre-.77,centre+.77]) {
            for(const side of [-1,1])landing.box(x+side*.485,.99,.082,.87,.155,.33,edge);
            landing.box(x,1.77,1.04,.096,.165,.173,oak);
            landing.box(x,1.01,.91,.04,0,.75,oak);
            landing.box(x,1.05,.22,.052,-.14,.18,ivory);
            landing.box(x+.24,1.05,.19,.112,-.41,.21,edge);
            landing.box(x,1.4,.28,.21,-1.64,.045,ivory);
            for(let i=0;i<3;i++)landing.panel(x,1.45+i*.05,.21,.013,-1.637,edge);
            for(let i=0;i<4;i++)landing.box(x,1.87+i*.084,.97,.079,.104,.09,i%2?oak:'#805b40');
        }
        landing.box(centre,.978,2.97,.074,.32,.336,oak);
        landing.box(centre,2.22,2.62,.39,.095,.102,trim);
        for(const x of [centre-1.31,centre+1.31])landing.box(x,.63,.069,.351,.223,.21,trim);
        // The small adjoining shop occupies the opposite face, keeping
        // the mapped path and the boatman's boarding point free.
        const u=south.span/2;
        for(const x of [(u-1.14)/2,south.span-(u-1.14)/2])south.box(x,1.01,u-1.14,1.06,0,.16,colour);
        for(let i=0;i<14;i++) {
            const y0=.283+i*.155, shade=i%2?'#77573c':oak;
            if(i<5 || i>=12)south.box(u,y0,3.16,.147,.079,.09,shade);
            else for(const x of [u-1.37,u+1.37])south.box(x,y0,.42,.147,.079,.09,shade);
        }
        south.box(u,.97,2.5,.084,.33,.79,oak);
        south.box(u,2.075,2.5,.091,.241,.2,edge);
        for(const x of [u-1.16,u+1.16])south.box(x,1,.096,1.12,.216,.395,edge);
        south.box(u,1.46,2.59,.054,-.67,.39,oak);
        for(let i=0;i<7;i++) {
            const x=u-.89+i*.29;
            south.box(x,1.054,.19,.24,.18,.085,i%2?'#914636':'#a78851');
            south.panel(x,1.143,.163,.073,.19,ivory);
            south.box(x,1.514,.13,.27,-.73,.146,i%2?ivory:'#ae895c');
            south.box(x,1.784,.089,.077,-.75,.09,i%2?ivory:'#ae895c');
        }
        back.box(1.36,.14,1.04,2.12,.06,.07,trim);
        back.box(1.36,.14,.91,2.06,.083,.038,colour);
        back.box(1.71,1.03,.141,.04,.128,.074,ivory);
        const group=batch.build('cismigiu-ticket-booth');
        if(typeof document!=='undefined') {
            const [x,z]=landing.point(centre,.109);
            group.add(signAtlas([{source:id,x,z,y:y+2.415,w:2.48,h:.321,yaw:landing.yaw,
                text:'BILETE  ·  BĂRCI',fg:ivory,bg:trim}],{name:'cismigiu-ticket-sign',night:.25}));
        }
        group.userData.source=id;
        ctx.add(group);
        ctx.colliders.push({...polyCollider(b.poly,bottom-30,y+3),source:id,sources:[id],holes:[]});
        ctx.painter.poly(scale(1.48),'#aa9e8a','dirt');
    };
}

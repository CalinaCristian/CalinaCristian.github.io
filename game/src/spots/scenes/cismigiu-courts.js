// Sfântul Constantin and the Grigore Cobălcescu and Spiru Haret courtyards.
// See research/cismigiu-courts.md and research/cismigiu-rear.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { cream, iron, metal, shadow, silver, white, wood, current, front,
    material, pane, plaster, pt, sheet, solidPanel } from './courts-detail.js';
import { prepareStirbeiCorner } from './stirbei-corner.js';

const gate='w1478732476',twelve='w1478732475',tenA='w267943783';
const rings={
    [gate]:[[-319.7,57.8],[-325.8,89.8],[-319,91],[-313.1,59.5]],
    [twelve]:[[-337.9,74.9],[-340.7,89.1],[-327.6,91.6],[-324.1,74.2],[-331.2,72.8],[-331.9,76.1]],
    [tenA]:[[-315.4,77],[-318.1,92.1],[-308.7,93.8],[-306,94.3],[-303.3,79.1]]
};
const stone='#cec1a5',brown='#73503c',ochre='#bd945c';
const profiles={[twelve]:[10786,4,1],[tenA]:[10704,7,2]};
function accepted(b){
    if(!b || !rings[b.id] || !current(b,rings[b.id]))return false;
    if(b.id===gate)return b.estimatedHeight==null && !b.estimatedRoof && b.reviewedFloors==null;
    const [pin,h,n]=profiles[b.id];
    return b.inventoryPin===pin && b.estimatedHeight===h && b.reviewedFloors===n && b.estimatedRoof==='hipped';
}

const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];

function serviceCourt(ctx,batch,b,local){
    const [a,p,q,d]=b.poly,base=ctx.ground.heightAt(...mix(p,q,.5));
    // The source ring is unmodified. The rear roof extent and 2.75 m
    // height are visual estimates. Keep the open section at terrain grade.
    const hut=[a,mix(a,p,.277),mix(d,q,.277),d];
    ctx.painter.poly(b.poly,'#978d7a','slab');
    const hi=base+2.75;
    batch.prism(hut,base-.66,hi-.104,'#827b71','paint');
    batch.prism(hut,hi-.104,hi,'#74716a','paint');
    ctx.poly(hut,{source:b.id,sources:[b.id],holes:[],y0:base-.8,y1:hi});
    const f=streetWall(batch,p,q,base),w=f.span;
    f.batch=batch;
    // The low metal gate has a dark kick plate and white scrollwork
    // above its paired leaves. Keep both visible from the yard as well.
    for(const j of [0,1]){
        const x=w*(.25+j*.5),W=w/2-.059;
        f.box(x,-.075,W,.412,.023,.087,'#564f45');
        f.box(x,.33,W,1.217,.026,.093,'#adaea6');
        sheet(f,x,.314,W,1.49,.064,'#7b796e',324,189,508,315);
        sheet(f,x,.314,W,1.49,-.084,'#7b796e',324,189,508,315);
        for(const y of [.316,1.37,1.769])f.box(x,y,W,.044,.098,.184,'#88867a');
        for(let k=0;k<11;k++){
            const X=x+(k-5)*W/11;
            f.box(X,.349,.027,1.54,.075,.045,'#736f66');
            f.box(X,.534+(k%3)*.23,.046,.058,.084,.073,'#a57b54');
        }
    }
    for(const x of [0,w/2,w])f.box(x,-.082,.082,1.951,.107,.203,shadow);
    solidPanel(ctx,f,b.id,w/2,.107,w,.203,1.87);
    for(const [id,from,to] of [[twelve,rings[twelve][2],p],[tenA,q,rings[tenA][1]]]){
        if(!local.some(v=>v.id===id))continue;
        const side=streetWall(batch,from,to,base);
        side.batch=batch;
        const c=side.span/2;
        side.box(c,-.067,side.span,.246,.039,.154,silver);
        side.box(c,1.317,side.span,.048,.062,.119,iron);
        sheet(side,c,.147,side.span,1.22,.038,iron,324,189,508,315);
        solidPanel(ctx,side,b.id,c,.062,side.span,.13,1.381);
    }
    return hut;
}

function sash(f,x,y,w,h,c){
    pane(f,x,y,w,h,.102,Math.floor(x*1.14+y),c);
    f.box(x,y+h*.705,w,.048,.164,.047,c);
    f.box(x,y-.088,w+.29,.094,.201,.221,stone);
    for(const side of [-1,1]){
        f.box(x+side*(w/2+.069),y,.138,h,.151,.178,cream);
        f.panel(x+side*(w/2+.032),y,.022,h,.158,brown);
    }
    f.box(x,y+h,w+.274,.098,.164,.172,cream);
    f.box(x,y+h+.093,w+.37,.041,.193,.213,stone);
}

function houseTwelve(f){
    const w=f.span,x=w/2;
    plaster(f,x,f.bottom,w,f.top-f.bottom,.054);
    plaster(f,x,f.bottom,w,.561-f.bottom,.073,'#b1a68d');
    for(let i=0;i<10;i++)f.panel(x,.57+.239*i,w,.012,.086,'#ae8049');
    for(const X of [1.48,3.67,w-3.67,w-1.48]){
        sash(f,X,.785,1.32,1.699,wood);
        f.panel(X,.57,1.599,.116,.128,stone);
    }
    for(const X of [.194,x-1.49,x+1.49,w-.194]){
        f.box(X,.069,.376,2.773,.151,.164,stone);
        for(let j=0;j<8;j++)f.box(X,.628+j*.27,.444,.22,.187,.049,cream);
    }
    f.box(x,0,1.758,2.094,.116,.129,brown);
    for(const d of [-1,1]){
        const u=x+d*.436;
        f.box(x+d*.956,0,.173,2.115,.229,.25,cream);
        f.panel(u,.069,.724,.509,.134,wood);
        f.panel(u,.132,.591,.389,.149,brown);
        sheet(f,u,.646,.69,1.319,.146,white,4,326,124,508);
    }
    f.box(x-.054,.052,.042,1.992,.173,.079,wood);
    f.box(x,2.088,2.217,.087,.248,.269,stone);
    sheet(f,x-1.49,1.207,.256,.194,.211,white,136,324,224,377);
    // Semicircular pediment over paired doors.
    const arc=t=>pt(f,x+.93*Math.cos(t),2.137+.573*Math.sin(t),.192);
    for(let j=0;j<13;j++)f.batch.rod(arc(j*Math.PI/13),arc((j+1)*Math.PI/13),.087,cream,'paint',5);
    for(const [y,h,d,c] of [[2.742,.077,.13,ochre],[2.819,.056,.159,cream],[2.876,.131,.273,stone]])
        f.box(x,y,w+.039,h,d,d+.021,c);
    for(let j=0;j<33;j++)f.box((j+.5)*w/33,2.811,.124,.082,.248,.131,cream);
    // Raised parapet at the centre, just above the street eave.
    f.box(x,2.987,3.69,.657,.114,.233,ochre);
    f.panel(x,3.103,3.011,.429,.138,shadow);
    for(let i=-6;i<=6;i++){
        const [X,Z]=f.point(x+i*.222,.195);
        f.batch.cyl(X,f.base+3.113,Z,.051,.16,stone,'paint',5,1.52);
        f.batch.cyl(X,f.base+3.272,Z,.081,.275,stone,'paint',5,.61);
    }
    f.box(x,3.57,3.914,.128,.284,.479,stone);
    for(const d of [-1,1])f.box(x+d*1.701,3.018,.339,.548,.193,.266,cream);
}

function shell(f){
    // The projecting lower canopy has a scalloped edge. Its ribs fan
    // from two cast brackets to the tips of eleven curved glass panes.
    const x=f.span/2;
    const edge=(i,t)=>{
        const a=Math.PI*(i+t)/11;
        return pt(f,x+2.236*Math.cos(a),2.698+.209*Math.sin(a)+.068*Math.sin(t*Math.PI),
            .621+1.223*Math.sin(a)+.064*Math.sin(t*Math.PI));
    };
    for(let j=0;j<11;j++){
        const a=pt(f,x+1.261*(1-2*j/11),2.526,.576);
        const b=pt(f,x+1.261*(1-2*(j+1)/11),2.526,.576);
        const p=edge(j,0),q=edge(j,.5),u=edge(j,1);
        const middle=a.map((v,i)=>(v+b[i])/2);
        f.batch.quad(a,p,q,middle,'#89969d','paint');
        f.batch.quad(middle,q,u,b,'#a6b2b8','paint');
        for(const [P,Q] of [[p,q],[q,u],[p,a]])f.batch.rod(P,Q,.026,iron,'paint',4);
        if(j===10)f.batch.rod(b,u,.026,iron,'paint',4);
    }
    for(const d of [-1,1]){
        const u=x+d*1.367;
        f.batch.rod(pt(f,u,2.18,.645),pt(f,u,2.687,1.492),.036,iron,'paint',5);
    }
}

function houseTen(ctx,f){
    const w=f.span,x=w/2;
    plaster(f,x,f.bottom,w,f.top-f.bottom,.066);
    f.box(x,f.bottom,w,.302-f.bottom,.101,.128,stone);
    for(const y of [2.279,2.47,2.63,2.703,4.962,5.131])
        f.box(x,y,w,.068,y<4?.141:.211,.22,cream);
    f.box(x,5.203,w+.116,.051,.318,.366,'#77382c');
    for(const X of [x-3.96,x+3.96]){
        sash(f,X,.658,1.259,1.426,brown);
        sash(f,X,3.204,1.277,1.416,brown);
    }
    for(const X of [.32,w-.32]){
        f.box(X,.169,.412,4.874,.14,.153,stone);
        for(let j=0;j<12;j++)f.box(X,.322+.387*j,.482,.318,.183,.048,cream);
    }
    pane(f,x,.028,3.27,2.334,.14,0,iron,6);
    f.panel(x,.072,2.867,1.917,.187,'#343238');
    for(const d of [-1,1]){
        f.panel(x+d*.539,.226,.975,1.681,.2,'#454348');
        f.box(x+d*.134,.811,.042,.364,.254,.074,'#baab82');
    }
    f.box(x,1.968,3.34,.057,.201,.073,iron);
    for(const d of [-1,1]){
        const X=x+d*1.762,[u,v]=f.point(X,.411);
        f.batch.cyl(u,f.base+.243,v,.188,1.935,cream,'paint',12,.829);
        f.batch.cyl(u,f.base+2.172,v,.152,.166,stone,'paint',10,1.65);
        f.box(X,-.06,.476,.338,.664,.689,stone);
        f.box(X,2.309,.534,.176,.69,.734,cream);
    }
    f.box(x,2.396,4.124,.549,.651,.671,f.colour);
    f.box(x,2.906,4.254,.093,.793,.816,cream);
    f.box(x,2.355,4.256,.083,.731,.756,stone);
    sheet(f,x,2.548,.252,.123,.665,white,229,324,317,377);
    pane(f,x,2.96,1.47,1.641,.098,4,wood);
    sheet(f,x,3,4.1,.633,.706,iron,324,189,508,315);
    f.box(x,3.615,4.156,.039,.741,.063,iron);
    // Slim frame and bars of the separate glass hood on the upper floor.
    f.box(x,4.831,4.226,.067,1.101,1.126,'#b3b3a5');
    for(let j=-5;j<=5;j++)f.box(x+j*.422,4.882,.033,.037,1.111,1.141,iron);
    for(const d of [-1,1])f.batch.rod(pt(f,x+d*2.047,3.609,.691),pt(f,x+d*2.047,4.844,1.042),.023,iron,'paint',4);
    shell(f);
    // The imported road lies unusually close to the house. Keep the
    // fence inside the strip of paving and clear of the carriageway.
    f.box(x,-.032,w,.174,.983,.171,stone);
    for(const [u,W] of [[x-3.59,w/2-1.09],[x,2.033],[x+3.59,w/2-1.09]]){
        const n=Math.ceil(W/1.72);
        for(let j=0;j<n;j++)sheet(f,u-W/2+(j+.5)*W/n,.121,W/n,1.264,.959,iron,324,189,508,315);
        f.box(u,1.361,W,.048,.982,.089,iron);
    }
    for(const u of [.04,x-1.067,x+1.067,w-.04])f.box(u,.094,.086,1.443,1.002,.103,iron);
    solidPanel(ctx,f,tenA,x,1.004,w,.195,1.424);
}

// Only cover the elevations visible in the two approach photographs.
// Keep the standard terrain, roof solids and collision for both courts.
function rearCourt(batch,b,v) {
    const haret=b.id==='w678558193';
    const elevations=haret ? [[2,3]] : [[2,3],[3,4],[4,5],[5,6],[6,0]];
    for(const [i,j] of elevations){
        const f=front(batch,b,v,i,j),w=f.span;
        plaster(f,w/2,f.bottom,w,f.top-f.bottom,.057);
        f.box(w/2,f.top-.134,w,.135,.219,.227,haret?stone:brown);
        f.box(w/2,f.top-.182,w,.049,.233,.237,metal);
        if(haret) {
            // ARCEN 21482. The worn left bay and the cleaner right bay
            // meet at a tall return. Only the latter has a white sash.
            const join=w*.44;
            plaster(f,join/2,2.42,join,2.61,.078,'#c7baa2');
            f.box(w/2,2.314,w,.124,.142,.162,stone);
            f.box(w/2,2.46,w,.052,.18,.2,cream);
            for(const [x,y,h,c] of [[w*.36,2.98,1.35,metal],[w*.565,2.62,1.81,white]]) {
                pane(f,x,y,1.045,h,.103,1,c);
                f.box(x,y+h*.49,1.045,.071,.15,.05,c);
                f.box(x,y-.088,1.26,.093,.19,.202,stone);
            }
            f.box(join+.151,2.51,.31,2.607,.193,.2,cream);
            f.box(join+.151,4.89,.427,.123,.272,.284,stone);
            f.box(w*.496,f.bottom,.087,f.top-f.bottom,.25,.127,silver);
            f.box((w+join)/2,5.211,w-join,.184,.23,.41,cream);
            // Visible chimney pots just behind the eave. Sink the shafts
            // through the pitched surface and keep the caps below the ridge.
            for(const [x,h,r,c] of [[join,.99,.35,'#945c44'],[w*.496,.611,.447,brown],[w*.58,1.041,.639,stone]]) {
                const [X,Z]=f.point(x,-.561-r/2);
                batch.box(X,v.h,Z,r,h,r,c,'paint',f.yaw);
                batch.box(X,v.h+h,Z,r+.122,.116,r+.122,stone,'paint',f.yaw);
                batch.box(X,v.h+h+.116,Z,r-.08,.011,r-.08,metal,'paint',f.yaw);
            }
        } else {
            // The projecting timber eaves turn the corner of the L.
            f.box(w/2,f.bottom,w,.579-f.bottom,.091,.107,shadow);
            if(i===4) {
                const x=w*.54;
                f.box(x,.46,1.093,3.239,.107,.103,brown);
                for(const s of [-1,1])f.box(x+s*.576,.41,.082,3.883,.184,.167,wood);
                f.box(x,.603,.96,.8,.128,.046,wood);
                pane(f,x,1.49,.96,2.155,.117,2,wood);
                pane(f,x,3.715,1.09,.53,.104,3,wood,3);
                f.box(x,f.bottom,1.52,.506-f.bottom,.217,.25,stone);
            } else if(i===5) {
                for(const x of [w*.325,w*.68]) {
                    pane(f,x,1.611,1.182,2.47,.093,2,wood);
                    f.box(x,3.509,1.18,.073,.142,.046,wood);
                    f.box(x,1.53,1.31,.083,.16,.163,stone);
                }
            } else if(i===2 || i===6) {
                f.box(i===2?.53:w-.53,f.bottom,.102,f.top-f.bottom,.213,.128,'#706561');
                pane(f,w*.5,1.94,1.48,1.49,.106,4,wood);
                f.box(w*.5,1.86,1.67,.082,.187,.19,stone);
            }
        }
    }
}

export function prepareCourts(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const local=ctx.data.buildings.filter(b=>accepted(b)&&!ctx.skipBuildings.has(b.id));
    const court=local.find(b=>b.id===gate);
    if(court){
        ctx.skipBuildings.add(court.id);
        ctx.exclude.push(court.poly);
    }
    // At this single one-way segment the default 10.5 m carriageway
    // reaches the threshold of No. 12. Retain the surveyed approach,
    // the original way centreline and any explicit width or lane tags.
    const road=court&&ctx.data.ways.find(w=>w.id==='w23489782'&&w.k==='tertiary'&&w.oneway==='yes'&&
        w.width==null&&w.lanes==null&&w.pts?.length===3&&w.pts[1][0]===-396.9&&w.pts[2][1]===104.3);
    if(road)ctx.roadOpts.detailWays=new Set([...(ctx.roadOpts.detailWays??[]),road.id]);
    const corner=prepareStirbeiCorner(ctx);
    return {
        backdrop(data){
            const d=corner?.backdrop(data)??data;
            return road?{...d,ways:d.ways.map(w=>w.id===road.id?{...w,width:8.2}:w)}:d;
        },
        finish(){
            const batch=new GeoBatch(),ids=[];
            let hut;
            if(court){
                hut=serviceCourt(ctx,batch,court,local);
                ids.push(court.id);
            }
            for(const b of local){
                if(b===court)continue;
                const v=ctx.extras.buildings?.geometryCache?.volumes.find(v=>v.source===b.id);
                if(!v || v.residual || Math.abs(v.roofTop-v.datum-b.estimatedHeight)>.001)continue;
                const f=front(batch,b,v,1,b.id===tenA?3:2);
                if(b.id===tenA)houseTen(ctx,f);
                else{
                    houseTwelve(f);
                    const side=front(batch,b,v,2,3);
                    plaster(side,side.span/2,side.bottom,side.span,side.top-side.bottom,.048,'#a59d8e');
                }
                ids.push(b.id);
            }
            corner?.finish(batch,ids);
            for (const b of ctx.data.buildings) {
                if ((b.id!=='w1478732470' && b.id!=='w678558193') || b.estimatedHeight!==7 ||
                    b.estimatedRoof!=='hipped' || ctx.skipBuildings.has(b.id))continue;
                const v=ctx.extras.buildings?.geometryCache?.volumes.find(o=>o.source===b.id);
                if(!v || v.residual || Math.abs(v.roofTop-v.datum-7)>.001 ||
                    !v.surface.walls.every(bands=>bands.length===1 && bands[0][0]===0 && bands[0][1]===1))continue;
                rearCourt(batch,b,v);
                ids.push(b.id);
            }
            if(!ids.length)return;
            const group=batch.build('cismigiu-courts',{castShadow:false,matOverrides:{detail:material()}});
            group.userData={ids,hut};
            ctx.add(group);
        }
    };
}

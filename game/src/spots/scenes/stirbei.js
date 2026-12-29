// Only the three photographed street sides. See research/stirbei.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const iron='#383739', trim='#d8d4c8', zinc='#b2b3ae', seal='#25272a';
const reflections=['#51606d','#737e86','#41474b','#6b7177','#475763'];
const faces=[
    ['w1465245673',7411,25,8,6,[56.3,-332],[40.8,-330.6],flats],
    ['w1465245671',7408,16,5,4,[20.4,-328.5],[7,-326.8],balconies],
    ['w185845393',7398,22,7,4,[-38.3,-340.6],[-27.8,-341.7],domus]
];

export function addStirbei(ctx) {
    if(ctx.data.id!=='cismigiu')return;
    const batch=new GeoBatch();
    for(const [id,pin,h,n,count,a,b,draw] of faces){
        const v=ctx.data.buildings.find(r=>r.id===id);
        if(!v || v.inventoryPin!==pin || v.estimatedHeight!==h || v.reviewedFloors!==n ||
            ctx.skipBuildings.has(id) || v.part || v.hasParts || v.h!=null || v.lv!=null ||
            v.estimatedRoof!==(pin===7398?'flat':'hipped') || v.shop || v.amenity || v.poly.length!==count)continue;
        const i=v.poly.findIndex(([x,z])=>a[0]===x && a[1]===z);
        if(i<0)continue;
        // Domus has the opposite winding to the two buildings across the road.
        // Keep the photographed left-to-right order on either side.
        if(![1,count-1].some(offset=>{
            const end=v.poly[(i+offset)%count];
            return end[0]===b[0] && end[1]===b[1];
        }))continue;
        const {datum,profile,bottom}=sourceRecord(v,0,ctx.ground);
        // The signed roof datum is the highest point of the full footprint.
        // Domus extends uphill for 40 m. Place its lobby at the street end.
        const grade=ctx.ground.heightAt((a[0]+b[0])/2,(a[1]+b[1])/2);
        const f=streetWall(batch,a,b,grade,true), top=profile.eavesM+datum-grade, base=bottom-grade;
        f.box(f.span/2,base,f.span,top-base,.071,.093,spotWallColour(v));
        draw(f,top,batch);
    }
    if(batch.tris)ctx.add(batch.build('stirbei',{castShadow:false}));
}

// Key the reflection to the pane. Both ends share the same horizon but
// neighbouring flats can have different curtains, shutters and frames.
function windowBay(f,x,y,w,h,d,n,seed,colour=trim){
    f.panel(x,y,w,h,d,seal);
    f.panel(x,y+.045,w-.094,h-.1,d+.012,colour);
    const pitch=(w-.19)/n;
    for(let i=0;i<n;i++){
        const bottom=reflections[(seed+i)%5], sky=reflections[(seed+i+1)%5];
        f.panel(x+pitch*(i-(n-1)/2),y+.102,pitch-.055,h-.22,d+.024,
            (_,Y)=>Y>f.base+y+h/2?sky:bottom);
    }
    f.box(x,y-.066,w+.126,.084,d+.115,d+.12,zinc);
}

function grille(f,x,y,w,h,d,n){
    for(let i=0;i<n;i++)f.panel(x+w*((i+.5)/n-.5),y,.029,h,d,iron);
    for(const t of [.035,h-.065])f.box(x,y+t,w,.045,d+.01,.047,iron);
}

function entry(f,x,w,h,d){
    f.panel(x,.01,w,h,d,seal);
    for(const s of [-1,1]){
        f.panel(x+s*w*.216,.11,w*.416,h-.22,d+.017,'#534339');
        f.panel(x+s*w*.216,.57,w*.351,h-.805,d+.034,'#252e35');
        f.box(x+s*.146,.89,.045,.43,d+.103,.072,zinc);
    }
    f.box(x,.015,w+.12,.085,d+.168,d+.177,'#867c73');
}

function flats(f,top,batch){
    const w=f.span, c=w/2, body='#988e81', mid=5.95, upper=top-4.39;
    const floor=(upper-mid)/4, right=w*.825;
    // Plinth with grilles and a pair of doors. The next storey is
    // flush under the overhang of the four-storey projecting wall.
    f.box(c,-.23,w,3.25,.105,.12,'#887969');
    for(const x of [w*.245,right]){
        windowBay(f,x,1.24,3.24,1.58,.143,4,1,iron);
        grille(f,x,1.18,3.32,1.65,.214,16);
    }
    entry(f,w*.533,3.05,2.86,.14);
    for(let i=0;i<3;i++)windowBay(f,w*[.25,.529,.82][i],3.76,2.92,1.53,.12,3,3+i);
    f.box(c,mid-.19,w-.33,.19,.73,.752,'#756b60');
    f.box(w*.395,mid,w*.59,upper-mid,.64,.653,body);
    f.box(w*.965,mid,w*.048,upper-mid,.637,.65,body);
    for(let j=0;j<4;j++){
        const y=mid+j*floor;
        for(let i=0;i<2;i++){
            const x=w*(.241+i*.294);
            windowBay(f,x,y+.74,2.71,1.52,.687,3,j+i,j===2?iron:trim);
            if(i===0 && j===1)f.panel(x,y+.85,2.57,1.38,.736,'#695b50');
        }
        f.panel(right,y,3.71,floor-.03,.099,'#675b51');
        windowBay(f,right,y+.14,2.8,2.21,.14,3,j+1,iron);
        f.box(right,y,4.05,.154,.92,.94,zinc);
        f.box(right,y+.14,3.93,.805,.864,.12,body);
        f.box(right,y+.92,4.01,.075,.935,.2,'#b4a48f');
        if(j===2){
            f.box(w*.587,y+.41,.84,.55,.99,.35,trim);
            f.panel(w*.577,y+.46,.48,.45,1.003,'#534f4b');
            for(let k=0;k<6;k++)f.panel(w*.577,y+.49+k*.072,.48,.025,1.019,zinc);
        }
    }
    // Narrow faceted stair bay with a continuous sill around each landing.
    const spine=[f.point(.045,.126),f.point(.404,.596),f.point(1.063,.6),f.point(1.468,.13)];
    for(let j=0;j<6;j++){
        const y=.16+j*(upper-.16)/6, step=(upper-.16)/6;
        for(let k=0;k<3;k++){
            const t=streetWall(batch,spine[k],spine[k+1],f.base);
            t.box(t.span/2,y,t.span,step,.013,.54,'#b9a382');
            t.panel(t.span/2,y+.7,t.span-.081,step-.82,.038,'#688095');
            t.box(t.span/2,y+.59,t.span+.045,.111,.078,.081,trim);
        }
    }
    f.box(c,upper-.104,w,.174,.99,1.006,'#b1a28d');
    for(let j=0;j<2;j++)for(let i=0;i<3;i++)
        windowBay(f,w*(.216+.29*i),upper+.48+j*2.16,3.25,1.32,.13,4,i+j,iron);
    f.box(c,top-.16,w,.16,.35,.365,zinc);
}

function balconies(f,top){
    const w=f.span,c=w/2, plaster='#ddcaa8', y0=3.74, step=(top-y0-1.91)/3;
    f.box(c,-.21,w,3.887,.117,.13,'#8a715c');
    for(let i=1;i<=6;i++)f.panel(c,i*.45,w,.024,.13,'#6a5949');
    for(const x of [w*.319,w*.69]){
        windowBay(f,x,1.59,1.94,1.62,.17,2,2,iron);
        grille(f,x,1.56,2,1.71,.239,11);
        f.panel(x,.43,1.85,.543,.159,seal);
    }
    entry(f,w*.917,1.59,2.79,.166);
    f.panel(w*.112,.016,2.25,2.57,.154,'#514039');
    f.box(c,y0-.162,w,.181,.91,.93,'#af9576');
    f.box(c,y0,w,top-y0,.163,.18,plaster);
    for(const x of [w*.39,w*.895]){
        f.box(x,y0-.035,2.17,step*3+.18,.464,.47,trim);
        f.box(x,y0,1.93,step*3,.499,.514,'#b7a587');
    }
    for(let j=0;j<3;j++){
        const y=y0+step*j;
        for(const x of [w*.39,w*.895])windowBay(f,x,y+.67,1.81,1.48,.527,2,1+j);
        for(const x of [w*.145,w*.662]){
            f.panel(x,y,3.43,step-.06,.194,'#baa787');
            windowBay(f,x,y+.207,1.74,2.14,.223,2,1+j,iron);
            f.box(x,y,3.68,.148,1.043,1.065,trim);
            f.box(x,y+.14,2.75,.844,1.008,.145,plaster);
            f.box(x,y+.979,2.84,.064,1.043,.195,iron);
            const side=x+(x<c?-1:1)*1.621;
            grille(f,side,y+.16,.468,.893,1.015,4);
            f.box(side,y+.445,.374,.052,1.022,.054,iron);
        }
    }
    for(const x of [.122,.256,.62,.751,.883])windowBay(f,w*x,top-1.22,.69,.72,.203,1,3,iron);
    f.box(c,top-.137,w,.137,.484,.496,trim);
}

function domus(f,top){
    const w=f.span,c=w/2, h=4.03, row=(top-h)/6;
    f.box(c,-.41,w,h+.41,.119,.14,'#313134');
    windowBay(f,2.67,.58,3.41,2.78,.153,3,2,iron);
    // Recessed entry under the ribbons. Keep the back opaque on the solid.
    f.panel(7.45,-.35,5.32,h+.26,.144,'#191b20');
    entry(f,7.51,2.14,3.08,.182);
    for(const x of [5.91,9.12]){
        f.panel(x,.34,.84,2.66,.197,'#384149');
        f.box(x,.05,.12,.76,.691,.124,'#626363');
        f.box(x,.81,.13,.07,.696,.134,zinc);
    }
    for(const x of [.396,4.806,w-.38]){
        f.box(x,-.39,.742,h+.4,.792,.811,trim);
        for(const y of [.5,1.45,2.4,3.35])f.panel(x,y,.74,.025,.809,'#7f7d76');
    }
    f.box(c,h-.136,w,.17,.881,.895,zinc);
    for(let i=0;i<6;i++){
        const y=h+i*row, start=1.08+Math.max(0,i-3)*.44, bw=w-start-.076;
        f.box(c,y,w,row-.023,.362,.38,'#deddd6');
        f.panel(start+bw/2,y+.282,bw,row-.677,.397,seal);
        for(let k=0;k<7;k++){
            const x=start+(k+.5)*bw/7;
            f.panel(x,y+.33,bw/7-.036,row-.791,.415,
                (_,Y)=>Y>f.base+y+row*.5?(i%2?'#9cb2c4':'#97aab8'):'#46586a');
            f.box(x-bw/14,y+.23,.045,row-.49,.466,.116,zinc);
        }
        f.box(c,y+row-.232,w+.18,.13,i>2?.932:.519,i>2?.955:.54,zinc);
        f.box(c,y+row-.104,w+.11,.084,.562,.58,trim);
        if(i>=4)f.panel(start*.54,y+.63,.81,1.64,.395,'#424951');
    }
}

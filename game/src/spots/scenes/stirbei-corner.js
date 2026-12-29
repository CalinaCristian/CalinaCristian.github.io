// Știrbei Vodă 63 and 65, looking south towards the two main blocks.
// The rear property is not one of these elevations. See cismigiu-courts.md.
import { cream, metal, iron, wood, silver, white, shadow, current, front,
    pane, plaster, pt, sheet } from './courts-detail.js';

const a='w232502471',b='w232502547';
const rings={
    [a]:[[-409.5,-307.4],[-414.8,-308.3],[-415,-301.5],[-421.6,-303],[-421.2,-311.7],
        [-420.9,-320],[-420.6,-327.4],[-406.9,-325.5],[-408.2,-315.3]],
    [b]:[[-450.6,-326.4],[-451.6,-315.7],[-445.6,-314.9],[-445.4,-318.7],[-438.5,-318.1],
        [-437.9,-321.5],[-420.9,-320],[-420.6,-327.4],[-444.5,-330.2]]
};
const stucco='#c5bcae',grey='#a59e95',sill='#756c64',walnut='#594136';
function matches(v){
    if(!rings[v.id]||!current(v,rings[v.id]))return false;
    return v.id===a?v.estimatedHeight===13&&v.reviewedFloors===4&&v.estimatedRoof==='hipped':
        v.estimatedHeight===25&&v.reviewedFloors===8&&v.estimatedRoof==='flat';
}

function backing(f){
    plaster(f,f.span/2,f.bottom,f.span,f.top-f.bottom,.058,f.colour);
    f.panel(f.span/2,f.bottom,f.span,1.02-f.bottom,.084,metal);
    const width=f.span,divs=width>18?3:2;
    for(let i=0;i<divs;i++){
        const flip=(i+divs)%2;
        sheet(f,(i+.5)*width/divs,1.02,width/divs,1.21,.086,white,flip?508:141,387,flip?204:478,508);
    }
    f.box(f.span/2,2.23,f.span,.086,.143,.156,sill);
}

function cellar(f,x,w){
    f.panel(x,.076,w,.832,.102,iron);
    for(let i=0;i<4;i++)f.panel(x,.167+i*.191,w,.031,.111,sill);
    f.panel(x,.082,.04,.811,.118,silver);
}

function air(f,x,y,d){
    f.box(x,y,.738,.462,d+.33,.338,'#b1aea2');
    const [X,Z]=f.point(x-.068,d+.364);
    f.batch.rod(pt(f,x-.068,y+.231,d+.328),[X,f.base+y+.231,Z],.189,metal,'paint',10);
    for(let j=0;j<4;j++)f.panel(x-.068,y+.09+j*.084,.32,.023,d+.374,silver);
}

function roller(f,x,y,w,h,d,c){
    f.panel(x,y,w,h,d,c);
    for(let k=.04;k<h;k+=.114)f.panel(x,y+k,w,.018,d+.008,metal);
}

function rounded(f,x,y,w,d,h,c){
    // Quarter rounds connect the front of the balcony to the end return.
    const radius=Math.min(.813,d-.133);
    const row=[[x-w/2,.057]];
    for(let j=0;j<=5;j++){
        const angle=j*Math.PI/10;
        row.push([x-w/2+radius*(1-Math.cos(angle)),d-radius*(1-Math.sin(angle))]);
    }
    row.push([x+w/2,d],[x+w/2,.057]);
    const poly=row.map(([u,v])=>f.point(u,v));
    f.batch.prism(poly,f.base+y,f.base+y+h,c,'paint');
    for(let j=1;j<row.length;j++){
        const [u,v]=row[j-1],[U,V]=row[j];
        f.batch.rod(pt(f,u,y+h+.147,v),pt(f,U,y+h+.147,V),.026,metal,'paint',4);
        const n=Math.ceil(Math.hypot(u-U,v-V)/.37);
        for(let k=0;k<n;k++){
            const [X,Z]=f.point(u+(U-u)*k/n,v+(V-v)*k/n);
            f.batch.box(X,f.base+y+h,Z,.023,.158,.023,iron,'paint');
        }
    }
}

function no63(f){
    const w=f.span,x=w/2,H=f.top,step=(H-3.69)/3;
    backing(f);
    for(const X of [2.47,x,w-2.47]){
        cellar(f,X,2.311);
        pane(f,X,2.407,2.417,.973,.107,0,walnut,3);
        roller(f,X,2.989,2.33,.319,.173,walnut);
    }
    for(const X of [4.324,w-4.324])air(f,X,2.829,.143);
    for(const [y,h,d,c] of [[3.49,.104,.226,sill],[3.594,.095,.276,stucco],[H-.27,.219,.339,grey]])
        f.box(x,y,w,h,d,d+.057,c);
    // Narrow corner windows flank two broad curving suspended balconies.
    for(const X of [.166,2.796,9.723,w-.186]){
        f.box(X,3.629,.21,H-3.629,.341,.369,stucco);
    }
    for(let k=0;k<3;k++){
        const y=3.688+step*k;
        pane(f,1.424,y+.724,2.037,1.063,.096,k,k===0?cream:wood);
        pane(f,7.093,y+.63,4.517,1.235,.115,k+1,k===0?cream:wood,5);
        f.box(7.093,y+.561,4.691,.073,.177,.211,sill);
        f.box(6.246,y+1.861,6.461,.046,.149,.169,stucco);
        if(k===1)roller(f,6.746,y+1.317,3.149,.472,.189,'#794c44');
        if(k<2)rounded(f,6.227,y-.026,6.49,1.018,.571,grey);
        else rounded(f,7.104,y+.394,4.643,.593,.184,stucco);
        // The polygonal oriel at the right sits proud of the rail return.
        f.box(11.686,y-.077,3.391,step,.439,.463,stucco);
        pane(f,11.683,y+.735,2.941,1.06,.451,3+k,wood,4);
        f.box(11.686,y+.66,3.126,.083,.563,.122,sill);
        if(k===1)roller(f,11.702,y+1.202,2.919,.557,.517,'#763f38');
    }
    f.box(11.686,H-.145,3.396,.23,.477,.494,grey);
    air(f,4.471,5.415,.112);
    sheet(f,.426,2.429,.282,.19,.164,white,415,324,503,377);
}

function no65(f){
    const w=f.span,x=w/2;
    backing(f);
    for(const X of [2.279,6.133,9.993,17.994,21.463]){
        cellar(f,X,1.712);
        pane(f,X,2.329,2.959,1.347,.099,2,metal,3);
    }
    f.box(14.811,-.284,3.505,4.482,.126,.168,metal);
    pane(f,14.881,.072,2.457,3.231,.144,0,iron,4);
    f.box(14.811,3.432,3.095,.171,.243,.263,iron);
    sheet(f,13.344,2.813,.299,.175,.154,white,322,324,410,377);
    for(let k=0;k<5;k++){
        const y=4.193+3.067*k;
        for(const X of [2.242,6.118,9.96]){
            pane(f,X,y+.785,2.981,1.432,.104,k+1,k===0?white:walnut,2);
            if((k===4&&X<8)||(k===3&&X>5))roller(f,X,y+.937,2.882,1.234,.182,'#725548');
        }
        for(const h of [.717,2.223])f.box(6.069,y+h,11.041,.086,.224,.233,sill);
        // Two loggias retain an open mouth. Other floors are variably
        // enclosed with later metal and PVC frames.
        f.box(16.914,y-.117,7.675,.24,.839,.866,grey);
        f.box(16.914,y+.119,7.644,.814,.819,.19,stucco);
        f.box(18.911,y+.931,3.66,2.015,.704,.736,grey);
        pane(f,18.911,y+.969,3.249,1.35,.719,1+k,wood,3);
        if(k===0||k===3)roller(f,18.911,y+1.037,3.177,1.209,.781,k?'#874d40':metal);
        if(k===0||k===2){
            f.panel(15.003,y+.296,3.842,2.565,.089,shadow);
            f.box(15.064,y+1.022,3.722,.046,.827,.057,iron);
            air(f,16.383,y+.773,.114);
        }else{
            pane(f,15.031,y+.921,3.859,1.443,.761,k,metal,5);
            f.box(15.031,y+2.384,3.854,.587,.821,.854,stucco);
        }
        // Circular stair windows sit in the otherwise blind shoulder.
        const u=22.339;
        f.batch.rod(pt(f,u,y+1.65,.064),pt(f,u,y+1.65,.187),.44,stucco,'paint',12);
        f.batch.rod(pt(f,u,y+1.65,.186),pt(f,u,y+1.65,.196),.335,'#50636e','paint',12);
    }
    // Upper terrace levels are compressed behind two broad parapet bands.
    for(const y of [19.419,22.212]){
        f.box(x,y-.146,w,.216,.431,.478,stucco);
        for(let j=0;j<6;j++)pane(f,(j+.5)*w/6,y+.628,2.515,1.16,.103,j+6,walnut);
        f.box(x,y+.038,w,.939,.343,.163,grey);
    }
    f.box(x,24.792,w,.194,.253,.292,cream);
    const [X,Z]=f.point(12.815,.251);
    f.batch.cyl(X,f.base-.073,Z,.073,23.32,metal,'paint',7);
}

function corner(f){
    backing(f);
    const w=f.span,x=w/2;
    for(let j=0;j<3;j++){
        const X=(j+.5)*w/3;
        cellar(f,X,1.068);
        pane(f,X,2.318,1.24,1.283,.127,2,metal);
        const d=j===1?.631:.394;
        f.box(X,4.034,w/3,20.898,d,d+.031,grey);
        for(let k=0;k<6;k++){
            const y=4.918+k*3.072;
            pane(f,X,y,1.511,1.411,d+.019,k+j,metal);
            f.box(X,y-.057,1.678,.076,d+.167,.155,sill);
            if((k===2||k===3||j===2&&k===4))
                roller(f,X,y+.078,1.436,1.23,d+.092,k===3?'#87524d':walnut);
        }
    }
    for(let j=0;j<=3;j++)f.box(w*j/3,4.011,.249,20.989,.793,.804,stucco);
    for(let j=0;j<3;j++)f.box(x,3.831+j*.225,w,.123,.865-j*.078,.889-j*.078,sill);
}

export function prepareStirbeiCorner(ctx){
    const rows=ctx.data.buildings.filter(v=>matches(v)&&!ctx.skipBuildings.has(v.id));
    if(!rows.length)return;
    return {
        // Prevent generated retail rooms behind the two residential blocks.
        backdrop(data){
            return {...data,buildings:data.buildings.map(v=>rows.some(b=>b.id===v.id)?{...v,k:'residential'}:v)};
        },
        finish(batch,ids){
            for(const row of rows){
                const v=ctx.extras.buildings?.geometryCache?.volumes.find(v=>v.source===row.id);
                if(!v || v.residual || Math.abs(v.roofTop-v.datum-row.estimatedHeight)>.001)continue;
                const f=front(batch,row,v,7,row.id===a?6:8);
                ctx.painter.poly([f.point(0,0),f.point(0,8.08),f.point(f.span,8.08),f.point(f.span,0)],
                    '#a49f93','slab');
                if(row.id===a)no63(f);
                else{
                    no65(f);
                    const c=front(batch,row,v,8,0);
                    corner(c);
                    ctx.painter.poly([c.point(0,.02),c.point(0,7.81),c.point(c.span,6.98),
                        c.point(c.span,0)],'#a49f93','slab');
                }
                ids.push(row.id);
            }
        }
    };
}

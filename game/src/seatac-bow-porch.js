// 18117 31st Avenue S, NWMLS 2184178. All points below are local to
// the house edge. See research/wall-survey-seattle-bow-lake.md.
import { rgb, shadeRgb } from './geobuild.js';

const pine=rgb('#ba8a60'), endGrain=rgb('#a17351'), handrail=rgb('#d8ae82');
const white=rgb('#deded8'), black=rgb('#282b2c'), joint=rgb('#817f78');

// Continuous square-section spindles. The stair pickets start on the
// stepped treads, while the front pickets start on the horizontal rail.
export function bowSpindle(detail,pt,u,d,foot,head,stair=false){
    const point=(s,t,y)=>{
        const [x,z]=pt(u+s,d+t);
        return [x,y,z];
    };
    let last;
    for(const [t,bend] of [[0,0],[.22,.037],[.73,-.011],[1,0]]){
        const y=foot+(head-foot)*t;
        const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>
            point(a*.012+(stair?bend:0),b*.012+(stair?0:bend),y));
        if(last)for(let i=0;i<4;i++){
            const j=(i+1)%4;
            detail.face4(last[i],last[j],ring[j],ring[i],black);
        }
        last=ring;
    }
}

// Siding, small upper light and perforated base blocks below the window.
export function bowSouthWall(f,col,end,detail){
    const {window,box,panel,pt}=f;
    window(5.83,1.14,1.61,.86);
    window(2.12,.96,2.12,.34);
    box(4.04,.84,.89,1.71,.069,white,.045);
    panel(3.73,4.35,1.87,2.43,rgb('#41525c'),.092);
    box(4.35,1.76,.074,.079,.11,black,.126);
    box(4.64,2.32,.105,.197,.12,black,.088);
    const seam=shadeRgb(col,.68);
    for(let u=.32;u<end-.15;u+=.272){
        if((u>1.59&&u<2.65)||(u>3.55&&u<4.53)||(u>5.21&&u<6.45))continue;
        panel(u,u+.017,.84,3.36,seam,.016);
    }
    for(const y of [.26,.46,.66]){
        panel(0,end,y,y+.012,joint,.012);
        for(let u=y===.46 ? .47 : .23;u<end-.012;u+=.48)panel(u,u+.01,y-.18,y,joint,.012);
    }
    const [x,z]=pt(0),[a,b]=pt(0,1),out=[a-x,0,b-z];
    const v=(u,y)=>{const [x,z]=pt(u,.083);return [x,y,z];};
    for(const u of [5.07,6.29,7.52,8.74]){
        box(u,.516,.421,.158,.041,white,.04);
        panel(u-.186,u+.186,.538,.652,black,.07);
        // Four tapered openings around the little diamond in each vent.
        for(const side of [-1,1]){
            const l=u+side*.055,r=u+side*.098;
            detail.face4(v(u,.629),v(l,.595),v(r,.595),v(u,.662),white,out);
            detail.face4(v(u,.561),v(l,.595),v(r,.595),v(u,.528),white,out);
        }
        panel(u-.183,u+.183,.585,.605,white,.085);
    }
    // Rainwater downpipe at the junction with the recessed porch.
    box(end-.043,.11,.079,2.48,.079,white,.058);
    box(end-.043,.068,.14,.061,.301,black,.16);
}

// Only called when the bounded carport fits. The porch, steps and rails
// stay inside the same checked rectangle, leaving the parking strip open.
export function bowSideLanding(f,solid,detail,propColl,id,start,end,clearance,width){
    const {box,pt}=f;
    const first=start+.08, rise=.13, step=.176, landing=first+6*step;
    const last=4.79,depth=1.16,mid=(landing+last)/2,deck=.885;
    const plankWidth=(last-landing)/10;
    box(mid,.106,last-landing,deck-.106,depth,endGrain,depth/2,solid);
    for(let j=0;j<10;j++)
        box(landing+(j+.5)*plankWidth,.109,plankWidth-.009,deck-.107,.031,pine,depth);
    for(let j=0;j<8;j++)
        box(last,.109,.029,deck-.107,depth/8-.009,pine,(j+.5)*depth/8);
    for(let j=0;j<6;j++){
        const u=first+(j+.5)*step, y=.105+(j+1)*rise;
        box(u,.105,step,y-.105,depth,endGrain,depth/2,solid);
        box(u,y-.035,step+.012,.035,depth+.012,handrail,depth/2);
        box(u,y-.04,.052,.859,.064,pine,depth-.048);
    }
    const rail=(u,y)=>[[0,0],[0,.062],[.092,.062],[.092,0]].map(([d,h])=>{
        const [x,z]=pt(u,depth-d);
        return [x,y+h,z];
    });
    const lower=rail(first,.105+.87),upper=rail(landing,deck+.87);
    for(let i=0;i<4;i++){
        const j=(i+1)%4;
        detail.face4(lower[i],upper[i],upper[j],lower[j],handrail);
    }
    detail.face4(...lower,handrail);
    // Uprights, cedar cap and white base rail wrapping the street corner.
    for(const u of [landing,last-.038])box(u,deck,.076,.92,.076,pine,depth-.048,solid);
    box(last-.038,deck,.076,.92,.076,pine,.06,solid);
    for(let i=1;i<9;i++)box(landing+(last-.038-landing)*i/9,deck,.039,.88,.043,pine,depth-.048);
    for(let i=1;i<7;i++)box(last-.038,deck,.043,.88,.039,pine,.06+(depth-.108)*i/7);
    for(const [y,col] of [[deck+.024,white],[deck+.869,handrail]]){
        box(mid,y,last-landing+.04,.067,.094,col,depth-.048);
        box(last-.038,y,.094,.067,depth-.109,col,(depth-.109)/2);
    }
    // Thin ribs across the underside of the photographed parking cover.
    for(let u=start+.25;u<end-.18;u+=.214)
        box(u,clearance-.021,.036,.024,width-.17,white,width/2);

    const [x,z]=pt((first+last)/2,depth/2),a=pt(first),b=pt(last);
    propColl.push({x,z,hw:depth/2,hd:(last-first)/2,angle:Math.atan2(b[0]-a[0],b[1]-a[1]),
        poly:[a,b,pt(last,depth),pt(first,depth)],r:Math.hypot(depth,last-first)/2,
        h:deck+.936,prop:true,kind:'side-porch',estimated:true,sourceId:id});
}

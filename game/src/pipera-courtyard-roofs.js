// Winter street views across the Petricani lot. Evidence and uncertainty
// for the two yards and the service bay are in research/pipera-courtyards.md.
import { rgb, shadeRgb } from './geobuild.js';

export const PIPERA_COURTYARD_ROOFS = {
    // Keep the 5 m profile in building-review-look.js. A later survey of
    // this low utility block should also remove the inferred service doors.
    w176792050: {
        levels:1, unmeasuredRoof:true,
        note:'Punct Termic. The grey roof stays below the wings of Bl. 4A. Two dark openings interrupt the pale southern return.',
    },
    w1481306884: {
        h:7.8, levels:2, style:'house', roofShape:'hipped', riseM:1.65,
        roofColour:'#886455', unmeasuredRoof:true, shopfront:false,
        note:'Pink upper return and short recessed bay above the shed roof. Mottled hip on the longer eastern outline.',
    },
    w1481331134: {
        h:3.55, levels:1, style:'plain', roof:'flat', roofColour:'#898682',
        unmeasuredRoof:true, shopfront:false,
        note:'Low metal roof and screened frontage with a white dish. A separate outline in front of the pink house.',
    },
    w1481306885: {
        h:5.05, levels:1, style:'plain', roof:'flat', roofColour:'#847d73',
        unmeasuredRoof:true, shopfront:false,
        note:'Two square windows, dark plinth and a tall blank band under a nearly level roof. Hidden interior levels uncertain.',
    },
    w1481331133: {
        h:7.45, levels:2, style:'house', roofShape:'gabled', riseM:1.04,
        roofColour:'#605957', unmeasuredRoof:true, shopfront:false,
        note:'Grey house with an upper opening and a projecting balcony below a second short roof. Scaffolding omitted.',
    },
    w1481333816: {
        h:7.65, levels:2, style:'house', roofShape:'hipped', riseM:1.6,
        roofColour:'#ad5744', sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
        note:'Red roof beside the long grey wing. Depth of the exposed south wall suggests two visual tiers. Hip approximates the roof ends.',
    },
};

// Endpoints in street-view order. The caller has already checked the
// district, height review, shop ownership, source colour and passages.
const visibleEdges={
    w1481306884:[980.6285,882.4548,984.3298,896.8908,6.15],
    w1481331134:[971.5898,887.089,975.0051,899.8136,3.55],
    w1481306885:[981.2957,900.0581,983.0748,906.8038,5.05],
    w1481331133:[956.7371,912.4382,958.3097,917.2724,6.41],
    w176792050:[-1135.7957,-8.246,-1110.697,-10.0241,5],
};

const glass=rgb('#384752'), timber=rgb('#704d3d'), dark=rgb('#413a39');
const iron=rgb('#626467'), trim=rgb('#dedbd0');

export function emitCourtyardWall(solid,detail,id,{ax,az,bx,bz,L,nx,nz,y0,h},wall){
    const edge=visibleEdges[id];
    if(!edge || y0<0 || y0>.19 || Math.abs(h-edge[4])>.005)return false;
    const [x,z,X,Z]=edge;
    const [a,b,c,d]=(bx-ax)*nz-(bz-az)*nx>0 ? [ax,az,bx,bz] : [bx,bz,ax,az];
    if(Math.hypot(a-x,b-z,c-X,d-Z)>.01 || Math.hypot(a+nz*L-c,b-nx*L-d)>.002)return false;

    const at=(u,y,v)=>[a+u*nz+v*nx,y,b-u*nx+v*nz];
    const yaw=Math.atan2(nx,nz);
    const panel=(l,r,low,high,v,col)=>{
        const [x1,,z1]=at(l,low,v),[x2,,z2]=at(r,low,v);
        solid.wall(x1,z1,x2,z2,low,high,nx,nz,col);
    };
    const box=(l,r,low,high,v,w,col)=>detail.box(...at((l+r)/2,low,(v+w)/2),r-l,high-low,w-v,yaw,col);
    const square=(u,w,lo)=>{
        const l=u-w*.5,r=u+w*.5;
        panel(l,r,lo,lo+w,.028,dark);
        panel(l+.07,r-.07,lo+.07,lo+w-.07,.043,glass);
        panel(u-.022,u+.022,lo,lo+w,.056,iron);
        box(l-.055,r+.055,lo-.063,lo,.008,.16,shadeRgb(wall,.79));
    };
    panel(0,L,y0,h,0,wall);
    if(id==='w1481306884'){
        // Left end of the upper storey set back under the hip. Keep the
        // obscured lower portion plain instead of repeating an opening.
        panel(.17,3.09,4.55,5.96,.018,shadeRgb(wall,.29));
        for(const u of [.24,1.55,2.97])box(u-.044,u+.044,4.52,5.98,.036,.111,timber);
        box(.12,3.15,4.47,4.56,.029,.27,shadeRgb(wall,.78));
        box(0,L,h-.124,h,.005,.175,dark);
        for(const u of [3.15,10.46])box(u-.05,u+.05,.37,h-.124,.006,.102,shadeRgb(wall,.71));
    }else if(id==='w1481331134'){
        const m=L*.55, shadow=shadeRgb(timber,.47);
        panel(0,L,y0,.41,.015,iron);
        panel(0,m-1.02,.41,3.08,.024,shadeRgb(trim,.65));
        panel(m-1.02,m+1.02,.41,2.71,.025,dark);
        for(let j=0;j<8;j++){
            const y=.47+j*.262;
            panel(m+1.02,L-.23,y,y+.038,.025,shadow);
        }
        for(const u of [.16,.29*L,m-1.08,m+1.08,L-.17])box(u-.06,u+.06,y0,3.1,.04,.15,timber);
        box(0,L,3.13,h,.004,.138,shadeRgb(iron,.64));
        const l=m-1.65,r=L-.1;
        solid.face4(at(l,3.13,.14),at(r,3.13,.14),at(r,2.8,.87),at(l,2.8,.87),iron,[0,1,0]);
        box(l,r,2.72,2.81,.81,.87,trim);
        for(let j=0;j<27;j++){
            const u=l+.085+j*(r-l-.17)/26;
            panel(u-.024,u+.024,2.72,2.81,.88,iron);
        }
        // The little white receiver is distinct from the pink wall behind.
        const u=.81*L, rim=t=>at(u+.264*Math.cos(t),3.185+.296*Math.sin(t),.405);
        box(u-.03,u+.03,3.19,3.26,.14,.4,dark);
        for(let i=0;i<12;i++)detail.face3(at(u,3.185,.38),rim(i*Math.PI/6),rim((i+1)*Math.PI/6),trim,[nx,0,nz]);
    }else if(id==='w1481306885'){
        panel(0,L,y0,.59,.014,shadeRgb(wall,.39));
        for(const u of [.246*L,.731*L])square(u,1.21,1.27);
        box(0,L,2.96,3.067,.006,.105,shadeRgb(wall,.73));
        box(0,L,h-.13,h,.005,.134,iron);
    }else if(id==='w1481331133'){
        panel(.53,L-.46,3.23,5.24,.014,dark);
        panel(.62,L-.55,3.31,5.15,.03,glass);
        box(.26,L-.21,3.02,3.183,.002,.744,shadeRgb(wall,.71));
        for(const u of [.34,L/2,L-.29])box(u-.051,u+.051,3.183,5.38,.035,.174,iron);
        box(.28,L-.22,3.186,3.85,.58,.692,timber);
        for(let i=1;i<5;i++)panel(.28,L-.22,3.186+.13*i,3.202+.13*i,.702,dark);
        box(.23,L-.17,3.85,3.91,.555,.73,dark);
        for(const u of [.33,L-.28])box(u-.048,u+.048,3.91,5.338,.615,.711,iron);
        box(.067,L-.04,5.33,5.48,.005,.899,iron);
        box(0,L,h-.11,h,.01,.26,dark);
    }else{
        // Punct Termic. Two darker breaks in the pale south return.
        panel(0,L,y0,.48,.015,shadeRgb(wall,.69));
        for(const u of [.53*L,.763*L]){
            panel(u-1.43,u+1.43,y0,3.52,.027,shadeRgb(iron,.66));
            panel(u-1.32,u+1.32,y0,3.4,.044,iron);
            panel(u-.035,u+.035,y0,3.4,.061,dark);
        }
        box(0,L,h-.14,h,.005,.177,iron);
    }
    return true;
}

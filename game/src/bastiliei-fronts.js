// Street-side details for the joined buildings in research/route-profiles.md.
// Select the pin AND its surveyed edge. Other walls keep the atlas windows.
import { rgb, shadeRgb } from './geobuild.js';

const edges = {
    4875:[3], 8648:[3],
    7849:[12.5], 7853:[12], 7859:[10], 7868:[7],
    8714:[1.44,3], 8715:[1], 8720:[2,4], 8721:[0],
    8256:[11], 8724:[1.42], 8726:[1], 8827:[3.5], 8829:[3], 8832:[5],
};

export function bastilieiFront(mb,detail,wing,start,x,z,u,v,nx,nz,wall,shopTop) {
    const pin=wing.pin;
    if (!edges[pin]?.includes(start)) return false;
    const length=Math.hypot(u-x,v-z), dx=(u-x)/length, dz=(v-z)/length;
    const yaw=Math.atan2(dx,dz), top=wing.h-wing.rise;
    const at=(s,h,d)=>[x+dx*s+nx*d,h,z+dz*s+nz*d];
    const block=(s,y,w,h,d,tint,offset=d*.45)=>
        detail.box(x+dx*s+nx*offset,y,z+dz*s+nz*offset,d,h,w,yaw,tint);
    const band=(y,h,d,tint)=>block(length/2,y,length,h,d,tint);
    const shadow=shadeRgb(wall,.61), stone=rgb('#d9c7ad'), timber=rgb('#60382b');
    const iron=rgb('#493f39'), dark=rgb('#34353a'), light=rgb('#e4dfd3');
    const windowBay=(s,y,w,h,frame,offset=0)=>{
        // Sample inside one of the 2 × 2 tall panes of civic tile 10.
        // The wall batch supplies recessed glass, interiors and night light
        // even when the narrow timber rails fade at the detail distance.
        const [ax,,az]=at(s-w/2+.072,0,.116+offset), [bx,,bz]=at(s+w/2-.072,0,.116+offset);
        const U=Math.round(s)*.5, V=Math.floor(y*.35)*.5;
        mb.wall(ax,az,bx,bz,y+.07,y+h-.07,nx,nz,light,U+.13,U+.37,V+.08,V+.42,10);
        block(s,y,w,h,.10,frame,.04+offset);
        block(s,y+.08,.049,h-.16,.04,frame,.138+offset);
        block(s,y+h*.72,w-.15,.048,.04,frame,.142+offset);
        block(s,y-.07,w+.23,.085,.18,frame,.08+offset);
    };
    const arch=(s,y,width,tint,offset,half=false)=>{
        const center=at(s,y,offset);
        const curve=j=>at(s+Math.cos(j*Math.PI/8)*width*.5,y+Math.sin(j*Math.PI/8)*width*.5,offset);
        for(let j=0;j<(half?8:16);j++) mb.face3(center,curve(j),curve(j+1),tint,[nx,0,nz]);
    };

    // The wall behind the details stays solid, including at the garage.
    mb.wall(x,z,u,v,shopTop,top,nx,nz,wall);
    if (!shopTop) band(0,.51,.057,shadow);
    if (pin===8648) {
        // Looking east from the drive, the ribbed metal doors span the back.
        band(top-.08,.085,.26,iron);
        const width=length-.52;
        block(length/2,0,width+.15,2.42,.11,iron);
        for(let j=0;j<2;j++) {
            const s=length/2+(j-.5)*width/2;
            block(s,.04,width/2-.05,2.29,.08,wall,.14);
            for(let i=-10;i<=10;i++) block(s+i*width/43,.05,.024,2.27,.035,shadeRgb(wall,.8),.18);
        }
        block(length/2,1.08,.22,.074,.07,stone,.22);
        return true;
    }
    if (pin===4875) {
        // Gina Patrichi 6. Two rounded openings and a right-hand entrance
        // below a three-bay white loggia. The top of the stairs is the plinth.
        const ivory=rgb('#eeeae0'), m=length/3, door=length*.81;
        band(0,.8,.21,stone);
        band(.78,.12,.27,ivory);
        const mortar=shadeRgb(wall,1.14);
        for(let i=0;i<18;i++) band(.94+i*.142,.027,.008,mortar);
        for (const t of [.18,.49]) {
            const s=t*length;
            block(s,.9,3.08,1.08,.19,ivory);
            arch(s,1.98,3.08,ivory,.178,true);
            block(s,.9,2.44,1.08,.22,timber);
            arch(s,1.98,2.44,timber,.22,true);
            block(s,.96,2.23,1.02,.09,dark,.231);
            arch(s,1.98,2.23,dark,.278,true);
            block(s,.95,.064,2.12,.064,timber,.298);
            block(s,1.96,2.27,.055,.064,timber,.298);
            block(s,.88,3.25,.1,.37,ivory);
        }
        block(door,.87,2.85,2.58,.23,ivory);
        block(door,.88,2.24,2.28,.12,iron,.26);
        for (const side of [-1,1]) {
            block(door+side*.53,1,1,2.04,.07,timber,.34);
            block(door+side*.11,1.75,.05,.31,.06,stone,.38);
            block(door+side*1.64,2.18,.13,.37,.28,iron);
        }
        for (let i=0;i<6;i++) block(door,0,3.34,.15*(i+1),.24,ivory,1.52-.24*i);
        block(door,0,3.34,.9,.2,stone,.1);
        band(3.52,.33,.27,ivory);
        band(3.83,top-3.83,.11,ivory);
        for(let i=0;i<3;i++){
            const s=(i+.5)*m;
            block(s,3.98,m-.65,1.86,.053,shadow,.12);
            block(s,4.09,m-.98,1.7,.049,timber,.17);
            block(s,4.13,m-1.17,1.56,.042,dark,.22);
            for(const shift of [-.9,.9]) block(s+shift,4.19,.073,1.53,.036,timber,.26);
            block(s,5.3,m-1.17,.055,.036,timber,.26);
            for(let j=-3;j<=3;j++)block(s+j*.535,3.93,.25,.38,.22,ivory,.38);
        }
        for(let i=0;i<=3;i++) {
            const s=.31+i*(length-.62)/3;
            for(const shift of [-.13,.13])block(s+shift,3.78,.19,2.17,.38,ivory,.38);
            block(s,5.81,.7,.23,.55,ivory,.31);
        }
        band(3.73,.22,.6,ivory);
        band(4.28,.097,.6,ivory);
        band(top-.31,.32,.69,ivory);
        band(top-.04,.08,.94,iron);
        return true;
    }
    if (pin===7849 || pin===7853) {
        // Constantin Coandă 26 and 28. The higher house has two roundels
        // over its windows. A square relief runs across its neighbour.
        const high=pin===7853, base=high ? .87 : .79;
        band(top-.16,.17,.57,timber);
        band(top-.79,.063,.13,stone);
        band(top-.87,.043,.086,shadow);
        for (const t of [.26,.74]) {
            const s=t*length,w=high?1.49:1.35, h=top-base-1.13;
            block(s,base-.19,w+.35,h+.39,.075,stone);
            windowBay(s,base,w,h,timber,.078);
            block(s,top-1.02,w+.5,.11,.18,light);
            if (high) {
                arch(s,top-.63,.39,stone,.09);
                arch(s,top-.59,.23,shadow,.12);
                block(s,.25,.57,.23,.087,dark);
            }
        }
        for(let k=0;k<8;k++) {
            block((k+.5)*length/8,top-.29,.083,.17,.44,timber);
            if (!high) {
                block((k+.5)*length/8,top-.69,.43,.36,.081,stone);
                block((k+.5)*length/8,top-.64,.31,.26,.064,wall,.092);
            }
        }
        return true;
    }
    if (pin===7859) {
        // Garage gate between the taller street fronts.
        const w=Math.min(4.2,length*.84);
        block(length/2,0,w,top-.39,.16,timber);
        for(let i=1;i<12;i++) block((length-w)/2+i*w/12,0,.025,top-.39,.031,iron,.164);
        block(length/2,0,.055,top-.39,.042,stone,.18);
        band(top-.2,.13,.27,shadeRgb(wall,1.18));
        return true;
    }
    if (pin===8256) {
        for(const t of [.27,.73]) windowBay(length*t,1.02,1.37,1.95,timber);
        band(top-.29,.23,.71,timber);
        band(top-.86,.62,.16,shadeRgb(wall,.68));
        for(let k=0;k<8;k++) block((k+.5)*length/8,top-.8,.078,.52,.39,timber);
        for(const t of [.052,.948]) for(let k=0;k<8;k++)
            block(length*t,.53+.38*k,k%2 ? .54 : .69,.37,.12,shadeRgb(wall,1.06));
        return true;
    }
    if (pin===7868) {
        // The short Alecsandri front projects over its entrance.
        const w=length*.61;
        windowBay(.35*length,1.19,1.23,2.05,light);
        block(.64*length,0,1.31,3.24,.16,timber);
        block(.64*length,3.22,1.71,.22,.19,stone);
        for (const t of [.36,.64]) {
            windowBay(length*t,4.66,1.23,2.02,light);
            block(length*t,6.83,1.5,.19,.17,light);
        }
        block(length/2,4.18,w,.24,.96,stone);
        block(length/2,4.39,w,.77,.13,stone,.821);
        for(const s of [-1,1]) {
            block(length/2+s*(w-.13)/2,4.39,.13,.77,.88,stone);
            block(length*(.5+.44*s),0,.074,top,.13,timber);
        }
        band(top-.23,.22,.91,timber);
        return true;
    }
    if (pin===8714) {
        // The return at the south end has balconies. The centre has thin
        // pilasters between five bays and the sill line becomes continuous.
        const balconies=start===3, n=balconies?3:5, pitch=(top-.48)/7;
        for(let j=0;j<7;j++){
            const y=.47+j*pitch;
            for(let i=0;i<n;i++) windowBay((i+.5)*length/n,y+.62,length/n*.71,1.62,light);
            if (balconies && j>=1 && j<=4) {
                block(.55*length,y+.18,length*.82,.16,.95,stone);
                block(.55*length,y+.33,length*.82,.69,.15,wall,.83);
                block(.55*length,y+1.04,length*.83,.046,.093,iron,.83);
            }
        }
        if (!balconies) for(let k=0;k<=n;k++)
            block(.17+k*(length-.34)/n,pitch+.58,.185,pitch*5-.3,.25,light);
        band(top-.27,.22,.53,shadow);
        return true;
    }
    if (pin===8715) {
        const plinth=rgb('#7f7367'), mid=length*.38, w=length*.53;
        band(0,1.93,.13,plinth);
        block(length*.84,0,2.34,2.76,.18,timber);
        arch(length*.84,2.76,2.34,timber,.179,true);
        for (const y of [4.12,7.12,9.48]) windowBay(length*.84,y,1.25,.94,stone);
        windowBay(mid,2.86,w,1.68,stone);
        block(mid,5.58,w+.35,2.68,1.14,wall);
        block(mid,6.44,w+.44,.13,1.22,stone);
        for(let i=0;i<4;i++){
            const s=mid+(i-1.5)*w/4;
            block(s,6.58,w/5,.78,.084,dark,1.102);
            arch(s,7.36,w/5,dark,1.145,true);
            windowBay(s,9.36,w/5,.99,light);
            block(s,5.08,.16,.53,.96,shadow);
        }
        band(top-.18,.16,.56,iron);
        return true;
    }
    if (pin===8720) {
        const glass=rgb('#45546a');
        for(let i=0;i<8;i++) {
            block(length/2,i*2.46+.22,length-.2,2.32,.17,i===0?iron:glass);
            block(length*.56,i*2.46+.16,.049,2.44,.046,dark,.17);
        }
        for(const s of [.13,length-.13]) block(s,.18,.24,top-.18,.41,dark);
        return true;
    }
    if (pin===8721) {
        const base=rgb('#d2cdc1'), pitch=2.59;
        for(let k=0;k<7;k++){
            const y=.39+k*pitch;
            windowBay(length*.38,y+.61,2.5,1.62,light);
            if(k<2 || k>5) continue;
            // Rounded fronts return to the wall at each end.
            const point=(t,h)=>at(length*.44+(length*.36)*Math.sin(t),h,1.14*Math.cos(t));
            for (let j=0;j<12;j++) {
                const a=(j-6)*Math.PI/12,b=(j-5)*Math.PI/12;
                const mid=at(length*.44,y,0);
                if(j%2===0) block(length*(.44+.36*Math.sin(a)),y+.64,.043,.33,.043,iron,1.14*Math.cos(a));
                mb.face3(mid,point(a,y),point(b,y),base,[0,-1,0]);
                mb.face3(at(length*.44,y+.14,0),point(a,y+.14),point(b,y+.14),base,[0,1,0]);
                for(const [lo,hi,col] of [[y,y+.66,base],[y+.79,y+.833,iron],[y+.94,y+.987,iron]]) {
                    const p=point(a,lo),q=point(b,lo);
                    const ex=q[0]-p[0], ez=q[2]-p[2], side=Math.sign(ez*nx-ex*nz)/Math.hypot(ex,ez);
                    mb.wall(p[0],p[2],q[0],q[2],lo,hi,side*ez,-side*ex,col);
                }
            }
        }
        return true;
    }
    if (pin===8724) {
        // Four vertical axes, with the entrance on the right.
        for(let k=0;k<4;k++){
            const s=(k+.5)*length/4;
            if(k===3)block(s,.17,1.45,2.53,.16,iron);
            else windowBay(s,.91,1.25,1.92,light);
            windowBay(s,4.14,1.25,2.02,light);
            block(s,6.24,1.31,.14,.17,light);
        }
        band(top-.24,.21,.38,iron);
        return true;
    }
    if (pin===8726) {
        for(let i=0;i<3;i++){
            const s=(i+.5)*length/3;
            for(const y of shopTop ? [3.86] : [1.05,3.86]) {
                windowBay(s,y,1.44,1.27,iron);
                arch(s,y+1.24,1.44,iron,.1,true);
                arch(s,y+1.24,1.27,rgb('#4a525a'),.13,true);
                block(s,y+1.24,.054,.64,.04,iron,.15);
            }
        }
        band(top-.19,.15,.33,iron);
        return true;
    }
    if (pin===8832) {
        windowBay(.82*length,2.24,1.02,4.1,timber);
        block(.82*length,.28,1.15,1.83,.12,timber);
        for(const y of [1.63,4.39]) for(const t of [.21,.54])
            windowBay(length*t,y,1.79,1.39,timber);
        block(length*.371,3.35,length*.64,.68,.75,stone);
        block(length*.371,4.04,length*.64,.046,.12,iron,.68);
        band(top-.21,.19,.29,stone);
        return true;
    }
    // Paired façades at 49 and 51. The lower house has ochre quoins
    // and the taller neighbour has a balcony.
    const lower=pin===8827;
    band(top-.23,.19,.51,timber);
    band(top-.47,.068,.15,stone);
    for(let j=0;j<wing.rows;j++) {
        const n=lower ? 2 : 4;
        for(let i=0;i<n;i++) {
            const s=(i+.5)*length/n,y=.86+j*2.84;
            windowBay(s,y,lower?1.66:1.17,lower?1.94:1.87,lower?timber:light);
            block(s,y+2.01,lower?2.18:1.58,.17,.24,stone);
        }
    }
    if(lower) for (const t of [.039,.5,.961]) for(let k=0;k<7;k++)
        block(length*t,.56+.39*k,k%2 ? .56 : .69,.35,.13,stone);
    else {
        block(1.29,3.36,2.31,.21,.92,stone);
        block(1.29,3.55,2.31,.67,.14,stone,.81);
        for(const s of [.2,2.38]) block(s,3.55,.13,.67,.89,stone);
    }
    return true;
}

// One Main Street, Bellevue. See research/one-main.md for the street
// photographs and the distinction between the upper frame and retail base.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

// Packed south elevation, from west to east, including its returns.
// The back and long flank elevations retain the district treatment.
const front=[
    [-848.0332,465.6542],[-846.1421,465.6542],[-846.1571,467.9657],
    [-831.9215,468.1102],[-815.5248,468.288],[-815.5548,464.4762],
    [-811.9602,464.4984],[-808.1331,464.5095],[-808.043,468.4103],
    [-801.4618,468.4214],[-798.6702,468.4325],[-798.6627,464.8985],
    [-795.0982,464.854]
];
const glass=TILE.glass+16*14;
const pane=rgb('#a5becc'), smoke=rgb('#718fa0'), steel=rgb('#3d4850');
const rail=rgb('#44565c'), screen=rgb('#86a0a5'), slab=rgb('#d9d6c9');
const brick=rgb('#945641'), dark=rgb('#394347'), shop=rgb('#809698');

// Each array partitions one continuous run between two actual OSM nodes.
// Only the wide projecting window groups have a stack of balconies.
const runs=[
    [1],[1],[.33,.39,.28],[.27,.35,.38],[1],[1],[1],[1],[.55,.45],[1],[1],[1],
];
const balconies=[[2,0],[2,2],[3,1],[3,2],[8,0]];

export function emitOneMain(mb,detail,{ax,az,bx,bz,L,nx,nz,y0,h},colour,bays){
    if(![ax,az,bx,bz,L,nx,nz,y0,h].every(Number.isFinite) ||
        Math.abs(h-36)>.01 || Math.abs(y0)>.2)return false;
    const forward=(bx-ax)*nz-(bz-az)*nx>0;
    const [x,z,X,Z]=forward?[ax,az,bx,bz]:[bx,bz,ax,az];
    const k=front.findIndex(([a,b])=>Math.hypot(x-a,z-b)<.025);
    if(k<0 || k===front.length-1 || Math.hypot(X-front[k+1][0],Z-front[k+1][1])>.025 ||
        Math.hypot(x+L*nz-X,z-L*nx-Z)>.01)return false;

    const point=(u,y,d)=>[x+nz*u+nx*d,y,z-nx*u+nz*d];
    const yaw=Math.atan2(nz,-nx);
    // The reflective atlas is four lights wide by two rows. One strip
    // spans all nine storeys. No pane restarts half-way round a bay.
    function panel(a,b,lo,hi,d,col,panes=0,rows=1){
        mb.wall(x+nz*a+nx*d,z-nx*a+nz*d,x+nz*b+nx*d,z-nx*b+nz*d,
            lo,hi,nx,nz,col,0,panes/4,0,rows/2,panes?glass:-1);
    }
    function box(a,b,y,rise,back,d,col){
        const [cx,,cz]=point((a+b)/2,y,(back+d)/2);
        detail.box(cx,y,cz,d-back,rise,b-a,yaw,col);
    }
    function guard(a,b,y,d){
        // Steel cap and posts, with a low blue-grey glass strip. Leave
        // the upper section open so the windows remain visible behind it.
        panel(a,b,y+.082,y+.625,d,screen);
        panel(a,b,y+.953,y+1.011,d+.019,rail);
        for(const t of [0,.5,1]){
            const u=a+.044+t*(b-a-.088);
            panel(u-.027,u+.027,y,y+1.007,d+.026,rail);
        }
        for(const s of [-1,1]){
            const side=s<0?a:b,out=[s*nz,0,-s*nx];
            const at=(v,w)=>point(side,y+v,w);
            detail.face4(at(.952,.062),at(.952,d),at(1.01,d),at(1.01,.062),rail,out);
            detail.face4(at(.083,.062),at(.083,d),at(.625,d),at(.625,.062),screen,out);
        }
    }

    const entrance=k===5 || k===6;
    const retail=4.55, cap=h-.487, rise=(cap-retail)/9;
    const light=shadeRgb(colour,1.14),shade=shadeRgb(colour,.79);
    const divisions=runs[k];
    panel(0,L,y0,retail,0,brick);
    panel(0,L,retail,h,0,colour);
    let a=0;
    for(const [j,fraction] of divisions.entries()){
        const b=a+fraction*L, width=b-a;
        const deck=balconies.some(([face,bay])=>face===k && bay===j);
        const inner=deck || entrance;
        const side=inner?.139:Math.min(.424,width*.128);
        const l=a+side,r=b-side;
        const panes=Math.max(1,Math.round((r-l)/1.246));

        panel(l,r,y0+.111,retail-.472,.032,shop,Math.max(2,panes));
        panel(l,r,3.322,3.418,.102,dark);
        panel(l,r,retail-.572,retail-.175,.058,steel);
        if(nz>.9)box(a,a+.13,y0,retail-y0,-.004,.151,brick);
        if(entrance){
            // The entrance canopy stops inside the deep recess in plan.
            box(a,b,3.427,.176,.012,2.026,steel);
            box(a,b,3.429,.041,1.945,2.049,slab);
            box(l,r,y0,.128,.008,.254,slab);
            panel((l+r)/2-.054,(l+r)/2+.054,y0,3.33,.073,steel);
        }else if(nz>.9 && r-l>2){
            box(l,r,3.61,.142,.019,.894,steel);
            // The retail programme is documented, the individual leases
            // are not. Keep neutral displays behind the metal mullions.
            const [px,py,pz]=point((l+r)/2,y0+.16,.071);
            bays.push({x:px,y:py,z:pz,yaw:Math.atan2(nx,nz),width:r-l-.076,
                height:3.322-py,slot:9,framed:true,fixedLayout:true,
                mappedLayout:[9,15,14,16][(k+j)%4]});
            for(let i=1;i<panes;i++){
                const u=l+(r-l)*i/panes;
                panel(u-.03,u+.03,py,3.322,.106,dark);
            }
        }

        // Lower brick piers on the western block and champagne-coloured
        // surrounds higher up. The glass continues behind projecting slabs.
        const west=k<=2;
        if(west)panel(a,b,retail,retail+rise*2,.009,brick);
        panel(l,r,retail,cap,.022,inner?smoke:pane,panes,9);
        for(let i=0;i<9;i++){
            const y=retail+rise*i, top=y+rise;
            const lower=west && i<2;
            panel(l,r,top-.538,top,.047,inner?steel:lower?brick:shade);
            if(deck){
                panel(l,r,top-.128,top,.055,lower?brick:light);
                const d=1.044+(k===2 && j===0 && i===4?.48:0);
                box(l-.046,r+.046,y,.162,.009,d,slab);
                guard(l+.028,r-.028,y+.162,d-.037);
            }else{
                panel(l,r,y,y+.166,.057,lower?brick:light);
            }
        }
        if(!inner){
            box(a+.032,l,retail+(west?2*rise:0),cap-retail-(west?2*rise:0),.004,.14,light);
        }
        a=b;
    }
    box(0,L,retail-.215,.233,.009,.297,shade);
    box(0,L,cap-.149,.231,.009,.529,light);
    panel(0,L,cap+.082,h,.022,colour);
    return true;
}

// Palatul Poștelor. Source overlays, photographs and estimates in
// research/mnir-portico.md. Model coordinates use the landmark anchor.

const ashlar='#ddceb4', capital='#e9ddc4', recess='#97866f', stone='#ccbaa0',
    step='#c6bba8', bronze='#4c4033', oak='#593723', pane='#657481', lead='#75736d';
const north=-27.87, south=23, middle=(north+south)/2, pitch=(south-north)/11;
const treads=9, lower=3, rise=.18, run=.303, landing=treads*rise, apron=-50.92, toe=apron-treads*run;
const columns=Array.from({length:10},(_,i)=>north+(i+1)*pitch);

// r19919941 follows the full portico at roof height. Below it, the
// w657426439 / w657426440 joint locates the recessed entrance wall.
export function museumRecess(p) {
    const i=p.findIndex(([x,z])=>x===-48.69 && z===north);
    if(i<0 || p[i+1]?.[0]!==-48.93 || p[i+1][1]!==south)
        throw new Error('Review MNIR portico against the revised outline');
    return [...p.slice(0,i+1),[-43.58,north],[-43.58,south],...p.slice(i+1)];
}

// A window on the west elevation. Build the segmental heads, deep
// reveals and timber lights as part of the same masonry draw.
function light(b,x,z,sill,width,height,arch=0,door=false) {
    const hw=width/2, top=sill+height-arch, trim=.14, normal=[-1,0,0];
    const plane=(xx,z0,y0,z1,y1,c)=>b.quad([xx,y0,z0],[xx,y0,z1],[xx,y1,z1],[xx,y1,z0],c,'m',normal);
    plane(x,z-hw,sill,z+hw,top,door?oak:pane);
    if(!door)plane(x-.012,z-hw,sill+(top-sill)*.68,z+hw,top,'#81909b');
    for(const side of [-1,1]) {
        b.box(x-.04,sill,z+side*(hw+.065),.24,height-arch,trim,stone);
        plane(x-.022,z+side*(hw-.074)-.061,sill,z+side*(hw-.074)+.061,top,oak);
    }
    if(arch){
        const edge=(t,d,dx)=>[x-dx,top+(arch+d)*Math.sin(t),z+(hw+d)*Math.cos(t)];
        for(let j=0;j<10;j++){
            const t=j*Math.PI/10,u=t+Math.PI/10;
            b.tri([x,top,z],edge(t,0,0),edge(u,0,0),door?pane:'#81909b','m',normal);
            b.quad(edge(t,0,.067),edge(t,trim,.067),edge(u,trim,.067),edge(u,0,.067),
                j===4||j===5?capital:stone,'m',normal);
            if(door && j%2===0 && j>0) {
                const p=edge(t,0,.026);
                b.quad([x-.026,top,z-.025],[p[0],p[1],p[2]-.025],
                    [p[0],p[1],p[2]+.025],[x-.026,top,z+.025],bronze,'m',normal);
            }
        }
        b.box(x-.11,top+arch-.16,z,.32,.41,.31,capital);
    } else b.box(x-.055,top,z,.25,.14,width+.27,stone);
    const panes=door?2:width>2.2?4:2;
    for(let i=1;i<panes;i++){
        const dz=z+width*i/panes-hw;
        plane(x-.033,dz-.046,sill,dz+.046,top,oak);
    }
    plane(x-.046,z-hw,sill+(top-sill)*.68,z+hw,sill+(top-sill)*.68+.1,oak);
    if(arch)plane(x-.04,z-hw,top-.065,z+hw,top+.018,oak);
    if(door){
        for(const sign of [-1,1]){
            const mid=z+sign*width*.25;
            plane(x-.017,mid-width*.182,sill+.87,mid+width*.182,top-.18,'#49515a');
            b.box(x-.08,sill+1.04,z+sign*.12,.072,.34,.052,'#bca067');
        }
    } else b.box(x-.086,sill-.13,z,.34,.13,width+.43,capital);
}

function column(b,z) {
    const x=-49.09;
    const block=(y,w,h,c)=>b.box(x,y,z,w,h,w,c);
    block(landing,2.55,.32,stone);
    block(landing+.32,2.21,1.57,ashlar);
    block(landing+1.89,2.46,.22,stone);
    block(landing+2.11,2.58,.13,capital);
    b.cyl(x,landing+2.24,z,.88,1.12,.29,stone,14);
    b.cyl(x,landing+2.53,z,.805,.899,9.17,ashlar,16,{open:true});
    b.cyl(x,landing+11.7,z,.91,.805,.18,capital,14);
    b.cyl(x,landing+11.88,z,1.09,.91,.4,stone,14);
    block(landing+12.28,2.26,.22,capital);
    b.col(x,z,1.275,1.275,0,{y0:landing,y1:landing+12.50});
}

function stairs(b,base) {
    // Each riser meets the one above. The inner ends extend beneath the
    // landing. The walking surface uses the same constants and rotation.
    b.box((apron-43.38)/2,base,middle,-43.38-apron,landing-base,south-north,step);
    for(let i=-lower;i<treads;i++) {
        const x=toe+i*run, y=(i+1)*rise, w=south-north;
        b.box(x+run/2,base,middle,run,y-.04-base,w,i%2?'#9f917e':'#a99a85');
        b.box(x+run/2-.012,y-.04,middle,run+.024,.04,w,step);
    }
    for(const z of [middle-2.42,middle+2.42]){
        for(const i of [-1,4,8]){
            const x=toe+(i+.48)*run;
            b.strut([x,(i+1)*rise,z],[x,(i+1)*rise+.94,z],.057,.057,bronze);
        }
        for(const h of [.55,.94])
            b.strut([toe-.52*run,h,z],[apron-.52*run,landing+h,z],.063,.063,bronze);
    }
}

function portal(b,base) {
    stairs(b,base);
    for(const z of columns)column(b,z);
    // Barrel openings under the covered gallery. Glazed lunette above
    // each paired door, then the timber transoms behind the column row.
    for(let i=0;i<11;i++){
        const z=north+(i+.5)*pitch;
        light(b,-43.618,z,landing,2.68,5.08,1.33,true);
        light(b,-46.85,z,9.135,3.39,4.18,.38);
        light(b,-50.06,z,16.46,2.58,2.51);
    }
    for(const z of columns){
        b.box(-43.85,landing,z,.62,5.39,.9,ashlar);
        b.box(-44.01,6.94,z,.93,.26,1.23,capital);
        b.box(-50.09,16.21,z,.29,3.12,.56,ashlar);
        b.box(-50.21,18.98,z,.47,.3,.78,capital);
    }
    b.box(-45.11,7.13,middle,3.4,6.99,south-north,ashlar);
    b.box(-45.37,7.12,middle,3.9,.29,south-north,capital);
    b.box(-45.27,8.61,middle,3.71,.23,south-north,stone);
    b.box(-46.79,14.12,middle,6.43,6.44,south-north,ashlar);
    for(const [y,h,x,c] of [[14.12,.33,-50.36,capital],[14.47,.67,-50.12,stone],
        [15.14,.15,-50.35,capital],[15.4,.27,-50.65,capital],[16.09,.13,-50.31,stone],
        [19.22,.24,-50.26,capital],[19.91,.17,-50.4,stone],[20.32,.3,-50.54,capital]]) {
        b.box((x-44)/2,y,middle,-44-x,h,south-north,c);
    }
    for(let i=0;i<66;i++){
        const z=north+(i+.5)*pitch/6;
        b.box(-50.27,15.24,z,.47,.25,.31,capital);
        b.box(-50.19,19.48,z,.35,.36,.24,stone);
    }
    for(let i=0;i<22;i++){
        const z=north+(i+.5)*pitch/2;
        b.box(-50.15,14.5,z,.17,.62,.65,capital);
        b.box(-50.16,20.58,z,.4,.85,.39,stone);
    }
    b.box(-50.14,21.4,middle,.52,.14,south-north,capital);
    b.box(-50.15,20.63,middle,.38,.13,south-north,stone);
    for(let i=0;i<88;i++)b.box(-50.12,20.75,north+(i+.5)*pitch/8,.19,.65,.151,ashlar);
}

function pavilion(b,base,x,z,caps) {
    // Main drums w657426427/437 and the eight corner caps. The source
    // circles control the radius and centre, the vertical profile is estimated.
    const wing=18.94, face=-51.93;
    b.box(x,base,z,18.4,22.89-base,wing,ashlar);
    b.box(-51.5,base,z,.78,2.51-base,wing,stone);
    for(const sign of [-1,1]){
        const u=z+sign*6.79;
        b.box(-51.69,2.51,u,.71,19.23,5.34,ashlar);
        b.box(-51.83,2.78,u,.7,.98,4.69,stone);
        // Only the exposed joint face is visible. The other five faces
        // would sit against the pier or in gaps narrower than 4 cm.
        for(let j=0;j<29;j++){
            const y=4.1+j*.588;
            b.quad([-52.077,y,u-2.655],[-52.077,y,u+2.655],
                [-52.077,y+.034,u+2.655],[-52.077,y+.034,u-2.655],recess,'m',[-1,0,0]);
        }
        // Paired stone brackets on the two rusticated corner piers.
        for(const dz of [-1.17,1.17]){
            b.box(-52.27,20.24,u+dz,.58,1.46,.69,stone);
            b.box(-52.53,21.32,u+dz,.72,.4,.85,capital);
            b.box(-52.26,19.84,u+dz,.48,.46,.52,ashlar);
        }
        const dz=sign*8.16;
        b.box(-52.31,15.46,z+dz,.66,1.87,1.68,stone);
        for(let j=0;j<4;j++)b.box(-52.48,14.32+j*.29,z+dz,.77,.235,.58+j*.35,capital);
        b.box(-52.57,17.28,z+dz,.8,.31,2.03,capital);
        b.box(-52.16,5.87,z+sign*5.52,.18,1.64,1.28,'#393a36');
    }
    for(const dz of [-2.56,0,2.56]){
        light(b,face,z+dz,.37,1.76,2.18);
        light(b,face,z+dz,3.46,2.07,4.88);
        light(b,face,z+dz,9.34,2.07,4.57,.32);
        light(b,face,z+dz,16.44,2.15,3.07);
        for(let i=-2;i<=2;i++)b.box(-52.01,.41,z+dz+i*.315,.045,2.11,.038,bronze);
    }
    for(const dz of [-1.28,1.28])for(const [y,h] of [[3.28,5.36],[9.12,4.85],[16.33,3.28]]){
        b.cyl(-52.06,y,z+dz,.205,.233,h,capital,8);
        b.box(-52.11,y+h-.19,z+dz,.55,.23,.54,stone);
    }
    for(const [h,w] of [[2.84,8.59],[8.69,8.63],[14.14,8.43],[15.99,8.84],[19.89,8.63]])
        b.box(-52.08,h,z,.64,.23,w,capital);
    for(let j=-5;j<=5;j++)b.box(-52.19,15.64,z+j*.739,.42,.35,.31,stone);
    // Only the outward return faces a side street. The inner face meets the porch.
    {
        const side=Math.sign(z);
        const zp=z+side*(wing/2+.04);
        for(const dx of [-2.62,0,2.62]){
            for(const [y,h] of [[.41,2.15],[3.49,4.81],[9.39,4.49],[16.47,3.01]]){
                const face=(w,a,k,off,c)=>{
                    const l=x+dx-w/2,r=l+w,d=zp+side*off;
                    b.quad([l,a,d],[r,a,d],[r,a+k,d],[l,a+k,d],c,'m',[0,0,side]);
                };
                face(1.97,y,h,.04,pane);
                face(2,y+h*.7,.098,.09,oak);
                face(.09,y,h,.12,oak);
                b.box(x+dx,y-.19,zp,2.38,.19,.41,capital);
            }
        }
    }
    for(const [y,h,span,c] of [[21.72,.29,19.81,stone],[22.01,.28,20.45,capital],
        [22.29,.44,19.48,stone],[22.73,.31,19.93,capital]])b.box(x,y,z,span,h,span,c);
    b.cyl(x,23.04,z,6.77,6.77,.89,stone,20);
    b.dome(x,23.88,z,6.68,8.31,lead,24);
    for(let i=0;i<16;i++){
        const theta=i*Math.PI/8;
        // Follow the dome profile with a raised stone fillet. End the
        // ribbons under the lantern so none fan through its top.
        const point=(t,w)=>[x+6.77*Math.cos(t)*Math.cos(theta)-w*Math.sin(theta),23.88+8.4*Math.sin(t),
            z+6.77*Math.cos(t)*Math.sin(theta)+w*Math.cos(theta)];
        for(let j=0;j<6;j++){
            const t=j*Math.PI/12, u=Math.min(1.39,t+Math.PI/12);
            b.quad(point(t,-.093),point(t,.093),point(u,.093),point(u,-.093),
                '#b3aea0','m',[Math.cos(theta),Math.sin(t),Math.sin(theta)]);
        }
    }
    b.cyl(x,31.82,z,1.23,1.53,.74,stone,16);
    b.dome(x,32.55,z,1.12,1.13,'#95948a',12);
    for(const [cx,cz] of caps){
        b.cyl(cx,23.04,cz,1.1,1.1,.55,stone,12,{open:true});
        b.dome(cx,23.58,cz,1.1,.77,capital,12);
    }
}

// From Strada Poștei, the November 2019 photo ray falls in the
// 3.9 m return beside the rounded corner. Its precise axis is estimated.
const postei=-55;
function posteiEntrance(b){
    const z=postei;
    const panel=(x,y,dz,w,h,c)=>b.quad([x,y,z+dz-w/2],[x,y+h,z+dz-w/2],
        [x,y+h,z+dz+w/2],[x,y,z+dz+w/2],c,'m',[1,0,0]);
    b.box(50.75,-.45,z,.13,6.98,3.86,'#d4c8b6');
    for(let j=0;j<10;j++)panel(50.827,.73+j*.6,0,3.85,.029,recess);
    b.box(51.35,-.3,z,1.38,.56,1.85,step);
    b.box(51.13,.26,z,.94,.15,1.85,stone);
    b.box(50.9,.41,z,.17,3.12,1.72,'#402d22');
    panel(51,2.95,0,1.53,.48,'#31373b');
    panel(51.035,3.01,0,.31,.29,'#c8a86c');
    panel(51.012,.41,0,.095,2.54,bronze);
    for(const sign of [-1,1]){
        const u=z+sign*1.17;
        b.box(51.14,-.41,u,.63,1.04,.61,stone);
        b.box(51.17,.63,u,.66,.1,.65,capital);
        b.cyl(51.17,.73,u,.25,.3,.17,stone,12);
        b.cyl(51.17,.90,u,.21,.239,2.71,ashlar,12,{open:true});
        b.cyl(51.17,3.61,u,.296,.216,.18,capital,12);
        b.box(51.17,3.79,u,.66,.11,.62,stone);
        b.col(51.14,u,.32,.31,0,{y0:-.41,y1:3.9});
        const dz=sign*.411;
        panel(51.01,1.04,dz,.49,1.53,'#4e5d65');
        panel(51.01,.55,dz,.46,.33,'#281c16');
        for(const offset of [-.13,0,.13])panel(51.034,1.04,dz+offset,.028,1.53,'#28252a');
        for(const y of [1.21,1.79,2.41])panel(51.047,y,dz,.5,.04,'#28252a');
        b.strut([51.048,1.79,z+dz-.19],[51.048,2.01,z+dz],.04,.04,bronze);
        b.strut([51.048,2.01,z+dz],[51.048,1.79,z+dz+.19],.04,.04,bronze);
    }
    b.box(51.08,1.26,z+.085,.086,.22,.04,'#bfa270');
    b.box(51.1,3.9,z,.87,.38,2.94,stone);
    b.box(51.1,4.28,z,1,.16,3.23,capital);
    for(let j=-9;j<=9;j++)b.box(51.55,4.16,z+.147*j,.15,.12,.073,capital);
    const peak=[51.54,5.14,z];
    b.tri([51.54,4.44,z-1.61],[51.54,4.44,z+1.61],peak,stone,'m',[1,0,0]);
    for(const sign of [-1,1]){
        const eave=[51.54,4.44,z+sign*1.61];
        b.strut(eave,peak,.13,.14,capital);
        b.strut([51.56,4.49,z+sign*1.08],[51.56,4.94,z],.071,.069,ashlar);
        b.quad(eave,peak,[50.77,5.14,z],[50.77,4.44,eave[2]],step,'m',[0,1,0]);
    }
}

export function museumFront(b,base) {
    portal(b,base);
    posteiEntrance(b);
    pavilion(b,base,-42.13,-37.28,[[-48.77,-31.1],[-35.76,-30.94],[-35.54,-43.88],[-48.32,-43.83]]);
    pavilion(b,base,-42.38,33.03,[[-48.57,26.47],[-48.99,39.23],[-35.99,39.4],[-35.79,26.45]]);
}

// Local -X points towards Calea Victoriei.
function projector({x,z},lm) {
    const c=Math.cos(lm.rotation),s=Math.sin(lm.rotation);
    return (u,v)=>[x+c*u+s*v,z-s*u+c*v];
}

// The pavement falls by about 33 cm along the flight. Anchor the entire
// structure at its high end. Lower courses emerge at the low end.
export function museumDatum(ctx,lm) {
    const pt=projector(ctx.ll(lm.lat,lm.lon),lm);
    return Math.max(...[north,middle,south].map(v=>ctx.ground.walkTop(...pt(toe-lower*run,v))));
}

// The southern pavilion reaches lower pavement than the staircase.
// Extend only the buried courses, keeping all visible levels fixed.
export function museumFoundation(ctx,lm,y) {
    const pt=projector(ctx.ll(lm.lat,lm.lon),lm);
    let base=-.45;
    for(const u of [-51.97,-42.38,-33.18])for(const v of [-46.75,-27.81,23.56,42.5])
        base=Math.min(base,ctx.ground.drawnHeightAt(...pt(u,v))-y-.061);
    return base;
}

export function museumWalk(ctx,site) {
    const {ground}=ctx, pt=projector(site,site.lm);
    const floor=(u,v,h)=>{
        const base=site.y+h;
        const top=h>0 ? base : (x,z)=>Math.max(base,ground.drawnHeightAt(x,z)+(ground.roadLift?.(x,z)??0));
        ground.addFloor([pt(u,north),pt(v,north),pt(v,south),pt(u,south)],top);
    };
    for(let i=-lower;i<treads;i++)floor(toe+i*run,toe+(i+1)*run,(i+1)*rise);
    floor(apron,-43.38,landing);
    for(const [a,b,h] of [[50.7,51.6,.41],[51.6,52.04,.26]]){
        const lo=postei-.925,hi=postei+.925;
        ground.addFloor([pt(a,lo),pt(b,lo),pt(b,hi),pt(a,hi)],site.y+h);
    }
}

// Site plans and evidence in research/calarasi-corners.md. Each seam
// runs from a mapped recess to a point on the opposite mapped edge.
import { rgb, shadeRgb } from './geobuild.js';
import { makeRoofProfile, roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { signedArea, TILE, TILE_GRID } from './world-shared.js';

export const joinedCorners = {
    // The western taper contains the low workshop. See research/calarasi-yards.md.
    w236368848: {
        outline:[[343.12,-410.2],[327.99,-410.2],[327.14,-413.58],[349.09,-420.6],[352.72,-412.97],
            [365.1,-411.89],[365.09,-413.6],[368.93,-414.01],[369.14,-415.92],[379.16,-417.22],
            [380.65,-408.5],[374.04,-407],[366.8,-404.45],[367.22,-401.04],[357.2,-399.98],
            [356.77,-409.34],[350.8,-410.18]],
        start:16, end:3, t:.42,
        sides:[{h:3,levels:1,rise:.46,roof:'#8e4d42',wall:'#dedddd',plinth:'#994c42'},
            {h:5,levels:1,rise:1.4,roof:'#99584c',wall:'#d5cabe'}],
    },
    w242107733: {
        outline:[[444.71,-362.71],[452.11,-363.77],[453.87,-362.83],[456.92,-352.51],[461.15,-354.62],
            [464.8,-342.66],[463.5,-341.02],[464.91,-336.21],[460.21,-335.27],[460.82,-333.17],
            [448.06,-330.34],[448.35,-336.69],[451.75,-337.03],[444.87,-355.22],[445.41,-356.97]],
        start:3, end:12, t:.72, modern:true,
        fronts:{0:romulusCorner,2:romulusEntry,4:romulusBands},
        sides:[{h:16,levels:6},{h:13,levels:5}],
    },
    w269823331: {
        outline:[[271,-380.19],[270.14,-386.02],[273.49,-386.44],[273.4,-393.55],[278.03,-394.66],
            [278.11,-392.95],[280.86,-392.86],[281.46,-390.98],[284.21,-391.15],[283.95,-394.57],
            [288.24,-395.43],[290.12,-383.02]],
        start:5, end:11, t:.56,
        fronts:{10:popaSoare},
        sides:[{h:5,levels:1,rise:1,roof:'#79736c'},{h:7,levels:2,rise:1.3,roof:'#765a4e'}],
    },
    w245117750: {
        outline:[[645.92,-345.2],[639.15,-325.48],[646.44,-322.71],[653.34,-321.52],[657.45,-322.17],
            [655.46,-329.45],[657.45,-333.82],[661.55,-333.95],[661.95,-339.51]],
        start:6, end:0, t:.36,
        fronts:{0:valaoriHouse,cut:valaoriVilla},
        sides:[{h:6,levels:1,rise:1.1,roof:'#acaeaa'},{h:7,levels:2,rise:1.45,roof:'#904f40',wall:'#a8a4a1'}],
    },
};

function side(ring,from,to,cut) {
    const pts = [cut];
    for (let i=from;;i=(i+1)%ring.length) {
        pts.push(ring[i]);
        if (i===to) return pts;
    }
}

// Street elevations use local metres, left to right as viewed from outside.
// Keep the main openings visible with distant trim culled. All gates are
// closed decorations on the original solid boundary.
function frontage(mb,trim,a,b,sign,wall,top) {
    const [x,z] = sign>0 ? b : a;
    const L = Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u=sign*(a[0]-b[0])/L, v=sign*(a[1]-b[1])/L;
    const n=[-v,0,u], yaw=Math.atan2(u,v);
    const at=(s,y,d)=>[x+s*u-v*d,y,z+s*v+u*d];
    const box=(s,y,w,h,d,colour,offset=0)=>{
        const [px,,pz]=at(s,y,offset+d/2);
        trim.box(px,y,pz,d,h,w,yaw,colour);
    };
    const stone=shadeRgb(wall,1.08), shade=shadeRgb(wall,.7);
    const glass=rgb('#93a2ad'), iron=rgb('#383737');
    // Sample inside one pane of the shared glass atlas. The frames here
    // follow the photographed openings, independent of the atlas grid.
    const pane=(s,y,w,h,colour,d=.035)=>{
        const l=s-w/2, r=s+w/2;
        const uv=colour ? null : [[.025,.06],[.225,.06],[.225,.44],[.025,.44]];
        mb.face4(at(l,y,d),at(r,y,d),at(r,y+h,d),at(l,y+h,d),colour||glass,n,uv ? TILE.glass : -1,uv);
    };
    const line=(s,y,end,hi,width,d,col)=>{
        const k=width/(2*Math.hypot(end-s,hi-y)), dx=(hi-y)*k, dy=(s-end)*k;
        trim.face4(at(s-dx,y-dy,d),at(end-dx,hi-dy,d),at(end+dx,hi+dy,d),at(s+dx,y+dy,d),col,n);
    };
    const window=(s,y,w,h,divisions=2,frame=stone)=>{
        pane(s,y,w,h);
        for (let i=0;i<=divisions;i++) box(s+w*(i/divisions-.5),y,.066,h,.075,frame);
        box(s,y+h,w+.12,.085,.11,frame);
        box(s,y-.1,w+.22,.1,.16,stone);
        line(s-w/2,y+h*.75,s+w/2,y+h*.75,.055,.06,frame);
    };
    const gate=(s,y,w,h)=>{
        pane(s,y,w,h*.79,rgb('#756d63'));
        for (const t of [-.5,0,.5]) box(s+t*w,y,.095,h,.13,iron);
        for (const t of [.11,.77,.91]) box(s,y+t*h,w,.07,.10,iron);
        const bars=Math.ceil(w/.18);
        for (let i=1;i<bars;i++) {
            const j=s+w*(i/bars-.5);
            line(j,y,j,y+h,.034,.113,iron);
            trim.face3(at(j-.05,y+h,.113),at(j+.05,y+h,.113),at(j,y+h+.11,.113),iron,n);
        }
    };
    const cornice=()=>{
        box(L/2,top-.2,L,.19,.22,stone);
        box(L/2,top-.35,L,.105,.13,shade);
        const count = Math.floor(L/.46);
        for (let i=0;i<count;i++) box((i+.5)*L/count,top-.32,.16,.125,.17,stone);
    };
    return {mb,trim,L,top,n,at,box,pane,line,window,gate,cornice,shade,stone,glass,iron};
}

// Ștefan Mihăileanu 11A. ARCEN 17331/53768 shows the street face,
// 17330/53767 the underside of the projecting end above the shared drive.
const mihaileanuOutline=[[652.54,-556.33],[663.57,-545.4],[669.09,-550.96],[663.36,-556.64],
    [662.1,-556.12],[659.27,-558.92],[658.08,-557.73],[655.99,-559.79]];

function mihaileanuBalcony({mb,trim,at,box,L,shade}) {
    const rail=rgb('#674840'), concrete=rgb('#a8a49c');
    const beam=(a,b,h,d,colour)=>{
        const dx=b[0]-a[0], dz=b[2]-a[2];
        trim.box((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,d,h,Math.hypot(dx,dz)+.008,Math.atan2(dx,dz),colour);
    };
    // Horizontal slab with a semicircular end. The two closed faces of
    // the fan are visible from above and below the balcony respectively.
    const r=.64, lo=4.07, hi=4.36;
    const end=(i,y,radius=r)=>at(L+radius*Math.sin(i*Math.PI/12),y,r+radius*Math.cos(i*Math.PI/12));
    const middle=at((L+.1)/2,lo,r), left=at(.1,lo,r), right=at(L,lo,r);
    mb.box(middle[0],lo,middle[2],2*r,hi-lo,L-.1,Math.atan2(right[0]-left[0],right[2]-left[2]),concrete);
    // Use shared radial cuts so the inner and outer faces stay connected.
    const band=(j,y,h,w,c)=>{
        const p=end(j+.5,y), out=[p[0]-right[0],0,p[2]-right[2]];
        const corners=t=>[end(j,t,.55+w),end(j+1,t,.55+w),end(j+1,t,.55-w),end(j,t,.55-w)];
        const a=corners(y), b=corners(y+h);
        trim.face4(a[0],a[1],b[1],b[0],c,out);
        trim.face4(a[2],a[3],b[3],b[2],c,[-out[0],0,-out[2]]);
        trim.face4(...a,c,[0,-1,0]);
        trim.face4(...b,c,[0,1,0]);
    };
    for (let j=0;j<12;j++) {
        mb.face3(right,end(j,lo),end(j+1,lo),shade,[0,-1,0]);
        mb.face3(at(L,hi,r),end(j,hi),end(j+1,hi),concrete,[0,1,0]);
        const p=end(j+.5,lo);
        mb.face4(end(j,lo),end(j+1,lo),end(j+1,hi),end(j,hi),concrete,[p[0]-right[0],0,p[2]-right[2]]);
        if (j<3) band(j,hi,.95,.08,concrete);
        else {
            band(j,hi,.22,.08,concrete);
            for (const y of [4.82,5.11]) band(j,y,.058,.025,rail);
        }
    }
    const tangent=end(4,hi);
    trim.face4(end(3,hi,.63),end(3,hi,.47),end(3,hi+.95,.47),end(3,hi+.95,.63),concrete,
        [tangent[0]-end(3,hi)[0],0,tangent[2]-end(3,hi)[2]]);
    for (const j of [7,12]) {
        const [x,,z]=end(j,hi,.55);
        trim.box(x,hi,z,.06,.82,.06,0,rail);
    }
    for (const [a,b] of [[.1,.55],[2.41,4.90],[6.85,L]]) box((a+b)/2,hi,b-a,.95,.16,concrete,1.11);
    for (const [a,b] of [[.55,2.41],[4.90,6.85]]) {
        box((a+b)/2,hi,b-a,.22,.16,concrete,1.11);
        for (const y of [4.82,5.11]) box((a+b)/2,y,b-a,.058,.05,rail,1.16);
    }
    beam(at(.18,hi,0),at(.18,hi,1.11),.95,.16,concrete);
    // Three small parallel curved bands wrap the corner above the shutters.
    for (const y of [7.05,7.16,7.27]) {
        box(L-.58,y,1.16,.067,.07,rail,.16);
        const turn=i=>at(L+.21*Math.sin(i*Math.PI/10),y,.20*Math.cos(i*Math.PI/10));
        for (let i=0;i<5;i++) beam(turn(i),turn(i+1),.067,.055,rail);
    }
}

export function emitMihaileanu(b,k,mb,trim,wall) {
    const {ring,roofProfile:p}=b;
    if (b.sourceId!=='w1072964814' || (k!==1 && k!==2) || !b.reviewedHeight || !b.reviewedNoShopfront ||
        b.h!==9 || b.levels!==2 || p?.shape!=='flat' || p.eavesM!==9 || b.minH || b.flags&1 || b.sourceColour ||
        b.assembly || b.holes?.length || b.passages?.length || b.passageSolids || b.overlapCut ||
        ring.length!==mihaileanuOutline.length || ring.some(([x,z],i)=>Math.hypot(x-mihaileanuOutline[i][0],z-mihaileanuOutline[i][1])>.08)) return false;
    const a=ring[k], q=ring[k+1], front=k===1;
    const f=frontage(mb,trim,a,q,-1,wall,9);
    const {n,L,pane,box,line,window,stone,shade}=f;
    const brown=rgb('#877260'), walnut=rgb('#4b392f'), shutter=rgb('#c3c1ba');
    mb.wall(...a,...q,.18,9,n[0],n[2],wall,0,L/4,0,2,TILE.plain);
    pane(L/2,.18,L,1.21,shade,.015);
    const start=front ? .62 : 0, stop=front ? L : L*.72;
    pane((start+stop)/2,1.39,stop-start,1.92,brown,.017);
    for (const y of [1.25,3.31]) {
        box((start+stop)/2,y,stop-start,.14,.13,stone);
        box((start+stop)/2,y+.05,stop-start,.034,.17,stone);
    }
    // End the rustication at each reveal, including the narrow side light.
    const gaps=front ? [[.68,.90],[2.83,5.04],[7.26,L]] : [[0,.44],[1.25,stop]];
    for (const [l,r] of gaps) for (let i=1;i<=5;i++) {
        const y=1.39+i*.32;
        box((l+r)/2,y,r-l,.046,.075,brown);
        line(l,y-.015,r,y-.015,.029,.045,walnut);
    }
    if (!front) {
        window(.85,1.51,.8,1.68,1,walnut);
        window(.79,4.63,.89,1.82,1);
        pane(.79,5.15,.84,1.3,shutter,.10);
        window(L*.63,4.64,.59,.63,1);
        return true;
    }
    for (const s of [5.60,6.95]) window(s,.29,1.01,.43,2,walnut);
    for (const [s,w] of [[1.86,1.91],[6.15,2.16]]) {
        window(s,1.51,w,1.68,3,walnut);
        window(s,4.57,w,1.89,3);
        for (const side of [-1,1]) box(s+side*(w/2+.05),4.57,.055,1.89,.122,shade);
    }
    for (const [s,w,drop] of [[1.22,.59,.98],[5.43,.66,.93],[6.15,.67,.54],[6.87,.66,.81]]) {
        pane(s,6.46-drop,w,drop,shutter,.094);
        for (let j=1;j<drop/.104;j++) line(s-w/2,6.46-.104*j,s+w/2,6.46-.104*j,.016,.108,shade);
    }
    box(L*.78,6.47,L*.44,2.53,.15,wall);
    box(L*.78,8.91,L*.44,.09,.19,stone);
    box(L*.28,8.50,L*.56,.084,.14,shade);
    mihaileanuBalcony(f);
    return true;
}

function popaSoare({L,pane,box,window,gate,cornice,shade,stone}) {
    const split=L*.44, bay=(L-split)/2;
    // The court is inside the same mapped outline. Show its shaded
    // entrance behind the ironwork without making a traversable opening.
    pane(split/2,0,split,3.75,rgb('#a2a5a6'),.017);
    window(split*.46,2.48,.65,1.02,2,shade);
    gate(split/2,.16,split-.17,2.11);
    pane((L+split)/2,0,L-split,.72,shade);
    for (const x of [split+.16,split+bay,L-.16]) {
        box(x,.72,.28,2.8,.095,stone);
        box(x,3.39,.42,.13,.16,stone);
    }
    for (const s of [split+bay*.5,L-bay*.5]) {
        const w=bay*.52;
        pane(s,1.1,w+.12,1.97,rgb('#58544c'));
        pane(s,1.1,w,1.92,rgb('#a8a69d'),.066);
        box(s,1,w+.29,.12,.18,shade);
        for (const t of [-1,1]) box(s+t*(w/2+.13),1.1,.15,2.34,.115,stone);
        box(s,3.03,w+.3,.105,.14,stone);
        box(s,3.17,w,.20,.07,shade);
        for (const t of [-1,0,1]) box(s+t*w*.27,3.18,.18,.18,.12,stone);
    }
    cornice();
}

function valaoriHouse({L,pane,box,line,window,cornice,shade,stone}) {
    pane(L/2,0,L,.52,shade);
    for (const s of [L*.21,L*.5,L*.79]) {
        window(s,1.06,1.13,2.04);
        for (const t of [-1,1]) {
            box(s+t*.70,1.05,.14,2.96,.12,stone);
            line(s,1.2,s+t*.49,1.95,.033,.128,stone);
            line(s,2.7,s+t*.49,1.95,.033,.128,stone);
        }
        box(s,.92,1.79,.13,.18,stone);
        box(s,3.86,1.54,.13,.15,stone);
        box(s,3.4,.36,.37,.12,stone);
    }
    box(L/2,4.23,L,.085,.135,stone);
    cornice();
}

function valaoriVilla({mb,trim,n,at,L,pane,box,window,gate,shade,stone,glass,iron,top}) {
    pane(L/2,0,L,.69,shade,.017);
    for (const [s,w,rise] of [[L*.23,1.22,.55],[L*.62,3.1,.62]]) {
        const y=2.1, radius=w/2;
        window(s,.84,w,y-.84,w>2 ? 3 : 1,iron);
        const arc=(i,d,extra=0)=>at(s+(radius+extra)*Math.cos(i*Math.PI/12),y+(rise+extra)*Math.sin(i*Math.PI/12),d);
        const uv=i=>[.125+.10*Math.cos(i*Math.PI/12),.06+.38*Math.sin(i*Math.PI/12)];
        for (let j=0;j<12;j++) {
            mb.face3(at(s,y,.035),arc(j,.035),arc(j+1,.035),glass,n,TILE.glass,[[.125,.06],uv(j),uv(j+1)]);
            trim.face4(arc(j,.135),arc(j+1,.135),arc(j+1,.135,.115),arc(j,.135,.115),stone,n);
        }
        for (const t of [-1,1]) box(s+t*(radius+.055),.78,.11,y-.78,.135,stone);
        window(s,3.54,w,1.41,w>2 ? 3 : 1,iron);
    }
    for (const s of [L*.10,L*.35,L*.83]) box(s,.68,.15,top-.68,.10,shade);
    // The entrance is behind a metal fence. Keep the visible gate
    // on the southern end of the mapped face, clear of the footpath.
    gate(L*.915,.17,L*.145,1.81);
    box(L/2,top-.15,L,.15,.21,iron);
}

function romulusCorner({L,top,window,pane,box}) {
    pane(L/2,0,L,.83,rgb('#676954'));
    for (let i=0;i<4;i++) {
        const y=1.19+i*2.89;
        window(L*.28,y,1.52,1.73);
        window(L*.70,y,2.55,1.73,i ? 4 : 3,i ? undefined : rgb('#6e5540'));
        if (i===1) pane(L*.70,y+.9,2.55,.83,rgb('#77857b'),.098);
    }
    box(L/2,top-.17,L,.17,.13,rgb('#a9aaa6'));
}

function romulusEntry({L,box,pane,line,window,stone,shade,iron}) {
    const s=L*.128;
    pane(L/2,0,L,.83,rgb('#676954'),.017);
    pane(s,.11,1.75,2.48,rgb('#252d30'));
    for (const t of [-1,1]) {
        box(s+t*.92,.12,.15,2.58,.145,stone);
        box(s+t*.54,.15,.063,2.37,.085,iron);
    }
    for (let i=0;i<14;i++) line(s-.54,.19+i*.17,s+.54,.19+i*.17,.036,.07,iron);
    box(s,2.6,2.16,.18,.35,shade);
    pane(s,3.54,1.08,8.77,rgb('#9aabb6'));
    for (let i=0;i<16;i++) line(s-.55,3.54+.54*i,s+.55,3.54+.54*i,.038,.06,shade);
    for (let i=0;i<4;i++) {
        const y=1.15+i*2.89;
        window(L*.45,y,2.27,1.99,3,i ? stone : rgb('#6e5540'));
        window(L*.725,y+.64,.58,.69,1);
        window(L*.91,y,1.23,1.78);
        if (!i) continue;
        if (i===1) {
            pane(L*.45-.38,y+.53,1.46,1.46,rgb('#77857b'),.098);
            for (let j=1;j<8;j++) line(L*.45-1.11,y+.53+.18*j,L*.45+.35,y+.53+.18*j,.025,.108,shade);
        }
        box(L*.45,y-.15,2.46,.26,.34,stone);
        for (const t of [-1,1]) box(L*.45+t*1.09,y,.054,.59,.055,iron,.25);
        for (const h of [.28,.57]) box(L*.45,y+h,2.36,.046,.052,iron,.28);
    }
}

function romulusBands({L,top,pane,box,line,stone,shade}) {
    pane(L/2,0,L,3.08,rgb('#464d50'),.017);
    // Frosted fence to the south, straight-bar gate beside the stair.
    const w=L*.68;
    pane(w/2,0,w,.72,shade);
    for (let i=0;i<2;i++) pane(w/2,.88+i*.68,w,.34,rgb('#9caeae'),.058);
    for (let j=0;j<=6;j++) box(w*j/6,.72,.055,1.52,.11,shade);
    box(L/2,2.23,L,.06,.12,shade);
    box((L+w)/2,.19,L-w,.055,.12,shade);
    for (let j=0;j<=24;j++) {
        const s=w+(L-w)*j/24;
        line(s,.19,s,2.23,.037,.09,shade);
    }
    for (let i=0;i<4;i++) {
        const y=4.06+i*3.04;
        pane(L/2,y,L,1.68);
        for (let j=0;j<=9;j++) box(.05+(L-.10)*j/9,y,.07,1.69,.09,stone);
        pane(L*.28,y,L*.35,1.68,rgb('#828382'),.103);
        box(L/2,y-.11,L,.11,.17,stone);
    }
    box(L-.35,3.09,.70,top-3.09,.14,shade);
    box(L/2,top-.16,L,.16,.15,stone);
}

function drawWall(mb,trim,a,b,sign,wall,wing,modern,top,base,front) {
    const [x,z]=a, ux=b[0]-x, uz=b[1]-z, len=Math.hypot(ux,uz);
    const nx = sign*uz/len, nz = -sign*ux/len, yaw = Math.atan2(ux,uz);
    const band = (lo,hi,col,tile=TILE.plain,panes=1,levels=1)=>{
        const [cols,rows] = TILE_GRID[tile];
        mb.wall(x,z,...b,lo,hi,nx,nz,col,0,panes/cols,0,levels/rows,tile);
    };
    const strip = (y,h,d,col)=>trim.box((x+b[0])/2+nx*d*.46,y,(z+b[1])/2+nz*d*.46,d,h,len,yaw,col);
    const dark = shadeRgb(wall,.73);
    if (base>0 || len<2.7) {
        band(base,top,wall);
        return;
    }
    if (front) {
        band(0,top,wall);
        front(frontage(mb,trim,a,b,sign,wall,top));
        return;
    }
    const foot = wing.plinth ? .34 : modern ? .48 : .79;
    band(0,foot,wing.plinth ? rgb(wing.plinth) : dark);
    band(foot,top,wall,modern ? TILE.interwar : TILE.eclectic,Math.round(len/3.28),wing.levels);
    strip(top-.18,.18,.19,modern ? wall : dark);
}

export function emitJoinedCorner(b,mb,trim,wall) {
    const plan = joinedCorners[b.sourceId], {ring,roofProfile:p} = b;
    if (!plan || !b.reviewedHeight || !b.reviewedNoShopfront || b.minH || b.flags&1 || b.assembly ||
        b.passages?.length || b.passageSolids || b.holes?.length || b.overlapCut || b.sourceRoofColour ||
        b.sourceColour || b.h!==Math.max(...plan.sides.map(s=>s.h)) || p?.totalM!==b.h ||
        p.shape!==(plan.modern ? 'flat' : 'hipped') || p.raw?.['roof:shape'] || p.originalOSM?.['roof:shape'] ||
        ring.length!==plan.outline.length || ring.some(([x,z],i)=>Math.hypot(x-plan.outline[i][0],z-plan.outline[i][1])>.08)) return null;
    const {start,end,t,sides,modern} = plan;
    const cut = ring[end].map((v,i)=>v+t*(ring[(end+1)%ring.length][i]-v));
    const parts = [side(ring,start,end,cut),side(ring,(end+1)%ring.length,(start+ring.length-1)%ring.length,cut)];
    parts[1].push(ring[start]);
    const eaves = sides.map(s=>s.h-(s.rise||0)), faces=[], colours=[], roofs=[];
    for (const [i,poly] of parts.entries()) {
        const s = sides[i], sign = Math.sign(signedArea(poly));
        const profile = makeRoofProfile({ring:poly,shape:modern ? 'flat' : 'hipped',height:s.h,heightIsTotal:true});
        const roof = roofMesh(poly,[],{...profile,totalM:s.h,eavesM:eaves[i],riseM:s.rise||0},triangulate);
        roofs.push(roof);
        for (const face of roof.faces) {
            faces.push(face);
            colours.push(rgb(s.roof || '#969491'));
        }
        const col = s.wall ? rgb(s.wall) : wall;
        for (let j=0;j<poly.length;j++) {
            const joint = j===(i===0 ? 0 : poly.length-1);
            // Close only the exposed wall above the shorter wing.
            const y = joint ? eaves[1-i] : 0;
            const front = plan.fronts?.[poly[j]===cut ? 'cut' : ring.indexOf(poly[j])];
            if (y<eaves[i]) drawWall(mb,trim,poly[j],poly[(j+1)%poly.length],sign,col,s,modern,eaves[i],y,front);
        }
    }
    if (eaves[1]>eaves[0]) roofs.reverse();
    return {faces,colours,walls:roofs.flatMap(r=>r.walls),wallNormals:roofs.flatMap(r=>r.wallNormals),
        heightAt:(x,z,r)=>roofs[0].heightAt(x,z,r) ?? roofs[1].heightAt(x,z,r)};
}

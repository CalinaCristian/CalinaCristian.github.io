// Piața Victoriei. See research/victoria-front.md. The source layers
// already include the full stone piers, terrace and entrance canopy.
const edge='#e3d8c1', pale='#efe7d5', trim='#c9bda4', recess='#a99b83', bronze='#574737';
const glass=['#49545a','#414c52','#576068','#475459'];
const out=[0,0,1];
// Centre the runners in clear openings, including between piers 9 and 10.
const runners=[-29.385,.29,26.745];

// OSM w1516914669 is one run across the arcade. Replace only the exposed
// front metre of the base and its flat top with the stepped profile. The
// original collision envelope and the four remote supports stay intact.
export function victoriaStairs(layers){
    const base=layers.find(l=>l.y0===0 && l.height===1);
    const nose=[[-36.21,21.26],[-7.44,21.17],[4.22,21.13],[33.69,21.1]];
    const same=(a,p)=>a?.[0]===p[0] && a?.[1]===p[1];
    const block=base?.polygons.find(q=>q.ring.some(a=>same(a,nose[0])));
    const i=block?.ring.findIndex(a=>same(a,nose[0]));
    const cap=base?.caps.find(q=>q.ring.length===10 && same(q.ring[0],nose[3])
        && same(q.ring[1],[33.7,19.49]) && same(q.ring[6],[-36.22,19.73]));
    if(!block || !cap || !nose.every((p,j)=>same(block.ring[i+j],p)))return;
    // Keep the new lip in front of all 17 pierced holes despite rounding
    // along the skewed mapped edge. This uses 4 cm of the stair run.
    const deck=cap.ring.slice(1,7).map(([x,z],i)=>[x,z+(i===0 || i===5 ? .04 : 0)]);
    const shape=[...block.ring.slice(0,i+1),deck[5],deck[0],...block.ring.slice(i+3)];
    return {nose,deck,faces:new Map([[block,shape],[cap,deck]])};
}

function stairFlight(b,{nose,deck}){
    const treads=5;
    const ends=[deck[5],deck[0]];
    const cuts=[...nose.map(p=>p[0]),...runners.flatMap(x=>[x-.965,x+.965])].sort((a,b)=>a-b);
    function point(x,step,level){
        const i=x<=nose[1][0]?0:x<=nose[2][0]?1:2;
        const [a,p]=nose[i],[c,q]=nose[i+1],t=step/treads;
        const u=(x-nose[0][0])/(nose[3][0]-nose[0][0]);
        const z=p+(q-p)*(x-a)/(c-a);
        const X=ends[0][0]*(1-u)+ends[1][0]*u, Z=ends[0][1]*(1-u)+ends[1][1]*u;
        return [x+(X-x)*t,level/treads,z+(Z-z)*t];
    }
    for(let i=1;i<cuts.length;i++){
        const l=cuts[i-1],r=cuts[i],runner=runners.some(x=>x>l && x<r);
        for(let j=0;j<treads;j++){
            const a=point(l,j,j+1),c=point(r,j,j+1);
            b.quad(point(l,j,j),point(r,j,j),c,a,runner?'#365746':'#c6b29a','m',out);
            b.quad(a,c,point(r,j+1,j+1),point(l,j+1,j+1),runner?'#3f6853':edge,'m',[0,1,0]);
        }
    }
}

// Take clear spans from the independent piers at the first full upper
// level, where the entrance terrace no longer joins the middle piers.
export function arcadePiers(layers){
    const level=layers.find(l=>l.y0===9);
    return level.polygons.map(({ring})=>{
        const x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);
        return {left:Math.min(...x),right:Math.max(...x),front:Math.max(...z)};
    }).filter(p=>p.left>-36 && p.right<33 && p.front>18 && p.front<20)
        .sort((a,b)=>a.left-b.left);
}

function pane(b,x,y,z,w,h,c){
    const l=x-w/2,r=x+w/2;
    b.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],c,'m',out);
}

function opening(b,x,y,z,w,h,i,lights=2){
    pane(b,x,y-.083,z,w+.198,h+.148,recess);
    pane(b,x,y,z+.029,w,h,bronze);
    for(let j=0;j<lights;j++){
        const u=x+w*((j+.5)/lights-.5);
        pane(b,u,y+.067,z+.063,w/lights-.054,h-.134,glass[(i+j)%4]);
    }
    pane(b,x,y+h*.69,z+.097,w,.058,bronze);
    if(h>4)pane(b,x,y+h*.31,z+.097,w,.069,bronze);
}

// Open arch, curved soffit and continuous spandrel between existing piers.
// The chord at the springing line stays clear right through to the doors.
function arch(b,l,r,z){
    const x=(l+r)/2, radius=(r-l)/2, rise=Math.min(radius,1.69), y=6.713-rise;
    const p=(i,d)=>[x+Math.cos(i*Math.PI/12)*radius,y+Math.sin(i*Math.PI/12)*rise,z+d];
    const top=a=>[a[0],7.018,a[2]];
    for(let i=0;i<12;i++){
        const a=p(i,0),c=p(i+1,0),u=p(i,-1.446),v=p(i+1,-1.446);
        b.quad(c,a,top(a),top(c),edge,'m',out);
        b.quad(u,v,top(v),top(u),trim,'m',[0,0,-1]);
        b.quad(a,c,v,u,trim,'m',[x-(a[0]+c[0])/2,-1,0]);
    }
}

export function victoriaFront(b,layers,steps){
    const piers=arcadePiers(layers);
    if(piers.length!==17)return;
    const bounds=[{right:-36.206,front:19.73},...piers,{left:33.677,front:19.49}];
    for(let i=1;i<bounds.length;i++){
        const lo=bounds[i-1],hi=bounds[i],x=(lo.right+hi.left)/2;
        const z=17.026-x*.00445;
        arch(b,lo.right-.009,hi.left+.009,(lo.front+hi.front)/2-.016);
        const doorway=i===2 || i===17 || (i>7 && i<12);
        opening(b,x,1.025,z,doorway?2.062:1.742,3.927,i,doorway?3:2);
        opening(b,x,7.714,z,1.669,5.987,i);
        opening(b,x,15.987,z,1.421,2.025,i+3);
        b.box(x,7.554,z+.079,1.969,.127,.218,edge);
    }
    // The two blind flanks are clad in travertine. Use fine joints
    // between stone panels so the sides read as solid masonry.
    for(const [x,z,w] of [[-41.502,21.377,10.507],[40.104,21.159,12.741]]){
        for(let i=1;i<21;i++)pane(b,x,.467+i*.901,z,w,.016,trim);
        for(let i=1;i<6;i++)pane(b,x+w*(i/6-.5),.501,z,.018,18.929,trim);
        b.box(x,.047,z,w,.581,.364,recess);
        b.box(x,19.736,z-.082,w,.26,.499,edge);
    }
    // Stone top rails, parapet and outer cornice. Follow the slight
    // rotation of the long elevation in the survey coordinates.
    for(const [y,h,z,d,c] of [[7.22,.202,19.381,.867,edge],[18.928,.102,19.264,.968,trim],
        [19.075,.229,19.601,.512,pale],[19.902,.205,19.629,.614,edge],
        [21.381,.164,19.502,.58,trim],[21.543,.109,19.623,.619,pale]]){
        b.box(-1.257,y,z,69.978,h,d,c,{ry:.00343});
    }
    for(let k=0;k<=126;k++){
        const x=-36.142+69.697*k/126;
        pane(b,x,20.042,19.541-x*.00343,.279,1.34,recess);
    }
    b.box(-1.257,20.068,19.232,69.891,1.318,.5,edge,{ry:.00343});
    for(let i=0;i<18;i++){
        const x=-36.053+(i+.5)*69.524/18;
        opening(b,x,21.791,17.051-x*.00445,3.224,1.058,i,3);
    }
    for(let i=0;i<21;i++){
        const x=-43.111+(i+.5)*86.236/21;
        opening(b,x,24.116,15.012-x*.00719,3.038,2.919,i+2,3);
    }
    for(const y of [23.038,27.888,29.554])b.box(.091,y,14.893,86.572,.284,.614,pale,{ry:.00719});
    // Keep all four round supports and the original drive clearance.
    b.box(-1.401,8.775,33.221,15.892,.23,.372,edge);
    for(let i=1;i<11;i++)pane(b,-9.194+i*1.561,7.517,33.293,.027,1.253,recess);
    if(steps)stairFlight(b,steps);
    for(const x of runners){
        for(const s of [-1,1]){
            const u=x+s*1.21;
            b.cyl(u,1,18.261,.309,.203,.562,'#8e5941',8);
            b.cyl(u,1.551,18.261,.064,.348,1.299,'#36512e',8);
        }
    }
}

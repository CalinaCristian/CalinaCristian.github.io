// The west court of Colțea Hospital. Street photographs and placement notes
// are in research/coltea.md. Use the hospital shell's actual datum and retain
// its collision surfaces, unmodified OSM rings and two Slănic passages.
import { streetWall } from '../street-wall.js';

const cream='#dfd4bb', shadow='#b1a289', limestone='#eae0cc', red='#ae6756';
const joinery='#55362b', glass='#404345', zinc='#7d8990', seam='#afb6b7';
const point=(f,u,h,d)=>{
    const [x,z]=f.point(u,d);
    return [x,f.base+h,z];
};

// Corners A and B and their two returns are anchored to the survey outline.
// A projection moving with a new edit must not leave a free-standing screen.
const anchors=[
    [0,283.9,-411.6],[3,289,-386.8],[9,311.6,-398.1],[15,327.5,-406.4],
    [16,328.2,-402.8],[17,336.6,-360],[20,333.6,-356],[22,336.5,-342],
    [25,340.8,-339.5],[27,349.6,-294.5],[28,327,-290],[34,307.1,-297.8],
    [36,311.7,-273.6],[41,357.5,-282.5],[43,391.5,-289.6],[67,363.4,-427.1],
    [69,324.8,-419.7],[70,325.5,-416.1],[71,302.4,-411.2],
];
export function westCourtFits(base,volume){
    return base?.id==='r2184619' && base.poly?.length===77 && base.holes?.length===4 &&
        [13,15,13,12].every((n,i)=>base.holes[i]?.length===n) &&
        [[0,0,356.2,-318.9],[0,1,384.2,-324.7],[3,4,371.3,-392],[3,5,342.4,-386.2]]
            .every(([h,i,x,z])=>base.holes[h][i][0]===x && base.holes[h][i][1]===z) &&
        volume?.source===base.id && Math.abs(volume.roofTop-volume.datum-13.6)<.01 &&
        anchors.every(([i,x,z])=>base.poly[i][0]===x && base.poly[i][1]===z);
}

function pediment(B,f,x,h,w,rise,depth) {
    const pt=(u,y,d)=>point(f,u,y,d);
    const left=x-w/2,right=x+w/2;
    const a=pt(left,h,depth), b=pt(right,h,depth), t=pt(x,h+rise,depth);
    // Solid return to the cornice, including the back seen from the roof.
    const p=pt(left,h,.02), q=pt(right,h,.02), top=pt(x,h+rise,.02);
    f.quad(a,b,t,t,cream);
    f.quad(q,p,top,top,shadow);
    f.quad(t,top,p,a,limestone);
    f.quad(b,q,top,t,limestone);
    f.box(x,h-.18,w+.46,.25,depth+.2,depth+.23,limestone);
    for(const end of [left,right]){
        B.rod(pt(end,h,depth+.02),pt(x,h+rise,depth+.02),.165,limestone,'paint',6);
        B.rod(pt(end+(end===left?.7:-.7),h+.02,depth+.1),pt(x,h+rise-.3,depth+.1),.06,shadow,'paint',5);
    }
    const [X,Y,Z]=pt(x,h+rise*.42,depth+.06);
    B.cyl(X,Y-.29,Z,.32,.58,shadow,'paint',12,1,Math.PI/2,f.yaw);
    B.cyl(X,Y-.33,Z,.22,.66,cream,'paint',12,1,Math.PI/2,f.yaw);
}

function arched(f,x,y,width,height,depth,door=false){
    const r=width*.5, top=y+height;
    const [stone,wood]=door?[cream,'#362b25']:[limestone,joinery];
    f.panel(x,y,width+.32,height,depth,stone);
    f.panel(x,y,width,height,depth+.023,wood);
    const edge=(i,outer)=>{
        const a=(i/6-.5)*Math.PI;
        return point(f,x+Math.sin(a)*(r+(outer ? .16 : 0)),top+Math.cos(a)*(door?r:.33)+(outer ? .16 : 0),depth+(outer?0:.023));
    };
    const c=point(f,x,top-.018,depth+.023);
    for(let i=0;i<6;i++) {
        const lo=edge(i,false),hi=edge(i+1,false);
        f.quad(lo,hi,edge(i+1,true),edge(i,true),stone);
        f.quad(c,hi,lo,lo,wood);
    }
    if(door) {
        const w=width*.82;
        f.panel(x,y+.12,w,height-.19,depth+.043,'#4c3529');
        for (const sign of [-1,1]){
            f.panel(x+sign*w/4,y+1.13,w*.39,2.61,depth+.068,'#293237','glass');
            f.panel(x+sign*w/4,y+.29,w*.4,.65,depth+.07,'#372618');
            f.panel(x+sign*.13,y+.96,.048,.64,depth+.085,shadow);
        }
        f.panel(x,top-.14,width,.16,depth+.09,joinery);
    } else {
        f.panel(x,y+.12,width-.21,height-.2,depth+.045,glass,'glass');
        f.panel(x,y+.1,.068,height-.17,depth+.062,wood);
        f.panel(x,top-.64,width,.085,depth+.063,wood);
    }
    f.box(x,top+(door?r:.32),.29,.29,depth+.12,depth+.13,cream);
}

function frontage(B,f,bays,featured=0,attic=false) {
    const w=f.span,mid=w/2;
    f.panel(mid,-1,w,14.61,.055,cream);
    f.panel(mid,-1,w,1.97,.081,'#aba08e');
    for(let j=0;j<10;j++) f.panel(mid,1.18+j*.51,w,.035,.082,shadow);
    const shoulder=bays===-1;
    for(let j=0;j<(shoulder?9:5);j++) f.panel(mid,7.2+j*1.02,w,.49,.082,red);
    for(const [y,h,depth]of [[.84,.18,.16],[6.26,.22,.3],[6.65,.09,.2],[12.03,.27,.32],[12.45,.13,.26],[13.21,.44,.57]])
        f.box(mid,y,w,h,depth,depth+.02,y===12.45?shadow:limestone);
    if(shoulder) {
        f.box(mid,13.6,w,2.83,.051,4.22,cream);
        f.box(mid,16.32,w,.42,.48,4.73,limestone);
        f.box(.21,6.7,.38,9.55,.29,.32,limestone);
        f.box(w-.21,6.7,.38,9.55,.29,.32,limestone);
    }
    if(w<1.2||bays<1)return;
    const spacing=(w-.68)/bays;
    for(let i=0;i<bays;i++) {
        const x=.34+(i+.5)*spacing;
        const bw=Math.min(spacing*.49,1.56);
        const special=featured && Math.abs(i-(bays-1)/2)<featured*.5;
        const d=special ? .31 : .16;
        arched(f,x,1.72,bw,3.61,d);
        f.box(x,1.56,bw+.49,.15,d+.11,d+.12,limestone);
        f.panel(x,6.89,bw+.61,5.07,d-.02,cream);
        f.panel(x,7.09,bw,4.1,d+.02,joinery);
        f.panel(x,7.2,bw-.21,3.87,d+.04,glass,'glass');
        f.panel(x,7.16,.078,3.98,d+.061,joinery);
        f.panel(x,10.15,bw,.094,d+.066,joinery);
        f.box(x,11.18,bw+.61,.23,d+.2,d+.21,limestone);
        f.box(x,7,bw+.26,.15,d+.13,d+.14,limestone);
        if(special){
            for(const side of [-1,1]) f.box(x+side*(spacing*.5-.13),6.7,.24,5.34,.41,.42,limestone);
        }
    }
    if(featured) pediment(B,f,mid,13.68,Math.min(w,spacing*featured+.45),2.52,.54);
    if(!attic)return;
    f.box(mid,13.58,w,2.76,.02,3.05,cream);
    f.box(mid,16.33,w,.28,.31,3.36,seam);
    for(let i=0;i<bays;i++) {
        const x=.34+(i+.5)*spacing;
        for(let j=0;j<2;j++) f.panel(x,14+j*1.03,spacing-.14,.36,.046,red);
        f.panel(x,13.81,1.31,2.11,.088,limestone);
        f.panel(x,13.92,.93,1.57,.109,joinery);
        f.panel(x,14.02,.69,1.35,.137,glass,'glass');
    }
}

function dome(B,x,z,y,r,yaw) {
    // Eight curved segments, raised seams and small round roof windows.
    const drum=r*.41, spring=y+drum;
    B.cyl(x,y,z,r,drum,cream,'paint',8,1,0,yaw);
    B.cyl(x,spring-.23,z,r+.23,.25,limestone,'paint',8,1,0,yaw);
    const ring=(i,t)=>{
        const a=yaw+i*Math.PI/4, d=r*(.08+.92*Math.cos(t));
        return [x+d*Math.sin(a),spring+r*.92*Math.sin(t),z+d*Math.cos(a)];
    };
    for(let i=0;i<8;i++){
        for(let j=0;j<6;j++){
            const a=Math.PI*j/12, b=Math.PI*(j+1)/12;
            const c=ring(i,a),d=ring(i,b);
            B.quad(c,ring(i+1,a),ring(i+1,b),d,zinc,'paint');
            B.rod(c,d,.092,seam,'paint',5);
        }
        const u=ring(i,.49),v=ring(i+1,.49);
        const wx=(u[0]+v[0])/2,wz=(u[2]+v[2])/2;
        B.sphere(wx,u[1],wz,.48,.54,.48,seam,'paint',8,5);
        B.sphere(wx+.23*(wx-x)/r,u[1]+.1,wz+.23*(wz-z)/r,.37,.39,.37,'#4a5355','paint',8,5);
    }
    const cap=spring+.92*r;
    B.cyl(x,cap-.1,z,.09*r,.28,zinc,'paint',8);
    B.sphere(x,cap+.39,z,.34,.49,.34,shadow,'paint',8,6);
    B.cyl(x,cap+.77,z,.05,2.5,'#696055','paint',6,.18);
}

function portico(B,f) {
    const m=f.span/2;
    f.box(m,-1,f.span,18.05,.13,1.28,cream);
    f.box(m,.02,f.span,.82,.23,1.49,shadow);
    for(let i=0;i<12;i++)f.panel(m,.9+.445*i,f.span,.039,.16,shadow);
    for(let i=-1;i<=1;i++){
        const x=m+i*4.15;
        arched(f,x,.2,i?1.74:2.85,4.14,.205,true);
        f.panel(x,7.52,2.32,4.46,.18,limestone);
        f.panel(x,7.76,1.82,3.93,.223,joinery);
        f.panel(x,7.95,1.5,3.57,.252,glass,'glass');
        f.panel(x,7.95,.073,3.57,.28,joinery);
        f.panel(x,10.47,1.5,.088,.29,joinery);
        f.box(x,12.06,2.64,.2,.45,.41,limestone);
        const arch=t=>point(f,x+1.18*t,12.31+.53*(1-t*t),.4);
        for(let j=-4;j<4;j++) B.rod(arch(j/4),arch((j+1)/4),.125,limestone,'paint',6);
        f.box(x,12.65,.28,.38,.54,.39,cream);
        f.panel(x,13.27,2.05,1.22,.23,shadow);
        f.panel(x,13.38,1.84,.99,.26,limestone);
        for(let j=-4;j<=4;j++)f.box(x+j*.342,6.52,.123,.74,.9,.18,limestone);
    }
    for(const [y,h,d]of [[6.18,.38,1.24],[7.26,.19,1.01],[15.61,.54,1.41],[16.48,.41,1.64]])
        f.box(m,y,f.span+.26,h,d,d+.24,limestone);
    for(let j=0;j<4;j++){
        const u=m+(j-1.5)*4.15, [x,z]=f.point(u,.9);
        f.box(u,6.48,1.53,1.42,1.57,1.55,cream);
        B.cyl(x,f.base+7.88,z,.51,7.36,limestone,'paint',12,.85);
        for(const [h,r] of [[7.84,.72],[8.1,.61],[15.04,.52],[15.25,.65]])
            B.cyl(x,f.base+h,z,r,.22,cream,'paint',12);
        f.box(u,15.46,1.53,.19,1.58,1.55,limestone);
    }
    for(let i=0;i<24;i++) f.box(m+(i-11.5)*.58,16.16,.23,.23,1.48,1.55,limestone);
    pediment(B,f,m,16.92,f.span+.25,3.17,1.49);
    const [x,z]=f.point(m,-7.63);
    B.box(x,f.base+13.59,z,13.45,4.02,14.8,cream,'paint',f.yaw);
    dome(B,x,z,f.base+17.59,6.85,f.yaw+Math.PI/8);
    // Circular pierced stonework above the triangular pediment.
    const hub=point(f,m,21.25,-1.37);
    B.cyl(hub[0],hub[1]-.47,hub[2],1.21,.94,limestone,'paint',20,1,Math.PI/2,f.yaw);
    for(let j=0;j<6;j++){
        const a=j*Math.PI/3, [u,v]=f.point(m+.47*Math.cos(a),-.89);
        B.sphere(u,hub[1]+.47*Math.sin(a),v,.133,.133,.133,glass,'paint',6,4);
    }
}

// Pitched roofs sit above the intact collision shell. Each pair of end
// points is the actual eave on one side of a courtyard.
function ridge(B,y,a,b,width,top,count=0) {
    const f=streetWall(B,a,b,y), L=f.span;
    const pt=(u,d,h)=>point(f,u,h,-d);
    const eave=13.62, mid=width*.5;
    B.quad(pt(0,0,eave),pt(L,0,eave),pt(L,mid,top),pt(0,mid,top),zinc,'paint');
    B.quad(pt(0,mid,top),pt(L,mid,top),pt(L,width,eave),pt(0,width,eave),'#687580','paint');
    for(const u of [0,L]){
        const [d,t]=u?[0,width]:[width,0], high=pt(u,mid,top);
        B.quad(pt(u,d,eave-.08),pt(u,t,eave-.08),high,high,cream,'paint');
    }
    for(let i=0;i<count;i++)for(const sign of [-1,1]){
        const u=(i+.5)*L/count;
        const [x,z]=f.point(u,-mid*(1+.52*sign));
        B.box(x,y+14.04,z,1.36,2.29,2.36,seam,'paint',f.yaw);
        B.box(x,y+16.33,z,1.52,.18,2.6,zinc,'paint',f.yaw);
    }
}

function mansard(B,x,z,y,yaw) {
    B.box(x,y,z,10.75,3.3,10.42,cream,'paint',yaw);
    B.box(x,y+3.28,z,11.08,.35,10.89,limestone,'paint',yaw);
    const Y=y+3.58;
    // Four sloping sides of the square stair towers on the cross axis.
    for(let i=0;i<4;i++){
        const a=yaw+i*Math.PI/2;
        const pt=(d,w,h)=>[x+Math.sin(a)*d+Math.cos(a)*w,Y+h,z+Math.cos(a)*d-Math.sin(a)*w];
        B.quad(pt(5.36,-5.36,0),pt(5.36,5.36,0),pt(3.48,3.48,4.17),pt(3.48,-3.48,4.17),zinc,'paint');
        const [u,,v]=pt(4.11,0,0);
        B.box(u,Y,v,1.65,2.11,2,limestone,'paint',a);
        const [s,,t]=pt(5.13,0,0);
        B.box(s,Y+.26,t,1.03,1.31,.06,glass,'glass',a);
    }
    B.box(x,Y+4.14,z,7.18,.25,7.18,seam,'paint',yaw);
    B.cyl(x,Y+4.34,z,.11,1.52,shadow,'paint',6,.41);
}

function skyline(B,base,y) {
    const p=base.poly,[s,,,n]=base.holes;
    ridge(B,y,p[70],p[71],9.82,16.45);
    ridge(B,y,p[67],p[69],16.57,17.64,3);
    ridge(B,y,p[27],p[28],10.6,16.7);
    ridge(B,y,p[41],p[43],16.78,17.65,3);
    // Neither long roof may bridge the open drives into the two courts.
    ridge(B,y,n[4],n[5],17,17.54,3);
    ridge(B,y,s[0],s[1],15.92,17.46,3);
    for(const [i,j] of [[16,17],[25,27]]){
        const f=streetWall(B,p[i],p[j],y);
        const pt=(u,d,h)=>point(f,u,h,-d), L=f.span;
        B.quad(pt(0,0,16.57),pt(L,0,16.57),pt(L,6.12,17.3),pt(0,6.12,17.3),zinc,'paint');
        B.quad(pt(0,6.12,17.3),pt(L,6.12,17.3),pt(L,12.16,13.61),pt(0,12.16,13.61),'#657177','paint');
        const end=u=>[pt(u,0,13.6),pt(u,12.16,13.6),pt(u,6.12,17.3),pt(u,0,16.57)];
        B.quad(...end(0).reverse(),cream,'paint');
        B.quad(...end(L),cream,'paint');
    }
    const yaw=streetWall(B,p[20],p[22],y).yaw;
    mansard(B,336,-413,y+13.56,yaw);
    mansard(B,360,-292.2,y+13.56,yaw);
    for(const [i,j,offset] of [[0,3,14.1],[34,36,12.2]]) {
        const f=streetWall(B,p[i],p[j],y), [x,z]=f.point(f.span/2,-offset);
        const [a,b]=f.point(f.span/2,-offset*.61);
        B.box(a,y+13.54,b,f.span-.38,.28,offset*1.22,zinc,'paint',f.yaw);
        dome(B,x,z,y+13.74,5.19,f.yaw+Math.PI/8);
    }
}

// Cantacuzino in his long cloak, hands folded in front, facing the boulevard.
// The plinth and figure use the relative proportions visible in ARCEN 23965.
function monument(ctx,B,x,z,y,yaw){
    const marble='#d3c7b2', shade='#b7a88e';
    const local=(u,h,d)=>[x+u*Math.cos(yaw)+d*Math.sin(yaw),y+h,z-u*Math.sin(yaw)+d*Math.cos(yaw)];
    const block=(w,h,b,c)=>B.box(x,y+b,z,w,h,w,c,'paint',yaw);
    block(2.56,.35,-.12,shadow);
    block(2.12,.31,.23,cream);
    block(1.87,.16,.54,shade);
    block(1.52,2.22,.7,marble);
    block(1.68,.13,2.92,cream);
    block(1.31,.38,3.05,shade);
    block(1.4,.14,3.43,marble);
    ctx.box(x,z,1.28,1.28,yaw,{prop:true,h:3.57,source:'n916016099'});
    const hem=3.57;
    B.cyl(x,y+hem,z,.51,1.96,marble,'paint',12,.54);
    for(let i=-3;i<=3;i++) {
        const t=i*.42;
        B.rod(local(.47*Math.sin(t),hem,.47*Math.cos(t)),local(.21*Math.sin(t),5.26,.21*Math.cos(t)),.052,cream,'paint',5,.026);
    }
    B.sphere(x,y+5.45,z,.29,.31,.39,marble,'paint',10,6);
    for(const s of [-1,1]){
        const elbow=local(.36*s,5,.21);
        B.rod(local(.3*s,5.53,0),elbow,.149,marble,'paint',8);
        B.rod(elbow,local(.053*s,4.97,.47),.14,marble,'paint',8,.112);
        B.sphere(...local(.067*s,4.99,.5),.092,.093,.13,cream,'paint',8,5);
    }
    B.rod(local(0,hem,.5),local(0,5.02,.5),.031,shadow,'paint',6);
    B.sphere(...local(0,5.83,.08),.176,.238,.168,marble,'paint',10,7);
    B.sphere(...local(0,5.8,.24),.05,.06,.05,marble,'paint',6,4);
    B.sphere(...local(0,5.62,.191),.14,.17,.122,shade,'paint',8,5);
    B.cyl(...local(0,5.95,.08),.201,.27,marble,'paint',10,.78);
}

function garden(ctx,B) {
    const {data,ground}=ctx;
    const statue=data.pois?.find(q=>q.id==='n916016099');
    if(statue?.x!==301.6||statue.z!==-343.5)return;
    const {x,z}=statue, y=ground.heightAt(x,z), yaw=-1.37;
    monument(ctx,B,x,z,y,yaw);
    // The two OSM fence ways stop at the gate. The stone base is 0.7 m
    // high and the tagged top of the rail is 1.7 m above ground.
    for(const fence of data.ways){
        if(!['w1180500516','w1180503231'].includes(fence.id)||fence.pts.length!==2||fence.k!=='fence')continue;
        const top=Number(fence.height),bottom=Number(fence.min_height);
        if(top!==1.7||bottom!==.7)continue;
        const [a,b]=fence.pts, f=streetWall(B,a,b,y);
        const L=f.span,n=Math.ceil(L/2.1);
        for(let j=0;j<n;j++){
            const [u,v]=f.point(L*(j+.5)/n,0),low=ground.heightAt(u,v);
            B.box(u,low-.24,v,L/n,.94,.34,'#b3a58e','paint',f.yaw);
            for(const h of [bottom,top-.31,top-.13])B.box(u,low+h,v,L/n,.045,.064,glass,'paint',f.yaw);
            for(let k=0;k<10;k++){
                const [X,Z]=f.point(L*(10*j+k)/(n*10),0);
                B.box(X,low+bottom,Z,k ? .036 : .077,top-bottom,.038,'#282724','paint',f.yaw);
            }
            ctx.box(u,v,L/(2*n),.17,f.yaw,{prop:true,h:top,source:fence.id});
        }
    }
    for(const a of data.areas) {
        if(!['w1180500523','w1180500524','w1180503225'].includes(a.id)||a.natural!=='water')continue;
        const p=a.poly, x=p.reduce((s,t)=>s+t[0],0)/p.length, z=p.reduce((s,t)=>s+t[1],0)/p.length;
        const h=ground.heightAt(x,z);
        B.prism(p,h-.16,h+.38,shadow,'paint');
        B.flat(p.map(([u,v])=>[x+.93*(u-x),z+.93*(v-z)]),h+.396,'#688887','paint');
        ctx.poly(p,{source:a.id,y0:h-.16,y1:h+.4});
        if(a.id==='w1180503225')continue;
        B.cyl(x,h+.38,z,.35,1.08,cream,'paint',10,.63);
        B.cyl(x,h+1.44,z,.45,.4,limestone,'paint',16,2.47);
        ctx.circle(x,z,.45,1.84);
    }
    for(const w of data.ways) {
        if(w.k!=='hedge'||!/^w14351746(?:70|71|72|74|76|78|81|83)$/.test(w.id))continue;
        for(let i=1;i<w.pts.length;i++){
            const f=streetWall(B,w.pts[i-1],w.pts[i],0);
            if(f.span<.05)continue;
            const [u,v]=f.point(f.span/2,0),low=ground.heightAt(u,v);
            B.box(u,low-.08,v,f.span+.11,.79,.52,i%3?'#45532e':'#505e33','paint',f.yaw);
            ctx.box(u,v,f.span/2,.26,f.yaw,{prop:true,h:.71,source:w.id});
        }
    }
    // Pairs of dark three-globe standards flank the monument and the
    // central path in the frontal photograph. Their spacing is estimated.
    const axis=streetWall(B,[x,z],[335,-349],y);
    for(const s of [4.8,17.1])for(const side of [-1,1]){
        const [u,v]=axis.point(s,side*4.27),h=ground.heightAt(u,v);
        B.cyl(u,h,v,.132,3.7,glass,'paint',8,.65);
        B.cyl(u,h,v,.23,.59,joinery,'paint',8,.8);
        for(const delta of [-.79,0,.79]){
            const [a,c]=axis.point(s,side*4.27+delta);
            B.rod([u,h+3.11,v],[a,h+3.64,c],.062,glass,'paint',6);
            B.sphere(a,h+3.87,c,.25,.25,.25,limestone,'paint',8,5);
        }
        ctx.circle(u,v,.2,4);
    }
}

export function hospitalFront(ctx,B,base,volume) {
    if(!westCourtFits(base,volume))return;
    const p=base.poly,y=volume.datum;
    const wall=(i,j)=>streetWall(B,p[i],p[j],y,true);
    // Long wings with a three-bay pediment on either side of the main
    // portico. The short returns at the ends are part of the original ring.
    for (const [a,b,n,feature,attic] of [
        [0,3,7,3],[3,4,3,0],[4,5,0],[5,6,0],[6,7,1],[7,8,0],
        [8,9,2],[9,10,1],[10,11,0],[11,12,2],[12,13,0],[13,14,3],
        [14,15,2],[15,16,1],[16,17,13,3,true],[17,18,0],
        [18,19,-1],[19,20,0],[22,23,0],[23,24,-1],[24,25,0],
        [25,27,13,3,true],[27,28,7,0],[28,29,2],[29,30,1],[30,31,1],
        [31,32,0],[32,34,3],[34,36,7,3],[36,37,5,3],[37,38,0],[38,39,7],
        [39,40,0],[40,43,11,3],[43,44,0],[44,45,1],
        [65,66,1],[66,67,0],[67,69,11,3],[69,70,1],[70,71,7],[71,72,1],
        [72,73,0],[74,75,3,3],[76,0,1]
    ]) frontage(B,wall(a,b),n,feature,attic);
    skyline(B,base,y);
    portico(B,wall(20,22));
    garden(ctx,B);
}

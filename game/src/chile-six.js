// The raised roof of Casa Chile 6. See research/chile-six.md.
import { rgb } from './geobuild.js';
import { streetFrame } from './mosilor-yard.js';
import { roofFromFaces } from './dinamo-north.js';

const six='w1100942488', eight='w1100942487';
const plans={
    [six]:[[665.5086,-727.8701],[665.7788,-718.8685],[676.1973,-719.1907],[675.9271,-728.1813]],
    [eight]:[[676.992,-728.4814],[677.135,-720.6021],[683.3654,-720.7132],
        [683.4846,-714.1009],[687.8157,-714.1787],[687.5535,-728.6703]]
};
const plinth='#393940',cap='#647080',wood='#95623b',dark='#392d29',steel='#52565b';
const brick=['#9f624b','#b77657','#95523c','#ba7d61','#a66954','#b7704f'];

// Cut away the wall for each opening, so the brick screen, recessed
// glass and folded dormer reveal all have real depth.
function render(f,height,holes,tone){
    const edges=[.13,...new Set(holes.flatMap(h=>h.slice(2,4)).filter(y=>y<height)),height].sort((a,b)=>a-b);
    for(let i=1;i<edges.length;i++){
        const y=edges[i-1],h=edges[i]-y;
        if(h<.0001)continue;
        let cursor=0;
        function span(end){
            const width=end-cursor;
            if(width<=0)return;
            const base=Math.max(0,Math.min(.52-y,h));
            if(base)f.panel(cursor+width/2,y,width,base,0,plinth);
            if(h>base)f.panel(cursor+width/2,y+base,width,h-base,0,tone);
        }
        for(const [a,b,lo,hi]of holes){
            if(lo>y||hi<=y)continue;
            span(a);cursor=b;
        }
        span(f.w);
    }
}
function recess(f,[a,b,y,t],inset=.16,lo=a,hi=b,top=t){
    const p=f.p,jamb='#c4bfbb';
    f.surface(p(a,y,0),p(a,t,0),p(lo,top,-inset),p(lo,y,-inset),jamb,1,0,0);
    f.surface(p(b,y,0),p(b,t,0),p(hi,top,-inset),p(hi,y,-inset),jamb,-1,0,0);
    f.surface(p(a,t,0),p(b,t,0),p(hi,top,-inset),p(lo,top,-inset),'#bcb6ad',0,-1,0);
    f.surface(p(a,y,0),p(b,y,0),p(hi,y,-inset),p(lo,y,-inset),'#e2dace',0,1,0);
}
function light(f,opening,kind){
    const [a,b,y,t]=opening,deep=kind==='dormer',d=deep?.83:.15;
    const end=deep?b-.78:b,head=deep?t-.67:t;
    recess(f,opening,d,a,end,head);
    const x=(a+end)/2,w=end-a,h=head-y;
    f.panel(x,y,w,h,-d,wood);
    f.panel(x,y+.073,w-.141,h-.146,-d+.009,deep?'#526069':'#586671');
    if(kind!=='small')f.box(x+(deep?-.39:0),y+.014,.067,h-.03,-d+.052,.059,wood);
    if(deep||kind==='upper')f.box(x-(deep?((end-x)+.39)*.5:0),y+h*.359,
        deep?x-a-.39:w,.056,-d+.055,.06,wood);
    f.box((a+b)/2,y-.044,b-a+.027,.044,.041,.17,'#bcbabd');
}
function screen(f,[a,b,y,t]){
    const w=b-a,h=t-y;
    recess(f,[a,b,y,t],.17);
    f.panel((a+b)/2,y,w,h,-.17,dark);
    // Six alternating openings per course. Use solid bricks only at the
    // perforations. The solid surround gets individual faces on a mortar bed.
    const dx=w/20,dy=h/32;
    for(const [left,right,lo,hi]of [[0,20,0,5],[0,20,27,32],[0,4,5,27],[16,20,5,27]]){
        const x=a+(left+right)*dx/2,l=(right-left)*dx;
        f.box(x,y+lo*dy,l,(hi-lo)*dy,.099,.113,'#b79881');
        for(let j=lo;j<hi;j++)for(let i=left-j%2;i<right;i+=2){
            const m=Math.max(i,left),n=Math.min(i+2,right);
            f.panel(a+(m+n)*dx/2,y+j*dy+.005,(n-m)*dx-.011,dy-.011,.111,brick[(m+2*j)%brick.length]);
        }
    }
    for(let j=5;j<27;j++)for(let i=4+j%2;i<16;i+=2)
        f.box(a+(i+.5)*dx,y+j*dy,dx+.022,dy,.115,.204,brick[(i+j*2)%brick.length]);
}
function blend(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
function frontHouse(mb,r,tone){
    const eave=5.55,ridge=8.1;
    const frame=k=>streetFrame(mb,r[k],r[(k+1)%4],.13,0,ridge);
    const front=frame(3),w=front.w;
    // Normalise the architect's 279-unit wide street elevation onto the
    // mapped front. x grows westward from the courtyard.
    const grille=[w*.067,w*.36,.91,3.74],small=[w*.474,w*.57,4.25,5.22];
    const lower=[w*.57,w*.724,1.42,3.04];
    const l=.618,u=.966,top=7.12;
    const bay=[w*l,w*u,3.77,6.82];
    const vents=[[.47,.54],[.846,.932]].map(([a,b])=>[a*w,b*w,.215,.47]);
    render(front,eave,[grille,...vents,small,lower,bay].sort((a,b)=>a[0]-b[0]),tone);
    for(const [a,b,y,t]of vents){
        recess(front,[a,b,y,t],.072);
        front.panel((a+b)/2,y,b-a,t-y,-.072,dark);
        for(let x=a+.06;x<b;x+=.097)front.panel(x,y,.025,t-y,-.032,steel);
    }
    screen(front,grille);light(front,small,'small');light(front,lower);light(front,bay,'dormer');
    front.panel((l+u)*w/2,bay[3],(u-l)*w,top-bay[3],0,tone);
    for(const [a,b,h]of [[0,l,eave],[l,u,top],[u,1,eave]])
        front.band((a+b)*w/2,h-.112,(b-a)*w,.112,.046,cap);
    for(const x of [l,u])front.band(x*w,eave-.066,.074,top-eave+.066,.045,cap);

    const west=frame(0),east=frame(2),rear=frame(1);
    const holes=[[3.24,5.34,.86,3.08],[3.68,5.81,4.28,6.35]];
    // Both ends share the same slope. The higher opening continues
    // through the gable, clear of the line of the roof.
    render(west,eave,[],tone);render(rear,eave,[],tone);
    render(east,eave,holes,tone);
    for(const [i,hole]of holes.entries())light(east,hole,i?'upper':'pair');
    const faces=[];
    const path=(s,h)=>{
        const [x,z]=blend(blend(r[3],r[0],s),blend(r[2],r[1],s),.5*(h-eave)/(ridge-eave));
        return [x,h,z];
    };
    const base=(s,h)=>front.p(s*w,h,0);
    for(const [a,b,h] of [[0,l,eave],[l,u,top],[u,1,eave]]){
        const p=base(a,h),q=base(b,h),c=path(b,h),d=path(a,h);
        if(h>eave)faces.push([p,q,c],[p,c,d]);
        const left=path(a,ridge),right=path(b,ridge);
        faces.push([d,c,right],[d,right,left]);
    }
    const a=rear.p(0,eave,0),b=rear.p(rear.w,eave,0);
    faces.push([a,b,path(0,ridge)],[a,path(0,ridge),path(1,ridge)]);
    for(const s of [l,u])mb.face3(base(s,eave),base(s,top),path(s,top),rgb(cap),[s===l?1:-1,0,0]);
    west.quad(west.p(0,eave,0),path(1,ridge),path(1,ridge),west.p(west.w,eave,0),tone);
    const crest=path(0,ridge),ta=(6.35-eave)/(ridge-eave);
    const p=blend(b,crest,ta),q=blend(base(0,eave),crest,ta);
    for(const [x,y,c]of [[0,holes[1][0],p],[east.w,holes[1][1],q]])
        east.quad(east.p(x,eave,0),east.p(y,eave,0),east.p(y,6.35,0),c,tone);
    east.quad(p,crest,crest,q,tone);
    return faces;
}

// The lower west roof rises away from the lane. The eastern return
// carries the higher hipped roof above the relief cornice near no. 10.
function lowHouse(mb,r,tone){
    const eave=3.62,ridge=4.45,front=2.34;
    const split=blend(r[0],r[5],.59);
    const point=([x,z],y)=>[x,y,z];
    const a=point(r[0],front),b=point(r[1],eave),c=point(r[2],eave),d=point(split,front);
    const [u,v,w,x]=[split,r[3],r[4],r[5]].map(q=>point(q,eave));
    const near=blend(blend(u,x,.5),blend(v,w,.5),.15);
    const far=blend(blend(u,x,.5),blend(v,w,.5),.85);
    near[1]=far[1]=ridge;
    const faces=[[a,b,c],[a,c,d],[u,c,near],[c,v,far],[c,far,near],[v,w,far],
        [w,x,near],[w,near,far],[x,u,near]];
    const cream='#ddd6cc';
    for(let k=0;k<5;k++){
        const side=streetFrame(mb,r[k],r[k+1],.13,0,eave);
        const h=k===0?front:eave;
        side.panel(side.w/2,.13,side.w,h-.13,0,'#ad9889');
        if(k!==0)continue;
        side.quad(a,b,b,point(r[1],front),tone);
        side.line(0,front-.05,side.w,eave-.05,.087,.008,'#91877e');
        // Keep the courtyard partition against the mapped wall. The
        // narrow gap between the packed buildings remains open.
        side.band(side.w/2,.13,side.w,2.205,.029,'#e1ddd4');
        for(let j=1;j<7;j++)side.panel(side.w/2,.13+.313*j,side.w,.016,.038,'#9d9993');
        for(let j=0;j<=4;j++)side.band(.06+(side.w-.12)*j/4,.13,.117,2.217,.074,'#d6d1c8');
    }
    mb.face3(c,d,u,rgb(cream),[-1,0,0]);
    const f=streetFrame(mb,r[5],split,.13,0,eave);
    f.panel(f.w/2,.13,f.w,eave-.13,0,cream);
    f.band(f.w/2,eave-.21,f.w,.21,.171,'#bdb4a9');
    f.band(f.w/2,eave-.14,f.w,.074,.196,'#e5ddd3');
    f.band(f.w/2,eave-.66,f.w,.061,.101,'#aea498');
    for(let i=0;i<4;i++){
        const x=f.w*(i+.5)/4;
        f.band(x,3,f.w/4-.17,.377,.057,'#b8aea3');
        f.band(x,3.034,f.w/4-.244,.305,.075,'#e1dacf');
        for(let j=0;j<6;j++){
            const dx=.239*Math.cos(j*Math.PI/6),dy=.115*Math.sin(j*Math.PI/6);
            f.line(x-dx,3.187-dy,x+dx,3.187+dy,.042,.085,'#b1a69a');
        }
        f.box(x,3.149,.168,.076,.11,.029,'#eee5d8');
    }
    // The gate and utility boxes are approximated at the OSM edge.
    const g=streetFrame(mb,split,r[0],.13,0,front);
    g.panel(g.w/2,.13,g.w,front-.13,0,'#d7cbbc');
    g.band(g.w/2,front-.124,g.w,.122,.12,'#867870');
    g.panel(3.53,.13,2.92,1.95,.027,'#794936');
    for(let i=0;i<16;i++)g.panel(2.15+i*.183,.13,.021,1.95,.036,'#512e22');
    g.band(3.53,2.076,3.02,.13,.19,'#a16b50');
    g.band(1.05,.13,.18,2.12,.115,'#dddbd1');
    g.band(1.52,.39,.61,.98,.147,'#98604c');
    g.band(4.92,.13,.135,2.07,.089,'#9c9086');
    for(const [s,t]of [[1.99,.71],[4.73,1.04]]){
        g.band(s,t,.322,.43,.241,'#a3a19b');
        g.box(s,t+.034,.265,.35,.255,.02,'#c9c8c2');
        g.band(s,.13,.038,t-.13,.079,'#85796a');
    }
    return faces;
}

export function emitChileHomes(b,cell,collision,tone,tags){
    const id=b.sourceId,outline=plans[id],r=b.ring,p=b.roofProfile;
    if(!outline||!tone||!b.reviewedHeight||b.h!==(id===six?8.1:4.45)||b.heightSourceCode===0||
        b.levels!==(id===six?2:1)||b.skip||b.minH||b.sourceColour||b.sourceRoofColour||
        b.overlapCut||b.assembly||b.holes?.length||b.passages?.length||
        r?.length!==outline.length||!p||p.heightSource?.startsWith('OSM'))return 0;
    for(const t of [tags,p.originalOSM,p.raw]){
        if(t&&Object.keys(t).some(k=>/^(?:height|min_height|building:(?:levels|colour|material|part)|roof:)/.test(k)))return 0;
    }
    const [dx,dz]=r[0][0]<0?[-1001.222,1789.2252]:[0,0];
    if(!outline.every(([x,z],i)=>Math.hypot(x+dx-r[i][0],z+dz-r[i][1])<.016))return 0;
    const {solid,roof}=cell,start=solid.ic;
    const faces=(id===six?frontHouse:lowHouse)(solid,r,tone);
    const roofTint=rgb(id===six?'#4a535a':'#886b5a');
    for(const face of faces)roof.face3(...face,roofTint,[0,1,0]);
    const xs=r.map(a=>a[0]),zs=r.map(a=>a[1]);
    const hw=(Math.max(...xs)-Math.min(...xs))/2,hd=(Math.max(...zs)-Math.min(...zs))/2;
    collision.push({sourceId:id,poly:r,holes:[],hw,hd,x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,
        r:Math.hypot(hw,hd),h:b.h,y1:b.h,y0:0,minH:0,angle:0,estimated:true,
        roofHeightAt:roofFromFaces(faces,[],[],3.2).heightAt});
    return (solid.ic-start)/3;
}

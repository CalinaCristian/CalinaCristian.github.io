import { rgb, shadeRgb } from './geobuild.js';

// Centres read from the street, left to right. The frontage is the short
// northwest edge on each source polygon. See research/romana-approach.md.
const windows = {
    w324179825:[.154,.32,.61,.86],
    w529124234:[.22,.49,.75],
    w583614939:[.285,.704],
    w206361378:[.36,.72],
};

export function emitUrseanuFront(mb, detail, b, edge, wall) {
    const bays=windows[b.sourceId];
    const {ax,az,bx,bz,L,nx,nz,y0,h}=edge;
    if (!bays || !b.reviewedHeight || nz>-.72 || nx>-.36 || L<4 || L>11.5 || h-y0<4.7) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, rot=Math.atan2(ux,uz);
    const board=b.sourceId==='w206361378', mansion=b.sourceId==='w324179825';
    const frame=rgb(board?'#81614a':mansion?'#342e2c':bays.length===3?'#eee6d9':'#45352f');
    const glass=rgb(board?'#b89c7c':'#39404b'), iron=rgb('#343232');
    const light=shadeRgb(wall,1.19), shade=shadeRgb(wall,.68);
    function panel(a,end,lo,hi,col) {
        mb.wall(ax+a*ux,az+a*uz,ax+end*ux,az+end*uz,lo,hi,nx,nz,col);
    }
    function trim(s,w,bot,ht,depth,col,out=0) {
        const d=out+depth/2;
        detail.box(ax+s*ux+d*nx,bot,az+s*uz+d*nz,depth,ht,w,rot,col);
    }
    const width=Math.min(1.46,L*(mansion ? .137 : bays.length===3 ? .155 : .215));
    const centres=bays.map(t=>L*(ux>0?1-t:t)).sort((a,b)=>a-b);
    const floors=mansion?2:1, dy=(h-y0)/floors;
    for(let i=0;i<floors;i++) {
        const y=y0+i*dy, sill=y+dy*.22, head=y+dy*.757;
        panel(0,L,y,sill,wall);
        panel(0,L,head,y+dy,wall);
        let from=0;
        for(const mid of centres) {
            const a=mid-width/2, end=mid+width/2;
            panel(from,a,sill,head,wall);
            panel(a,end,sill,head,glass);
            from=end;
            for(const x of [a,end]) trim(x,.105,sill,head-sill,.11,frame);
            if(!board) {
                trim(mid,.066,sill,head-sill,.07,frame);
                trim(mid,width,sill+(head-sill)*.76,.092,.075,frame);
            } else {
                for(let j=1;j<4;j++) trim(a+j*width/4,.024,sill,head-sill,.035,shade);
                trim(mid,width,sill+(head-sill)*.36,.13,.075,frame);
            }
            trim(mid,width+.25,sill-.12,.12,.21,shade);
            trim(mid,width+.29,head,.15,.20,light);
            if (mansion && i===1 && Math.abs(mid-L*(ux>0?.14:.86))<.01) {
                trim(mid,2.18,sill-.24,.115,1.07,shade);
                for(let j=-6;j<=6;j++) trim(mid+j*.172,.038,sill-.125,.94,.045,iron,.983);
                trim(mid,2.15,sill+.815,.067,.065,iron,.973);
                for(const side of [-1,1]) trim(mid+side*1.04,.076,sill+.815,.067,.98,iron);
            }
        }
        panel(from,L,sill,head,wall);
    }
    for(const pos of [.128,L-.128]) trim(pos,.23,y0,h-y0-.34,.14,light);
    trim(L/2,L,y0,.5,.18,shade);
    trim(L/2,L,h-.65,.115,.16,light);
    trim(L/2,L,h-.35,.21,.26,shade);
    trim(L/2,L,h-.14,.14,.37,light);
    if(mansion) {
        trim(L/2,L,y0+dy-.2,.2,.24,light);
        for(let j=1;j<25;j++) trim(j*L/25,.145,h-.53,.18,.21,light);
    }
    return true;
}

// Find the ends of the two short street walls even if a later pack reverses
// either ring. The gate spans the driveway, leaving the pavement clear.
export function urseanuGate(bRecs,cellOf,propColl,obbPoly) {
    const six=bRecs.find(b=>b.sourceId==='w529124234');
    const eight=bRecs.find(b=>b.sourceId==='w583614939');
    if (![six,eight].every(b=>b?.reviewedHeight && !b.skip && !b.assembly && !b.passages?.length && b.ring.length===4)) return;
    const front=b=>b.ring.slice().sort(([x,z],[u,v])=>(x-u)*.54+(z-v)*.84).slice(0,2);
    const [a]=front(six).sort(([x],[u])=>u-x);
    const [b]=front(eight).sort(([x],[u])=>x-u);
    const dx=b[0]-a[0], dz=b[1]-a[1], span=Math.hypot(dx,dz);
    if (span<2.8 || span>3.8 || dx<=0 || dz>=0) return;
    const angle=Math.atan2(-dz,dx), x=(a[0]+b[0])/2, z=(a[1]+b[1])/2;
    const {solid}=cellOf(x,z), iron=rgb('#362c29');
    const post=(s,y,w,h,d,c)=>solid.box(x+s*dx/span,y,z+s*dz/span,w,h,d,angle,c);
    for(const side of [-1,1]) {
        post(side*(span/2-.08),.15,.21,2.95,.33,rgb('#a39b8f'));
        const half=span/2-.2;
        post(side*half/2,.2,half-.025,1.09,.075,iron);
        post(side*half/2,2.59,half-.025,.09,.09,iron);
        for (let i=0;i<=9;i++) post(side*(.023+(half-.046)*i/9),1.29,.036,1.39+.15*Math.cos(i*.17),.042,iron);
    }
    const body={x,z,hw:span/2,hd:.105,r:span/2+.01,angle,prop:true,h:2.68,kind:'gate'};
    propColl.push({...body,poly:obbPoly(body)});
}

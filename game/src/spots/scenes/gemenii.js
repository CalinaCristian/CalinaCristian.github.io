// Two office wings facing one another across Națiunile Unite. Both scenes
// use the same OSM segments in different local coordinates. Sources and
// interpretation of the stepped roofs are in research/gemenii.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { signAtlas } from '../buc.js';
import { shopPane, shopPaneMaterial, shopSlot } from '../shop-pane.js';

const trim = '#ded8c9', bronze = '#806344', charcoal = '#282a31';
const glazing = ['#48535e','#35424d','#687077','#4b5356','#717572','#41464a'];
const north = 'w206047787', south = 'w1473951912';
const grocery = 'n12912449123', kitchen = 'n13795317401';

function windows(f,x,y,w,h,panes,seed) {
    const pitch = w/panes;
    f.panel(x,y,w,h,.149,'#252d32');
    for (let i=0;i<panes;i++) {
        const centre = x + (i-(panes-1)/2)*pitch;
        const dark = glazing[(seed+i*3)%glazing.length];
        f.panel(centre,y+.058,pitch-.065,h-.104,.163,dark,'glass');
        if (i) f.panel(centre-pitch/2,y,.036,h,.171,trim);
        if ((i+seed)%5 === 0) f.panel(centre,y+h*.62,pitch-.07,h*.33,.179,'#938f84');
    }
}

function ribbon(f,left,right,y,h,index) {
    const mid = (left+right)/2, w = right-left;
    windows(f,mid,y+.34,w-.1,h-.67,Math.round(w/1.29),index);
    f.box(mid,y-.42,w,.97,.35,.36,'#e2ddcf');
    f.box(mid,y-.55,w,.14,.38,.39,'#b0a99b');
    f.panel(mid,y+.5,w,.041,.36,'#ada99f');
    f.panel(mid,y+.77,w-.09,.041,.2,'#d2cdbf');
    if (index%3===1) {
        const x = left+1.04;
        f.box(x,y+.69,.75,.47,.49,.37,'#c6c4b8');
        f.panel(x-.08,y+.74,.46,.35,.507,'#656967');
        for (let j=0;j<5;j++) f.panel(x-.08,y+.77+j*.063,.46,.018,.513,'#aaa99e');
    }
}

function railing(f,x,y,w) {
    f.box(x,y-.15,w+.25,.18,.5,.54,'#c2b9a6');
    f.box(x,y+.82,w,.058,.469,.063,bronze);
    f.panel(x,y+.12,w,.045,.45,bronze);
    for (let i=0;i<=8;i++) f.panel(x+(i-4)*w/8,y,w*.018,.83,.447,bronze);
    for (const s of [-1,1]) f.box(x+s*w/2,y+.82,.05,.058,.45,.38,bronze);
}

function upper(front,corner,isNorth,top) {
    const rows = isNorth ? 7 : 5, start = 8.8, row = (top-start-.92)/rows;
    const split = isNorth ? front.span*.56 : front.span*.45;
    const left = isNorth ? split : 0, w = isNorth ? front.span-split : split;
    const a = isNorth ? 0 : split, b = isNorth ? split : front.span;
    for (let j=0;j<rows;j++) {
        const y = start+j*row;
        ribbon(corner,0,corner.span,y,row,j+5);
        ribbon(front,a,b,y,row,j+1);
        for (let col=0;col<2;col++) {
            const x=left+w*(.23+.52*col), sill=y+.09;
            windows(front,x,sill,1.6,row-.55,2,2*j+col);
            railing(front,x,sill,1.75);
            front.box(x,sill+row-.53,1.86,.108,.34,.35,trim);
        }
    }
    for (const f of [front,corner]) {
        f.box(f.span/2,top-.95,f.span,.91,.26,.28,'#d3cdbf');
        f.box(f.span/2,top-.18,f.span+.08,.18,.4,.42,'#b0ab9e');
    }
}

function groundFloor(f,cols,colour,ground) {
    const pitch = f.span/cols;
    f.box(f.span/2,-3.85,f.span,12.62,.12,.15,colour);
    for (let i=0;i<cols;i++) {
        const s=(i+.5)*pitch;
        const sill = Math.min(.24,ground.heightAt(...f.point(s,.42))-f.base+.37);
        windows(f,s,sill,pitch-.57,4.92-sill,2,i+1);
        windows(f,s,6.24,pitch-.72,1.78,2,i+3);
        f.box(s,4.93,pitch-.47,1.26,.29,.3,'#c9c3bb');
        f.panel(s,6.37,pitch-.48,.052,.296,charcoal);
        f.panel(s,6.62,pitch-.48,.048,.296,charcoal);
        f.panel(s,3.32,pitch-.57,.068,.195,trim);
        if (sill < -.55) f.panel(s,.66,pitch-.57,.063,.197,trim);
    }
    f.box(f.span/2,8.52,f.span,.18,.36,.37,'#bcb3a4');
}

function board(f,signs,x,y,w,h,source,text,bg,fg,sub) {
    const [X,Z]=f.point(x,.527);
    f.box(x,y,w+.08,h+.06,.505,.45,bg);
    signs.push({source,text,sub,x:X,z:Z,y:f.base+y+h/2,yaw:f.yaw,w,h,bg,fg,border:false,
        font:q=>'bold '+q+'px Arial, sans-serif'});
}

// A single centre sample buries one jamb where the Parliament terrain
// drops towards the corner. Fit a level sill above the higher end and
// match its short approach with walkable treads in the same local frame.
function entrance(f,ground,x,w) {
    const at = offset => ground.heightAt(...f.point(x+offset,.53));
    const samples = [at(-w/2),at(0),at(w/2)];
    const top = Math.max(...samples)+.053;
    const rise = top-Math.min(...samples);
    const steps = Math.min(4, Math.ceil(rise/.17));
    for (let i=0;i<steps;i++) {
        const y = top-i*rise/steps, depth = i ? .31 : .83;
        const d = .81+.3*i, width = w+.08+i*.024;
        f.box(x,y-f.base-1,width,1,d,depth,i%2 ? '#999185' : '#a0988b');
        const [X,Z] = f.point(x,d-depth/2);
        ground.addBox(X,Z,width/2,depth/2,f.yaw,y-1,y);
    }
    return top-f.base;
}

function portal(f,signs,s,source,ground) {
    const y = entrance(f,ground,s,3.42);
    f.box(s,y-.28,3.29,5.6,.33,.32,'#242129');
    f.panel(s,y+.07,2.63,3.9,.36,'#313d45','glass');
    f.box(s,y-.05,3.06,.09,.59,.66,'#817c71');
    for (const x of [-1.31,-.71,0,.71,1.31]) f.box(s+x,y+.03,.062,3.93,.408,.081,trim);
    f.box(s,y+2.47,2.66,.065,.412,.086,trim);
    for (const x of [-.13,.13]) f.box(s+x,y+.91,.042,.47,.44,.09,'#d1b47b');
    board(f,signs,s,y+4.04,3.29,1.48,source,'GEMENII','#211f25','#f3b240','CENTER');
}

function tenant(ctx,batch,f,signs,x,width,id,colour) {
    const poi=ctx.data.pois.find(p=>p.id===id);
    if (!poi?.name || !poi.shop && !poi.amenity) return;
    const [X,Z]=f.point(x,.307);
    const y = entrance(f,ctx.ground,x,width+.18);
    f.box(x,y-.47,width+.18,4.02,.267,.28,charcoal);
    shopPane(ctx,batch,X,f.base+y+.24,Z,f.yaw,width,2.58,shopSlot([poi],X,Z));
    for (const side of [-1,1]) f.box(x+side*(width+.064)/2,y+.12,.1,2.78,.421,.27,'#524d45');
    f.box(x,y+.13,width+.19,.12,.399,.32,'#aaa093');
    board(f,signs,x,y+2.86,width+.1,.68,id,poi.name,colour,'#f4e8d3');
    (ctx.extras.fittedShopIds ??= new Set()).add(id);
}

// The 26 m lower south volume and its recessed top floors overlap in
// plan. Register the two shop openings only on the outermost wall.
export function gemenii(ctx) {
    const batch=new GeoBatch(), signs=[];
    for (const b of ctx.data.buildings) {
        if (b.id!==north && b.id!==south) continue;
        const n=b.id===north, p=b.poly, height=n?b.estimatedHeight:b.h;
        if (n ? height!==32 || p.length!==10 : height!==26 || p.length!==17) continue;
        const member=ctx.extras.buildings.sourceMembers.find(m=>m.source===b.id);
        if (!member) continue;
        const base=member.top-height;
        const main=streetWall(batch,p[n?3:1],p[n?5:3],base);
        const corner=streetWall(batch,p[n?2:3],p[n?3:5],base);
        if (Math.abs(main.span-(n?15.7:22.1))>.2 || Math.abs(corner.span-7.6)>.3 ||
            Math.abs(Math.cos(main.yaw)-(n?1:-1))>.007) continue;
        for (const f of [main,corner]) {
            f.box(f.span/2,8.6,f.span,height-8.62,.108,.18,'#dad5c9');
            groundFloor(f,f===corner?2:n?4:6,n?'#a18d78':'#826f6b',ctx.ground);
        }
        upper(main,corner,n,height);
        portal(main,signs,n?main.span*.125:main.span*3.5/6,b.id,ctx.ground);
        if (!n) {
            tenant(ctx,batch,main,signs,main.span-3.32,4.38,grocery,'#384741');
            tenant(ctx,batch,corner,signs,corner.span*.46,4.19,kitchen,'#6c3025');
        }
        const edge=n?[p[2],p[3],p[5]]:[p[1],p[3],p[5]];
        ctx.painter.poly([...edge,...edge.slice().reverse().map(([x,z])=>[x,z+(n?6:-6)])], '#a59b8f','cobble');
    }
    if (!batch.tris) return [];
    const group=batch.build('gemenii',{castShadow:false,matOverrides:{'pp-shop':shopPaneMaterial()}});
    group.add(signAtlas(signs,{name:'gemenii-lettering',night:.48}));
    group.userData.noFloor=true;
    ctx.add(group);
    ctx.extras.gemeniiSigns = signs;
    return signs;
}

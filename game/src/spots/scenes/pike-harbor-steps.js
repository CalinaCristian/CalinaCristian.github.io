// Harbor Steps Northwest Tower. The roof record is currently buried inside
// both its siblings. See research/pike-harbor-steps29.md for the two heights.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const parent='w363197072', tower='w363197073', plant='w457119622';
const plans={
    [parent]:[[56.6,224.8],[66.6,240.8],[69.3,245.2],[71,247.9],[70,249.9],[69.3,252.1],[69.2,254.2],[69.5,256.8],[70.3,258.9],[71.3,260.7],[65.4,264.4],[45.8,276.4],[38.5,264.6],[25.6,243.9]],
    [tower]:[[38.5,264.6],[69.3,245.2],[66.6,240.8],[56.6,224.8],[25.6,243.9]],
    [plant]:[[37.4,244.9],[43.7,255.1],[59.6,245.3],[53.3,235.2],[48.2,238.3],[46.9,236.2],[40.5,240.1],[41.8,242.2]]
};
const ids=[parent,tower,plant], slate='#525963', steel='#373e48', frame='#94999e', rail='#b4b8ba';
const close=(a,b)=>Math.abs(a-b)<.001;

function fits(b) {
    return b && b.backdrop && !b.holes?.length && !b.c && !b.mat && !b.layer &&
        !b.roof && !b.roofTags && b.roofH==null && b.minH==null && b.minLv==null &&
        b.estimatedHeight==null && b.estimatedLevels==null && !b.shop && !b.amenity &&
        (b.id===tower ? b.h===45 && b.lv===16 : b.h==null && b.lv==null) &&
        (b.id===parent ? b.hasParts && !b.part && b.k==='yes' && b.name==='Harbor Steps Northwest Tower'
            : b.part && !b.hasParts && b.k==='part') &&
        JSON.stringify(b.poly)===JSON.stringify(plans[b.id]);
}

function addSolid(ctx,batch,poly,low,top,paint,id) {
    batch.prism(poly,low,top,paint,'paint');
    ctx.poly(poly,{y0:low,y1:top,sources:[id]});
    ctx.ground.addPoly(poly,top,low);
}

function louvre(f,x,y,w,h) {
    f.panel(x,y,w,h,.03,'#252b32');
    for (let i=1;i<7;i++) f.box(x,y+i*h/7,w,.055,.096,.074,'#454a4c');
    for (const end of [-1,1]) f.box(x+end*w/2,y,.071,h,.115,.108,frame);
}

function rooftop(ctx,batch,room,top) {
    const p=room.poly, colour=spotWallColour(room);
    // Preserve the offset on the north side. The upper step continues
    // those same two returns towards the middle of the equipment room.
    const extend=(a,b)=>[b[0]+(b[0]-a[0])*2.45,b[1]+(b[1]-a[1])*2.45];
    const step=[p[5],p[6],extend(p[6],p[7]),extend(p[5],p[4])];
    addSolid(ctx,batch,p,top,top+3.95,colour,plant);
    addSolid(ctx,batch,step,top+3.95,top+4.81,colour,plant);
    batch.flat(p,top+3.97,'#bfbcb1','paint');
    batch.flat(step,top+4.83,'#c6c2b9','paint');
    const south=streetWall(batch,p[1],p[2],top);
    for (const x of [7.4,10.8]) louvre(south,x,.46,2.28,2.14);
    // The short row of service grilles on the eastern return is distinct
    // from the two full-height openings facing the south tower.
    for (const x of [13.55,15.06,16.57,17.63]) south.panel(x,2.33,.66,.46,.062,slate);
    louvre(streetWall(batch,p[0],p[1],top),6.1,.67,5.83,1.72);
    // Raised coping around the light-coloured membrane on both levels.
    for (let i=0;i<step.length;i++) {
        const edge=streetWall(batch,step[i],step[(i+1)%step.length],top);
        edge.box(edge.span/2,4.79,edge.span,.22,.047,.22,colour);
    }
    for (let i=0;i<p.length;i++) {
        const wall=streetWall(batch,p[i],p[(i+1)%p.length],top);
        if (i>=4 && i<=6) continue;
        wall.box(wall.span/2,3.86,wall.span,.31,.08,.24,colour);
    }
    return step;
}

// Balconies are confined to vertical stacks. Glass and frame shadows
// use the same vertex-colour batch as the solid reveals.
function apartments(f,west) {
    const bays=west ? [0,.13,.32,.51,.69,.86,1] : [0,.095,.225,.46,.561,.765,.91,1];
    const pitch=(45-13.6)/11;
    f.box(f.span/2,13.6,f.span,31.4,.085,.118,slate);
    for (let i=0;i<bays.length-1;i++) {
        const x=f.span*(bays[i]+bays[i+1])/2, w=f.span*(bays[i+1]-bays[i]);
        const balcony=west ? i===0 || i===4 : i===1 || i===5;
        const corner=west ? i===5 : i===0;
        for (let k=0;k<11;k++) {
            const y=13.6+k*pitch, light=(i*5+7*k)%9;
            const glass=balcony ? '#2e3942' : light===0 ? '#8e9c9d' : light<4 ? '#58757e' : '#45616f';
            const width=w*(corner || balcony ? .94 : .74);
            f.panel(x,y+.23,width,pitch-.39,.127,glass);
            f.panel(x,y+.23,width,.46,.156,balcony ? steel : '#69747b');
            f.panel(x,y+.65,width,.053,.181,steel);
            for (const pos of width>4 ? [-.22,.22] : [0])
                f.panel(x+pos*width,y+.22,.076,pitch-.35,.19,steel);
            if (balcony) {
                f.box(x,y,w-.04,.16,1.16,1.13,frame);
                f.box(x,y+.17,w-.14,.77,1.10,.059,'#667179');
                f.box(x,y+.94,w-.12,.065,1.13,.079,rail);
            }
        }
        if (i>0) f.box(f.span*bays[i],13.6,.34,31.4,.36,.32,frame);
    }
    for (let k=0;k<=11;k++)
        f.box(f.span/2,13.6+k*pitch-.11,f.span,.225,.258,.21,frame);
}

function street(f,low,bays,front) {
    const w=f.span/bays, y=low+4.42, h=(13.6-y)/4;
    f.box(f.span/2,low,f.span,13.6-low,.084,.12,slate);
    for(let i=0;i<bays;i++) {
        const x=(i+.5)*w;
        const tint=['#20343d','#344751','#2e4353','#1c3844'];
        f.panel(x,low+.28,w-.25,3.77,.142,tint[i%4]);
        f.box(x,low+.28,.11,3.77,.24,.19,steel);
        f.box(x,low+3.23,w-.17,.116,.22,.17,steel);
        for(let j=0;j<4;j++) {
            const Y=y+j*h;
            const inset=i%3===1 && j>0;
            f.panel(x,Y+.26,w-.4,h-.42,.147,tint[(i+2*j)%4]);
            f.panel(x+w*.04,Y+.26,w*.29,h-.42,.18,inset ? '#38404c' : '#656e79');
            for(const dx of [-.22,.22]) f.panel(x+w*dx,Y+.26,.10,h-.42,.211,steel);
            f.panel(x,Y+.26,w-.38,.55,.213,'#455461');
            f.panel(x,Y+.81,w-.38,.078,.245,'#232c36');
            if (inset) {
                f.box(x,Y+.24,w-.4,.12,.95,.89,frame);
                f.box(x,Y+.4,w-.55,.72,.91,.07,steel);
                f.box(x,Y+1.12,w-.5,.055,.95,.088,rail);
            }
        }
        if(i) f.box(w*i,low,.39,13.6-low,.45,.411,frame);
    }
    for(let j=0;j<=4;j++) f.box(f.span/2,y+j*h-.21,f.span,.29,.273,.24,frame);
    // Slatted sunshade around the top floor and a thinner entrance canopy.
    f.box(f.span/2,low+3.96,f.span,.15,1.48,1.47,steel);
    if (front) for (let i=0;i<=bays;i++) f.box(w*i,low+3.64,.085,.32,1.32,1.29,steel);
    for (let i=0;i<=bays;i++) f.box(i*w,13.29,.12,.19,1.38,1.36,steel);
    for (let j=0;j<5;j++) f.box(f.span/2,13.48,f.span,.092,.49+j*.21,.11,frame);
}

export function prepareHarborSteps(ctx) {
    if (ctx.data.id!=='pike-place' || ids.some(id=>ctx.skipBuildings.has(id))) return;
    const sites=ids.map(id=>ctx.data.buildings.find(b=>b.id===id));
    if (!sites.every(fits) || !spotWallColour(sites[2])) return;
    // 'industrial' prevents the generic arcade generating a second set
    // of display cases through the retaining wall on the plant side.
    return {id:parent, finish:()=>build(ctx,sites)};
}

function build(ctx,sites) {
    const volumes=ctx.extras.buildings?.geometryCache?.volumes;
    const [podium,house,buried]=ids.map(id=>volumes?.find(v=>v.source===id && !v.residual));
    if (!house || !podium || !buried || !close(house.h-house.datum,45) ||
        !close(house.roofTop,house.h) || !close(podium.roofTop,house.datum+8) ||
        !close(house.datum,podium.datum) || buried.roofTop>=house.h ||
        buried.surface.roof.length || buried.surface.walls.some(row=>row.length)) return;

    const batch=new GeoBatch(), [lower,upper,room]=sites, p=lower.poly, q=upper.poly;
    const top=house.h, Y=house.datum, low=podium.minH-Y, roof=Y+13.6;
    const step=rooftop(ctx,batch,room,top);
    // The podium occupies only the wedge beyond the tower's long edge.
    const terrace=p.slice(2,13);
    addSolid(ctx,batch,terrace,podium.roofTop,roof,slate,parent);
    batch.flat(terrace,roof+.02,'#afada7','paint');
    const wall=(a,b)=>streetWall(batch,a,b,Y,true);
    for (const [a,b] of [[q[0],q[1]],[q[1],q[3]],[q[3],q[4]],[q[4],q[0]]]) {
        const edge=wall(a,b);
        edge.box(edge.span/2,45,edge.span,.36,0,.24,rail);
    }
    street(wall(p[13],p[11]),low,8,true);
    street(wall(p[11],p[9]),low,6,false);
    apartments(wall(q[4],q[0]),true);
    apartments(wall(q[0],q[1]),false);
    // The steam-plant side is largely a blind wall under a stack of
    // projecting decks at its Western Avenue end (February 2026).
    const north=wall(q[3],q[4]);
    north.box(north.span/2,low,north.span,13.6-low,.09,.122,steel);
    north.box(north.span/2,13.6,north.span,31.4,.09,.122,frame);
    for (let k=0;k<11;k++) {
        const y=13.6+k*31.4/11;
        north.panel(north.span-1.93,y,3.76,2.66,.133,'#394b57');
        north.box(north.span-1.93,y,3.78,.16,1.06,1,frame);
        north.box(north.span-1.93,y+.17,3.74,.77,1.02,.071,'#65707d');
    }
    const group=batch.build('pike-harbor-steps',{castShadow:false});
    group.userData.noFloor=true;
    group.userData.ids=ids;
    ctx.add(group);
    return {top,roof,step};
}

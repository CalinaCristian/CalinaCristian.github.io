// Biserica Domnița Bălașa and the striped pavilion facing its courtyard.
// Plan, conflicting heights and photographic sources in research/domnita-balasa.md.
import { DoubleSide, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { signatureMatches } from '../../district-pack.js';
import { roofMesh } from '../../building-roofs.js';
import { canvas, canvasTexture, centroid, GeoBatch, inPoly, polyArea } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { simplifyRing } from './old-town-landmarks.js';
import { pt } from './courts-detail.js';

const church=[78564921,1180087595,1180087597,1180087598,1180087599,1180087600,
    1180202161,1180202167,1180202168,1180202169,1180202170,1180202177,1180202178,
    1180202179,1180202180,1180202181,1180202182,1180202183,1180202184,1180202185,
    1180481898,1180481908,1180481909,1180481917,1180673608,1180673617,1180673626,
    1180673627,1181018936,1181018948,1181170400,1181170401,1473684927,1473684928];
const house=[1180087605,1180202171,1180202172,1180202173,1181020870,1181147837];
const cutStone='#e1cda6', shadow='#5b432e', gold='#c19b54', slate='#455154', oxidised='#418080';
const glass='#263441', porch='#6c5744', timber='#41281c', granite='#a8a39b';
const signature=b=>[b.id,b.poly,b.h,b.minH,b.roof,b.roofH,b.rc,b.mat,b.name,b.addr,b.k,b.amenity,b.religion];

// Each building can revert independently if future data changes the plan,
// adds an interior part or supplies a conflicting measured finish.
function reserve(ctx,ids,digest,build){
    const members=ids.map(n=>ctx.data.buildings.find(b=>b.id==='w'+n));
    if(members.some((b,i)=>!b || !b.backdrop || ctx.skipBuildings.has(b.id) ||
        b.shop || b.c || b.lv!=null || b.minLv!=null || b.roofTags || b.holes?.length ||
        b.estimatedHeight!=null || b.estimatedLevels!=null || b.estimatedRoof || b.reviewedFloors!=null ||
        (i ? !b.part || b.hasParts : !b.hasParts || b.part)) ||
        !signatureMatches(digest,JSON.stringify(members.map(signature))))return;
    const parent=members[0];
    if(ctx.data.buildings.some(b=>b.part && b.poly?.length && !members.includes(b) &&
        b.poly.some(([x,z])=>x>=31&&x<=79&&z>=323&&z<=365) &&
        inPoly(...centroid(b.poly),parent.poly)))return;
    for(const b of members)ctx.skipBuildings.add(b.id);
    ctx.exclude.push(parent.poly);
    return ()=>{
        const batch=new GeoBatch(),{datum:y,bottom}=sourceRecord(parent,0,ctx.ground);
        const byId=new Map(members.map(b=>[Number(b.id.slice(1)),b]));
        const q=n=>byId.get(n).poly, tone=n=>spotWallColour(byId.get(n));
        const wall=(a,b)=>streetWall(batch,a,b,y);
        const source=members.map(b=>b.id);
        const info=build({batch,ctx,y,bottom,q,tone,wall,source,byId});
        const group=batch.build(build===temple?'domnita-balasa':'domnita-pavilion',
            {matOverrides:{...(build===temple?{courses:stripedStone()}:{}),metalRoof:new MeshStandardMaterial({
                vertexColors:true,side:DoubleSide,roughness:.58,metalness:.15})}});
        group.userData={y,source,...info};
        ctx.add(group);
    };
}

export function prepareDomnitaBalasa(ctx){
    if(ctx.data.id!=='buc-old-town')return;
    const templeModel=reserve(ctx,church,'h1:09ae1b3baa2015',temple);
    const pavilionModel=reserve(ctx,house,'h1:164ba3032a05b2',pavilion);
    if(templeModel||pavilionModel)return ()=>{templeModel?.();pavilionModel?.();};
}

// The darker band has three staggered courses of small red and pale bricks.
// UV metres are shared vertically by the adjacent mapped parts.
function stripedStone(){
    const c=canvas(256,128),g=c.getContext('2d');
    g.fillStyle='#b29e82';g.fillRect(0,0,256,128);
    for(let i=0;i<2;i++){
        g.fillStyle='#fbf5ec';g.fillRect(128*i+1,2,126,81);
        g.fillStyle='#fff';g.fillRect(128*i+3,5,120,4);
        g.fillStyle='#dbcab3';g.fillRect(128*i+3,78,122,4);
    }
    for(let j=0;j<3;j++)for(let i=-1;i<8;i++){
        g.fillStyle=(i+j*2)%5===0?'#faebcf':'#a76b54';
        g.fillRect(32*i+1+(j%2)*16,86+j*14,30,12);
    }
    const map=canvasTexture(c,{repeat:true,aniso:4});
    map.repeat.set(1/1.93,1/.71);
    return new MeshStandardMaterial({map,vertexColors:true,side:DoubleSide,roughness:.91});
}

function roof({ctx,batch,byId,y},id){
    const b=byId.get(id),profile=sourceRecord(b,0,ctx.ground).profile;
    const mesh=roofMesh(b.poly,[],profile,triangulateSource);
    const lift=([x,h,z])=>[x,y+h,z];
    for(const face of mesh.faces){
        const [a,b,c]=face.map(lift);
        batch.quad(a,b,c,a,oxidised,'metalRoof');
    }
    for(const face of mesh.walls){
        const [a,b,c,d]=face.map(lift);
        const uv=[a,b,c,d].flatMap(([x,h,z])=>[x+z,h]);
        batch.quad(a,b,c,d,'#d7be9a','courses',uv);
    }
}

function surround(f,x,h,r,w,d,c,accent=c,fill=null,n=12,lower=false){
    const p=(i,r)=>pt(f,x+(lower?1:-1)*r*Math.cos(Math.PI*i/n),h+(lower?-1:1)*r*Math.sin(Math.PI*i/n),d);
    for(let i=0;i<n;i++){
        const a=p(i,r),b=p(i+1,r);
        f.quad(a,b,p(i+1,r+w),p(i,r+w),i%2?accent:c);
        if(fill)f.quad(pt(f,x,h,d),b,a,pt(f,x,h,d),fill);
    }
}

function windowArch(f,x,lo,top,w,d=.1){
    const r=w/2,h=top-r;
    f.panel(x,lo,w,h-lo,d,glass);
    surround(f,x,h,r,.127,d,cutStone,'#95583b',glass);
    for(const s of [-1,1])f.box(x+s*(r+.054),lo,.109,h-lo,d+.02,d+.11,'#a47252');
    f.box(x,lo-.078,w+.33,.083,d+.094,d+.146,cutStone);
    f.panel(x,lo,.035,h-lo+r,d+.025,shadow);
    for(let i=lo+.61;i<h;i+=.64)f.panel(x,i,w,.031,d+.026,shadow);
}

function column(p,x,z,lo,top,r,id,flutes=false){
    const {batch,y,ctx}=p;
    const dx=r*1.24;
    batch.box(x,y+lo,z,2*dx,.21,2*dx,granite,'paint');
    batch.cyl(x,y+lo+.21,z,r,top-lo-.61,cutStone,'paint',12,.86);
    if(flutes)for(let j=0;j<12;j++){
        const a=Math.PI*j/6,u=Math.cos(a)*r,v=Math.sin(a)*r;
        batch.rod([x+u,y+lo+.25,z+v],[x+u*.86,y+top-.4,z+v*.86],.013,'#bd9c6c','paint',4);
    }
    batch.cyl(x,y+top-.4,z,r*.89,.32,gold,'paint',12,1.52);
    batch.box(x,y+top-.08,z,dx*2.4,.1,dx*2.4,cutStone,'paint');
    const ring=[[x-dx,z-dx],[x-dx,z+dx],[x+dx,z+dx],[x+dx,z-dx]];
    ctx.poly(ring,{source:'w'+id,y0:y+lo-.27,y1:y+top});
}

// A real opening between capitals. Each bay has a soffit and a back face.
function arcade(f,x,base,r,top,depth,col){
    for(let i=0;i<12;i++){
        const p=(j,d)=>pt(f,x-r*Math.cos(Math.PI*j/12),base+r*Math.sin(Math.PI*j/12),d);
        const up=([u,,v])=>[u,f.base+top,v];
        const a=p(i,0),b=p(i+1,0),e=p(i,-depth),g=p(i+1,-depth);
        f.quad(a,b,up(b),up(a),col);
        f.quad(g,e,up(e),up(g),col);
        f.quad(b,a,e,g,'#866a4c');
    }
    surround(f,x,base,r,.081,.015,cutStone);
}

function doorStop({ctx,y},f,x,w,d,id){
    const ring=[f.point(x-w/2,d),f.point(x+w/2,d),
        f.point(x+w/2,d-.58),f.point(x-w/2,d-.58)];
    ctx.poly(ring,{source:'w'+id,y0:y-.31,y1:y+3.8});
}

function stairs(p){
    const {batch,q,y,bottom,ctx}=p;
    const steps=q(1473684928),at=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
    for(let i=0;i<10;i++){
        const a=i/10,b=(i+1)/10;
        const ring=[at(steps[0],steps[6],a),at(steps[2],steps[3],a),
            at(steps[2],steps[3],b),at(steps[0],steps[6],b)];
        batch.prism(ring,bottom,y+b,i%2?'#b7aca0':'#b6b0a5','paint');
        ctx.ground.addPoly(ring,y+b,bottom);
    }
    ctx.ground.addPoly(q(1180202161),y+1,bottom);
    for(const pair of [[0,6],[2,3]]){
        const [a,b]=pair.map(i=>steps[i]),s=pair[0]===0?-1:1;
        const f=p.wall(a,b),outer=.92*s;
        const ring=[a,b,f.point(f.span,outer),f.point(0,outer)];
        ctx.poly(ring,{source:'w1180202161',y0:bottom-.5,y1:y+1.38});
        for(let j=0;j<5;j++){
            f.box((j+.5)*f.span/5,.99,f.span/5,.11+.068*j,s<0?0:.92,.92,granite);
        }
    }
}

function west(p){
    const {batch,q,tone,y,wall}=p,face=wall([50.2,327.6],[45.5,340.5]),centre=face.span/2;
    // Four supports on the porch, one high central arch and two lower openings.
    const f=wall([47.5,328.8],[44.1,338]),axes=[.28,2.99,6.83,9.55];
    const bands=[1180202181,1180202183,1180202182];
    const supports=axes.map((x,i)=>{
        const [u,v]=f.point(x,-.34);
        column(p,u,v,1,4.03,.255,i<2?bands[0]:bands[2],true);
        const edge=i===0||i===3;
        f.box(x+(edge?(i===0?-.047:.047):0),4.035,edge ? .515 : .41,edge?1.938:2.97,.021,.518,porch);
        return [u,v];
    });
    for(let i=0;i<3;i++){
        const l=axes[i],r=axes[i+1],x=(l+r)/2;
        const c=tone(bands[i]),h=i===1?7:6;
        arcade(f,x,4.03,(r-l)/2-.198,h,.47,c);
        for(const off of [.1,.17])surround(f,x,4.03,(r-l)/2-.198+off,.043,.054,off===.17?gold:shadow);
        f.box(x,h-.47,r-l,.42,.052,.087,shadow);
        for(const j of [.12,.385])f.box(x,h-j,r-l,.051,.096,.105,gold);
        f.box(x,h-.06,r-l+.01,.15,.153,2.24,porch);
        if(i===1){
            const a=pt(f,l,h,.146),b=pt(f,r,h,.146),c=pt(f,x,9,.146);
            f.quad(a,b,c,a,porch);
            for(const [u,v] of [[a,c],[b,c]])batch.rod(u,v,.097,gold,'paint',6);
            for(let j=-6;j<=6;j++)f.box(x+j*.235,7.12,.06,1.47-.222*Math.abs(j),.191,.065,gold);
            const medallion=(j,r)=>pt(f,x+Math.cos(Math.PI*j/12)*r,6.42+Math.sin(Math.PI*j/12)*r,.171);
            for(let j=0;j<24;j++){
                f.quad(medallion(j,.391),medallion(j,.47),medallion(j+1,.47),medallion(j+1,.391),gold);
                f.quad(medallion(j,0),medallion(j,.391),medallion(j+1,.391),medallion(j,0),'#39302b');
            }
            for(const s of [-1,1])for(let j=0;j<5;j++){
                const u=x+s*(.61+j*.279);
                surround(f,u,6.21,.071,.041,.146,gold,cutStone,shadow,6);
            }
        }else{
            batch.prism(q(bands[i]),y+6,y+6.132,c,'paint');
            batch.prism(q(1180202168+(i===2?1:0)),y+6.132,y+6.208,slate,'paint');
        }
    }
    for(const [a,b] of [[[49.5,329.5],[47.5,328.8]],[[44.1,338],[46.1,338.7]]]){
        const side=wall(a,b);
        arcade(side,side.span/2,4.03,side.span/2-.168,6,.392,porch);
        for(const x of [.09,side.span-.09])side.box(x,4,.192,1.947,.006,.391,porch);
        side.box(side.span/2,5.59,side.span,.28,.059,.111,shadow);
        for(const h of [5.546,5.88])side.box(side.span/2,h,side.span,.053,.063,.117,gold);
    }
    roof(p,1180202170);
    face.box(centre,1,2.38,3.06,.124,.37,'#ead9ba');
    face.box(centre,1.01,1.96,2.81,.165,.099,timber);
    doorStop(p,face,centre,2.36,.184,1180202167);
    for(const s of [-1,1])for(const h of [1.17,2.24]){
        face.box(centre+s*.49,h,.74,.86,.199,.04,'#704b34');
        face.box(centre+s*.49,h+.068,.616,.735,.212,.018,timber);
    }
    // The mapped portico masks the bottom of the circular window at close range.
    const roundel=9.43;
    for(const lower of [false,true])
        surround(face,centre,roundel,.965,.168,.21,'#966547',cutStone,glass,24,lower);
    for(let j=0;j<12;j++){
        const u=Math.sin(j*Math.PI/6),v=Math.cos(j*Math.PI/6);
        batch.rod(pt(face,centre,roundel,.224),pt(face,centre+u*.966,roundel+v*.966,.224),
            .034,'#b7ab90','paint',5);
    }
    for(const end of [0,face.span]){
        for(const [delta,c,r] of [[0,shadow,.152],[.17,cutStone,.081],[.33,'#98654a',.085]])
            batch.rod(pt(face,end,8.535-delta,.2),pt(face,centre,11-delta,.2),r,c,'paint',6);
    }
    for(let i=-7;i<=7;i++)if(Math.abs(i)>1){
        const h=10.12-.28*Math.abs(i);
        surround(face,centre+i*.77,h,.213,.093,.149,shadow,'#89593b',shadow,8);
        face.panel(centre+i*.77,h-.171,.394,.171,.15,shadow);
    }
    face.box(centre,10.89,.122,.893,.177,.24,gold);
    face.box(centre,11.4,.676,.128,.179,.24,gold);
    return supports;
}

function turret(p,id,cap,top){
    const {q,wall,batch,tone,y}=p;
    const large=top===24, low=12, height=large?20:17;
    const poly=q(cap),ctr=centroid(poly);
    const [cx,cz]=ctr, edges=simplifyRing(poly,.165);
    batch.prism(q(id),y+low,y+height,tone(id),'courses');
    const facets=polyArea(edges)>0?[...edges].reverse():edges;
    for(let i=0;i<facets.length;i++){
        const f=wall(facets[i],facets[(i+1)%facets.length]);
        const x=f.span/2;
        f.box(x,height-.34,f.span+.162,.31,.215,.327,shadow);
        f.box(x,height-.03,f.span+.237,.083,.24,.35,oxidised);
        if(f.span<1.04)continue;
        const n=large?2:1;
        for(let j=0;j<n;j++){
            const a=f.span*(j+.5)/n;
            windowArch(f,a,12.44,height-.9,Math.min(.84,f.span/n*.48),.189);
            surround(f,a,height-1.32,.63,.09,.239,cutStone,'#965937');
        }
    }
    // Corresponding octagonal cap perimeter with ribbed metal courses.
    const point=(a,r,t)=>[cx+(a[0]-cx)*r,y+height+(top-height)*t,cz+(a[1]-cz)*r];
    const profile=[[1.045,0],[1.023,.18],[.96,.4],[.818,.64],[.58,.839],[.31,.943],[0,1]];
    for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length];
        for(let j=1;j<profile.length;j++){
            const [r,t]=profile[j-1],[R,T]=profile[j];
            const u=point(a,r,t),v=point(a,R,T);
            batch.quad(u,point(b,r,t),point(b,R,T),v,oxidised,'metalRoof');
            // Narrow standing seams follow the cap instead of a cylinder
            // for every rib segment.
            const k=.042;
            if(edges.some(c=>c[0]===a[0]&&c[1]===a[1])){
                const w=point(a,r+.008,t),z=point(a,R+.008,T);
                const vec=[(cz-a[1])*k/(large?4:2),(a[0]-cx)*k/(large?4:2)];
                const side=([x,h,z],n)=>[x+vec[0]*n,h+.01,z+vec[1]*n];
                batch.quad(side(w,-1),side(w,1),side(z,1),side(z,-1),slate,'metalRoof');
            }
        }
    }
    batch.cyl(cx,y+top-.12,cz,.053,1.12,gold,'paint',8);
    batch.sphere(cx,y+top+.13,cz,.165,.201,.165,gold,'paint',8,5);
    batch.rod([cx-.138,y+top+.695,cz+.356],[cx+.138,y+top+.695,cz-.356],.061,gold,'paint',6);
    return [cx,cz,top];
}

function sideEntrance(p,cap,a,b){
    const {wall,batch,q,y,ctx,bottom}=p,f=wall(a,b),x=f.span/2;
    // Small projecting hoods remain distinct from the square tower masonry.
    batch.prism(q(cap),y+4.3,y+5,porch,'paint');
    for(const u of [.24,f.span-.24]){
        const [x,z]=f.point(u,-.23);
        column(p,x,z,1,3.16,.169,cap);
    }
    arcade(f,x,3.16,x-.24,4.34,.95,'#715f46');
    for(const h of [4.33,4.75])f.box(x,h,f.span+.12,.081,.094,.176,gold);
    f.box(x,4.95,f.span+.31,.125,.207,1.36,oxidised);
    f.box(x,1,1.41,2.22,-.946,.797,timber);
    doorStop(p,f,x,1.41,-.944,cap);
    for(let j=0;j<9;j++){
        const d0=(8-j)*.244,d1=(9-j)*.244;
        const points=[f.point(x-.913,d0),f.point(x+.913,d0),f.point(x+.913,d1),f.point(x-.913,d1)];
        batch.prism(points,bottom,y+(j+1)/9,j%2?'#c5b9ac':granite,'paint');
        ctx.ground.addPoly(points,y+(j+1)/9,bottom);
    }
    for(const sign of [-1,1]){
        const side=x+1.025*sign;
        for(let j=0;j<3;j++)f.box(side,-.24,.24,1.55-j*.33,(j+1)*.732,.733,granite);
        const barrier=[f.point(side-.12,0),f.point(side+.12,0),f.point(side+.12,2.196),f.point(side-.12,2.196)];
        ctx.poly(barrier,{source:'w'+cap,y0:bottom-.2,y1:y+1.33});
    }
    windowArch(f,x,5.12,7.76,.82,-.826);
    for(const lower of [false,true])
        surround(f,x,8.87,.326,.19,-.823,shadow,cutStone,glass,12,lower);
}

function temple(p){
    const {batch,q,y,wall,bottom,tone,ctx,source}=p;
    const low=1180202167;
    batch.prism(q(1180202161),bottom,y+1,tone(1180202161),'paint');
    for(const [id,lo,hi] of [[low,1,4],[1181018936,4,7],[1181018948,7,9]])
        batch.prism(q(id),y+lo,y+hi,tone(id),'courses');
    ctx.poly(q(low),{source:'w'+low,sources:source,y0:bottom-5,y1:y+11});
    stairs(p);
    roof(p,1473684927);
    const supports=west(p);
    const towers=[];
    for(const [base,shaft,cap,side,a,b] of [
        [1180087597,1180673617,1180673627,1180202177,[51.1,348.2],[53.6,349.1]],
        [1180087598,1180673608,1180673626,1180202178,[63,352.8],[65.6,353.8]],
        [1180087599,1180481909,1180481917,1180202179,[74,331.7],[71.5,330.7]],
        [1180087600,1180481898,1180481908,1180202180,[62.3,327],[59.7,326]]]){
        batch.prism(q(base),y+4,y+12,tone(base),'courses');
        const ring=simplifyRing(q(base),.23);
        const edges=polyArea(ring)>0?[...ring].reverse():ring;
        for(let j=0;j<edges.length;j++){
            const f=wall(edges[j],edges[(j+1)%edges.length]),x=f.span/2;
            f.box(x,11.62,f.span+.151,.189,.202,.298,shadow);
            f.box(x,11.83,f.span+.301,.174,.292,.347,oxidised);
            f.box(x,11.46,f.span+.1,.132,.157,.187,cutStone);
        }
        towers.push(turret(p,shaft,cap,20));
        sideEntrance(p,side,a,b);
    }
    // Close the central pediment at the crown of the nave under the tall drum.
    roof(p,1180087595);
    towers.push(turret(p,1180202185,1180202184,24));
    for(const [a,b] of [[[45.5,340.5],[52.2,343.1]],[[57,330.3],[50.2,327.6]],
        [[54.9,348.3],[62.7,351.4]],[[70.3,331.6],[62.5,328.4]]]){
        const f=wall(a,b),x=f.span/2;
        for(const s of [-.8,.8])windowArch(f,x+s,3.56,7.62,1.02,.28);
        surround(f,x,7.07,1.412,.149,.318,'#91512e',cutStone);
        for(let k=0;k<8;k++)surround(f,(k+.5)*f.span/8,8.359,.213,.085,.18,shadow,cutStone,shadow,6);
    }
    return {supports,towers};
}

function pavilion(p){
    const {batch,q,tone,ctx,y,wall,source,bottom}=p;
    const low=1180202171,high=1181020870,deck=1180202172,front=1180202173;
    batch.prism(q(low),bottom,y+3,tone(low),'paint');
    batch.prism(q(deck),y+3,y+3.3,tone(front),'paint');
    batch.prism(q(high),y+3.3,y+6,tone(high),'paint');
    batch.prism(q(front),y+3.3,y+4.8,tone(front),'paint');
    ctx.poly(q(low),{source:'w'+low,sources:source,y0:bottom-4,y1:y+6});
    roof(p,1181147837);
    const f=wall([48.1,353.8],[38.9,350.6]);
    const supports=[];
    for(let i=0;i<5;i++){
        const a=.17+i*(f.span-.34)/4,[x,z]=f.point(a,-.207);
        column(p,x,z,.02,2.087,.151,front);
        f.box(a,2.082,.291,1.081,.002,.39,tone(front));
        supports.push([x,z]);
        if(i<4)arcade(f,a+(f.span-.34)/8,2.087,(f.span-.34)/8-.143,3.22,.372,tone(front));
    }
    // Three red courses continue onto the return at the short west end.
    for(const [a,b] of [[[50.2,356],[47.8,355.1]],[[38.6,352],[36.2,351.2]],
        [[36.2,351.2],[35.4,353.4]],[[34.5,355.8],[34,357.7]]]){
        const w=wall(a,b),x=w.span/2;
        for(const h of [1.72,2.57,3.42])w.box(x,h,w.span,.37,.088,.161,'#a04e32');
    }
    const w=wall([47.4,355],[38.6,352]);
    for(const x of [1.41,4.72,7.87]){
        w.box(x,4.071,1.204,1.43,.117,.17,timber);
        w.panel(x,4.16,1.022,1.258,.13,glass);
        w.panel(x,4.16,.037,1.258,.136,shadow);
    }
    for(const x of [.92,4.63,8.4]){
        w.box(x,0,1.12,2.47,.125,.751,timber);
        w.panel(x,.188,.844,2.129,.132,'#49392c');
        doorStop(p,w,x,1.12,.131,low);
    }
    // The short projection has a dark slot in a projecting pale reveal.
    for(const x of [-.319,10.18]){
        f.box(x,1.06,.399,4.593,-1.193,.326,cutStone);
        f.panel(x,1.242,.171,4.151,-1.171,timber);
    }
    const s=wall([34.1,353],[33.3,355.3]);
    for(const u of [.19,s.span-.19]){
        const [x,z]=s.point(u,-.26);
        column(p,x,z,.015,2.06,.146,deck);
        s.box(u,2.05,.587,1.157,.004,.455,tone(front));
    }
    arcade(s,s.span/2,2.06,s.span/2-.284,3.24,.442,tone(front));
    s.box(s.span/2,3.3,s.span,1.18,0,1.36,tone(front));
    s.box(s.span/2,4.25,1.19,1.37,-1.182,.32,timber);
    s.panel(s.span/2,4.487,1.01,1.003,-1.151,glass);
    s.box(s.span/2,0,1.223,2.28,-1.205,.892,timber);
    doorStop(p,s,s.span/2,1.22,-1.205,low);
    return {supports};
}

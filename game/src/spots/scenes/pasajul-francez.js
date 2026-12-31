// The shop at Covaci and the two corners at Gabroveni. Each street face
// follows a surveyed OSM edge, measured left to right as seen from outside.
// Sources, photographs and limits in research/pasajul-francez.md.
import { DoubleSide, MeshStandardMaterial, Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial, streetTenant } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';
import { GRILL } from '../../shop-furniture.js';

const covaci='w658197284', west='w658197283', east='w658204330';
const rings={
    [covaci]:[[225.5,52.5],[206.1,77.5],[200.6,73.9],[213.8,57.8],[221,49.1]],
    [west]:[[240.6,19.5],[244.3,22.1],[245.2,25.9],[236.6,37.1],[237.1,37.5],
        [233.2,42.7],[232.7,42.3],[225.5,52.5],[221,49.1],[227,41.5]],
    [east]:[[257.9,30.4],[252.8,27.3],[250.4,27.9],[249.6,28.9],[231.7,52],[237.2,56],[238.1,56.6]]
};
const chalk='#eeeae2', ledge='#d0c8bc', recess='#998e81', metal='#282827', oak='#50352b';
const plaster=[3,3,508,508], grille=[526,5,756,299], scroll=[775,7,1019,191],
    stone=[525,321,1019,404], leaves=[527,425,759,634], bricks=[782,427,1014,631],
    okami=[7,533,492,663], restaurant=[6,689,1012,785], glass=[22,811,238,1016],
    menu=[280,812,553,1017], takeaway=[573,812,1012,1017];

// One small local atlas for repeating surface detail, including the holes
// through the railings. Doors, surrounds, projecting ironwork and displays
// keep their own depth. No street image or external texture at runtime.
function surfaces(){
    const sheet=canvas(1024,1024), g=sheet.getContext('2d'), random=rng(14149);
    function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
    function oval(x,y,w,h,c,a=0){
        g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill();
    }
    g.save();g.beginPath();g.rect(0,0,512,512);g.clip();
    const wash=g.createLinearGradient(0,0,0,512);
    wash.addColorStop(0,'#cec7bc');wash.addColorStop(.09,'#f8f8f5');
    wash.addColorStop(.7,'#ffffff');wash.addColorStop(1,'#bdb9b4');
    fill(0,0,512,512,wash);
    for(let j=0;j<140;j++){
        const x=random()*512,y=random()*470;
        fill(x,y,random()*13,random()*80,'rgba(112,100,80,.042)');
        for(let k=0;k<12;k++)oval(x+random()*28,y+random()*47,random()*4,random()*8,'rgba(125,107,93,.046)');
    }
    for(let j=0;j<14;j++){
        const x=random()*512,y=j<8?490:random()*490;
        for(let k=0;k<30;k++)oval(x+random()*18,y+random()*21,random()*5,random()*6,'rgba(143,126,113,.18)');
    }
    g.restore();
    for(let j=0;j<=9;j++)fill(524+j*23,2,4,301,metal);
    for(let j=0;j<=8;j++)fill(522,4+j*36,237,3.5,metal);
    for(let j=0;j<4;j++){
        const x=805+j*61;
        fill(x-3,6,6,188,metal);
        for(const s of [-1,1])for(const y of [42,126]){
            g.strokeStyle=metal;g.lineWidth=4;
            g.beginPath();g.ellipse(x+s*13,y+12,13,33,s*.24,0,Math.PI*2);g.stroke();
            oval(x+s*15,y-3,5,6,metal);
        }
        oval(x,95,9,13,metal);
    }
    for(const y of [7,23,174,187])fill(773,y,250,6,metal);
    fill(522,318,502,90,ledge);
    for(let j=0;j<8;j++){
        const x=555+j*62;
        for(let k=0;k<10;k++){
            const angle=k*Math.PI/5;
            const px=x+Math.cos(angle)*18,py=362+Math.sin(angle)*18;
            oval(px,py+3,12,5,recess,angle);oval(px,py,12,5,chalk,angle);
        }
        oval(x,363,8,7,recess);oval(x,360,7,6,chalk);
    }
    fill(524,422,238,216,'#234227');
    for(let j=0;j<1300;j++)oval(530+random()*226,427+random()*206,3,7,
        ['#477334','#365123','#719244','#244627','#597939'][j%5],random()*3);
    fill(780,424,238,211,'#877267');
    for(let i=0;i<19;i++)for(let j=0;j<10;j++)
        fill(780+25*j-(i%2)*12,425+i*11,24,10,['#9f7464','#b78571','#ae8476','#734f45'][Math.floor(4*random())]);
    fill(2,528,495,140,'#f7f8f5');g.textAlign='center';
    g.font='bold 87px Arial';g.fillStyle='#161f25';g.fillText('OKAMI',198,629);
    oval(408,581,44,35,'#a53824');fill(365,577,86,5,'#f2d184');
    g.font='italic 27px Georgia';g.fillText('foods',408,645);
    fill(1,685,1016,104,'#21677a');fill(3,778,1012,6,'#e7b847');
    g.fillStyle='#ffe8c9';g.font='bold 56px Georgia';g.fillText('The Bhanshaghar',244,755,446);
    g.font='bold 49px Arial';g.fillText('Restaurant & bar',756,754);
    const sky=g.createLinearGradient(0,810,0,1018);
    sky.addColorStop(0,'#91a4af');sky.addColorStop(.47,'#637782');sky.addColorStop(1,'#33383d');
    fill(18,806,224,214,sky);
    for(let i=0;i<15;i++)fill(20+14*i,919+Math.sin(i)*22,15,108,'rgba(20,24,30,.18)');
    fill(275,808,283,216,'#353431');
    fill(568,808,453,216,'#d5bcab');
    function bowl(x,y,r){
        oval(x,y,r,r,'#efe2ca');oval(x,y,r*.89,r*.89,'#683426');
        for(let i=0;i<58;i++){
            const a=random()*Math.PI*2,t=Math.sqrt(random())*r*.74;
            oval(x+t*Math.sin(a),y+t*Math.cos(a),.14*r,.066*r,
                ['#77a042','#d58042','#fae5b7','#a53d1c','#e4964a'][i%5],a);
        }
    }
    bowl(361,917,78);
    for(const x of [806,918])for(const y of [864,968])bowl(x,y,48);
    for(let i=0;i<6;i++){
        fill(455,856+17*i,i===5?48:79,5,'#e6d5c6');
        fill(586,874+15*i,i===5?91:138,6,'#704734');
    }
    return new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,alphaTest:.32,side:DoubleSide,roughness:.73});
}

function face(ctx,batch,v,a,b){
    const f=streetWall(batch,a,b,v.datum,true), w=f.span;
    function at(x,y,d){const [X,Z]=f.point(x,d);return [X,f.base+y,Z];}
    function tile(x,y,width,h,d,uv,colour='#fff',end=d){
        const [l,t,r,b]=uv, p=x-width/2,q=x+width/2;
        batch.quad(at(p,y,d),at(q,y,end),at(q,y+h,end),at(p,y+h,d),colour,'detail',
            [l/1024,1-b/1024,r/1024,1-b/1024,r/1024,1-t/1024,l/1024,1-t/1024]);
    }
    function room(x,y,width,h,layout){
        const [X,Z]=f.point(x,.104);
        shopPane(ctx,batch,X,v.datum+y,Z,f.yaw,width,h,6,layout);
        ctx.extras.shopBays.at(-1).fixedLayout=true;
    }
    const band=(y,h,d,c)=>f.box(w/2,y,w,h,d,d+.012,c);
    return {...f,at,tile,room,band,w,m:w/2,top:v.h-v.datum};
}

function skin(f,colour){
    const count=Math.ceil(f.w/5.6);
    for(let j=0;j<count;j++)f.tile((j+.5)*f.w/count,-.45,f.w/count,f.top+.45,.022,plaster,colour);
}

// A dark timber rebate at each opening. No furnishings behind closed
// roller doors or security grilles. Only clear shop windows get rooms.
function opening(f,x,y,w,h,c,layout){
    f.panel(x,y,w,h,.072,c);
    if(layout!=null)f.room(x,y+.065,w-.14,h-.145,layout);
    else {
        f.tile(x,y+.063,w-.123,h-.143,.088,glass,'#86817a');
        f.tile(x,y+.012,w,h-.02,.132,grille);
    }
    for(const s of [-1,1])f.box(x+s*(w/2+.026),y,.06,h,.138,.119,c);
    f.box(x,y+h,w+.121,.071,.155,.143,ledge);
}

function lowShop(edge,colour){
    const front=edge(2,1), side=edge(1,0);
    for(const f of [front,side]){
        skin(f,colour);
        f.band(-.48,.99,.054,'#44413e');
        f.band(3.79,.127,.177,metal);
        f.band(3.92,.094,.075,ledge);
    }
    for(let i=0;i<3;i++)front.panel(front.m,.95+i*.52,front.w,.031,.063,metal);
    for(let i=0;i<4;i++)front.tile((i+.5)*front.w/4,2.29,front.w/4,1.433,.062,leaves);
    front.tile(.64,1.94,1.28,.39,.065,leaves);
    opening(front,2.87,.695,3.064,2.287,metal,GRILL);
    opening(front,5.745,.285,1.215,2.314,metal,13);
    front.box(5.745,2.724,1.566,.636,.198,.19,chalk);
    front.box(5.736,3.374,1.625,.094,.608,.621,ledge);
    front.tile(5.745,2.775,1.51,.452,.21,okami);
    front.tile(3.427,.788,1.742,.826,.152,takeaway);
    for(let i=0;i<3;i++)front.tile(4.758,1.011+i*.467,.606,.442,.154,menu);
    front.box(6.135,.974,.028,.45,.197,.067,'#c4c2af');
    // Rounded stone thresholds on Covaci. Their flat backs meet the wall.
    for(let j=0;j<3;j++){
        const r=.865-j*.116, y=-.26+j*.181, h=y+.181;
        const at=(i,t,k)=>front.at(5.718-r*k*Math.cos(i*Math.PI/12),t,.029+r*k*Math.sin(i*Math.PI/12));
        for(let i=0;i<12;i++){
            front.quad(at(i,y,1),at(i+1,y,1),at(i+1,h,1),at(i,h,1),'#605f5d');
            front.quad(at(i,h,1),at(i+1,h,1),at(i+1,h,.01),at(i,h,.01),'#958e83');
        }
    }
    // Alternating canvas gores on a sloped frame.
    for(let i=0;i<17;i++){
        const x=1.166+i*.199, c=i%2?'#edd049':chalk;
        front.quad(front.at(x,2.937,.522),front.at(x+.199,2.937,.522),front.at(x+.199,3.133,.09),front.at(x,3.133,.09),c);
        front.panel(x+.0995,2.821,.199,.116,.522,c);
    }
    for(const [x,layout] of [[1.57,14],[4.172,15]]){
        opening(side,x,.699,2.083,2.208,metal,layout);
        side.tile(x,.71,2.07,.611,.173,leaves);
    }
    opening(side,6.96,.135,1.489,2.375,metal);
    side.box(6.96,-.207,1.65,.339,.424,.452,ledge);
    side.box(5.858,2.682,.696,.486,.389,.396,chalk);
    side.panel(5.696,2.742,.324,.343,.397,'#545454');
    for(const x of [2.858,8.61,19.6,30.98])side.box(x,-.182,.083,3.988,.202,.157,metal);
    for(const [x,w] of [[11.43,2.92],[15.27,1.467],[18.04,2.127],[22.91,1.493],[26.48,2.6]])
        opening(side,x,.072,w,2.581,metal);
    side.box(29.263,.032,2.614,2.584,.101,.089,metal);
    for(let j=0;j<17;j++)side.panel(29.263,.137+j*.14,2.6,.014,.115,'#393938');
}

function balcony(f,x,w,depth,bowed=false){
    const y=2.867, rail=y+.115;
    const p=x-w/2,q=x+w/2;
    const n=bowed?6:2;
    const front=i=>depth-(bowed?.27*(i*2/n-1)**2:0);
    for(let i=0;i<n;i++){
        const a=p+w*i/n,b=p+w*(i+1)/n,d=front(i),e=front(i+1);
        f.quad(f.at(a,y,d),f.at(b,y,e),f.at(b,rail,e),f.at(a,rail,d),metal);
        f.quad(f.at(a,rail,d),f.at(b,rail,e),f.at(b,rail,.025),f.at(a,rail,.025),ledge);
        f.quad(f.at(a,y,.025),f.at(b,y,.025),f.at(b,y,e),f.at(a,y,d),recess);
        f.tile((a+b)/2,rail,b-a,.728,d,scroll,'#fff',e);
    }
    for(const [a,d,e] of [[p,.029,front(0)],[q,front(n),.029]]){
        f.tile(a,rail,0,.728,d,scroll,'#fff',e);
        f.quad(f.at(a,y,d),f.at(a,y,e),f.at(a,rail,e),f.at(a,rail,d),metal);
        f.box(a+(a===p?.186:-.186),2.548,.139,.319,depth*.68,depth*.68-.025,metal);
    }
}

function upper(f,x,kind='open'){
    const arch=kind==='arch', door=arch||kind==='door', closed=kind==='blind';
    const frame=kind==='door'?oak:chalk;
    const w=arch?1.57:door?1.27:1.037;
    const base=door?2.978:3.422, head=arch?4.343:4.99;
    f.panel(x,base,w+.168,head-base,.056,recess);
    f.tile(x,base+.024,w,head-base-.024,.081,glass,closed?'#e2dcd4':'#fdfbf6');
    if(closed)f.tile(x,base+.021,w,head-base-.021,.09,plaster,'#cdc7bf');
    else {
        for(const s of [-1,0,1])f.panel(x+s*w/2,base,s===0?.043:.073,head-base,.135,frame);
        f.panel(x,head-(arch?.057:.431),w,.065,.137,frame);
    }
    for(const s of [-1,1])f.box(x+s*(w/2+.106),base,.107,head-base,.155,.14,ledge);
    if(arch){
        // Sixteen tapered stone voussoirs around the round-headed light.
        for(let i=0;i<16;i++){
            const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
            const p=(r,t,d)=>f.at(x+r*Math.cos(t),head+r*Math.sin(t),d);
            f.quad(p(.779,a,.111),p(.779,b,.111),p(.03,b,.111),p(.03,a,.111),'#7f9399');
            f.quad(p(.921,a,.167),p(.921,b,.167),p(.779,b,.167),p(.779,a,.167),i%2?chalk:ledge);
        }
        f.box(x,5.121,.202,.212,.225,.122,ledge);
    }else{
        f.box(x,head,w+.391,.101,.193,.199,chalk);
        f.box(x,head+.102,w+.509,.065,.249,.202,ledge);
        f.tile(x,head+.016,.272,.172,.26,stone);
    }
    if(!door){
        f.box(x,base-.125,w+.356,.124,.213,.209,ledge);
        f.tile(x,3.022,w+.153,.229,.093,stone);
    }
}

function building(f,colour){
    skin(f,colour);
    f.band(-.47,.862,.052,'#655f59');
    for(let j=0;j<7;j++)f.panel(f.m,.554+.316*j,f.w,.027,.042,recess);
    f.band(2.713,.098,.159,recess);
    f.band(2.811,.082,.206,chalk);
    f.band(2.893,.073,.14,ledge);
    f.band(f.top-.312,.093,.165,recess);
    f.band(f.top-.219,.127,.263,chalk);
    f.band(f.top-.092,.092,.324,ledge);
    for(const x of [.117,f.w-.117])f.box(x,2.96,.205,f.top-3.183,.116,.131,chalk);
}

function gabroveni18(edge,colour){
    const front=edge(1,0), corner=edge(2,1), first=edge(3,2), bay=edge(5,4), last=edge(7,6);
    for(const f of [front,corner,first,bay,last])building(f,colour);
    for(const f of [edge(4,3),edge(6,5)])skin(f,colour);
    // The short party wall rises above the low flat shop at the south end.
    const rear=edge(8,7);
    rear.tile(rear.m,3.985,rear.w,rear.top-3.985,.038,bricks);
    rear.box(rear.w-.59,5.35,.261,.243,.078,.058,metal);
    for(const x of [front.w*.25,front.w*.752])opening(front,x,.054,1.529,2.448,metal);
    upper(front,front.w*.28,'blind');upper(front,front.w*.72);
    const x=corner.m;
    opening(corner,x,.027,1.665,2.506,metal);
    upper(corner,x,'arch');
    balcony(corner,x,3.793,1.023,true);
    // Broken arch and central relief stand proud of the cornice.
    corner.tile(x,5.287,3.593,.214,.199,stone);
    corner.box(x,corner.top,2.343,.537,.205,.322,ledge);
    corner.tile(x,corner.top+.054,1.961,.405,.239,stone);
    for(const s of [-1,1]){
        const a=x+s*1.117,b=x+s*.117,y=corner.top+.496;
        // The two pitches have opposite slopes but both front faces
        // wind from left to right. Close the top and underside as well.
        const left=s<0?a:b, right=s<0?b:a, lo=s<0?y:y+.318, hi=s<0?y+.318:y;
        const L=(rise,d)=>corner.at(left,lo+rise,d);
        const R=(rise,d)=>corner.at(right,hi+rise,d);
        corner.quad(L(0,.253),R(0,.253),R(.152,.253),L(.152,.253),chalk);
        corner.quad(L(.152,.253),R(.152,.253),R(.152,-.116),L(.152,-.116),ledge);
        corner.quad(L(0,-.116),R(0,-.116),R(0,.253),L(0,.253),recess);
        corner.quad(R(0,-.116),L(0,-.116),L(.152,-.116),R(.152,-.116),ledge);
        corner.quad(L(0,-.116),L(0,.253),L(.152,.253),L(.152,-.116),chalk);
        corner.quad(R(0,.253),R(0,-.116),R(.152,-.116),R(.152,.253),chalk);
    }
    for(const [f,n] of [[first,5],[last,4]]){
        for(let i=0;i<n;i++){
            const u=(i+.5)*f.w/n;
            upper(f,u);
            opening(f,u,.056,1.482,2.352,metal);
        }
    }
    for(let j=0;j<3;j++){
        const u=(j+.5)*bay.w/3;
        upper(bay,u,j===1?'door':'open');
        opening(bay,u,.052,1.442,2.373,metal);
    }
    balcony(bay,bay.m,3.759,.758);
}

function gabroveni20(edge,colour){
    const front=edge(0,1), corner=edge(1,2), turn=edge(2,3), side=edge(3,4);
    for(const f of [front,corner,turn,side])building(f,colour);
    for(const [u,layout] of [[.272,13],[.701,6]]){
        upper(front,u*front.w);
        opening(front,u*front.w,.395,1.647,1.737,oak,layout);
        front.box(u*front.w,.017,1.713,.378,.101,.115,oak);
    }
    front.box(front.m,2.231,5.422,.49,.234,.234,'#285b62');
    front.tile(front.m,2.254,5.344,.443,.251,restaurant);
    front.box(front.m,2.122,5.39,.092,.582,.541,'#cbaf79');
    front.box(.155,1.71,.19,front.top-1.69,.283,.274,'#84888a');
    const x=corner.m;
    upper(corner,x,'door');
    balcony(corner,x,2.019,.73);
    opening(corner,x,.127,1.329,1.981,oak,15);
    corner.box(x,.134,1.336,.609,.143,.117,oak);
    corner.box(x,.769,.056,1.344,.147,.136,oak);
    corner.box(x,-.159,1.714,.281,.353,.37,ledge);
    corner.box(x,2.244,1.155,.436,.21,.185,'#1d5c66');
    corner.tile(x,2.26,.804,.398,.218,stone);
    side.box(5.846,2.211,10.649,.464,.17,.173,'#205465');
    side.tile(5.846,2.235,10.571,.407,.19,restaurant);
    // Timber shopfront at the north end, iron grilles further along the passage.
    for(let i=0;i<11;i++){
        const u=(i+.5)*side.w/11;
        upper(side,u,i===6?'door':'open');
        if(i<5){
            const door=i===2;
            opening(side,u,door?.055:.353,1.528,door?2.021:1.723,oak,[12,14,13,6,15][i]);
            side.box(u,door?.067:.019,1.542,door?.67:.334,.142,.115,oak);
            if(door)side.box(u,.701,.046,1.373,.136,.105,oak);
        }else opening(side,u,.054,1.496,2.381,metal);
    }
    balcony(side,6.5*side.w/11,3.467,.81);
}

export function preparePasajulFrancez(ctx){
    const fitted=new Set(), sites=[];
    for(const b of ctx.data.buildings){
        const ring=rings[b.id];
        if(!ring || ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id)
            || b.part || b.hasParts || b.holes?.length || b.c || b.mat || b.h!=null || b.minH!=null || b.minLv!=null
            || b.roofH!=null || b.roofTags || b.poly?.length!==ring.length
            || !ring.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z))continue;
        if(b.id===covaci ? b.k!=='retail'||b.lv!==1||b.roof!=='flat'||b.estimatedHeight!=null :
            b.k!=='yes'||b.lv!=null||b.roof||b.estimatedHeight!==7||b.reviewedFloors!==2||b.estimatedRoof!=='hipped')continue;
        const colour=spotWallColour(b);
        // A newly mapped tenant must take priority over dated photo signs.
        if(!colour || ctx.data.pois?.some(p=>streetTenant(p)&&inPoly(p.x,p.z,b.poly)))continue;
        sites.push({b,colour});
        fitted.add(b.id);
    }
    return {fitted,finish(){
        if(!sites.length)return;
        const batch=new GeoBatch(), fronts=[];
        for(const {b,colour} of sites){
            const v=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===b.id);
            if(!v || v.residual || Math.abs(v.roofTop-v.datum-(b.id===covaci?4:7))>.001)continue;
            const edge=(i,j)=>face(ctx,batch,v,b.poly[i],b.poly[j]);
            if(b.id===west)gabroveni18(edge,colour);
            else if(b.id===east)gabroveni20(edge,colour);
            else {
                lowShop(edge,colour);
                // The spacing pass puts one lamp on the entrance steps.
                // The shop photo places it in front of the wide window.
                // Preserve every surveyed lamp, including future additions.
                const front=edge(2,1), [x,z]=b.poly[1];
                for(const lamp of ctx.lampPoints || []){
                    if(lamp.noPost || Math.hypot(lamp.x-x,lamp.z-z)>.63 ||
                        ctx.data.furniture?.street_lamp?.some(([a,b])=>a===lamp.x&&b===lamp.z))continue;
                    [lamp.x,lamp.z]=front.point(3.796,.831);
                }
            }
            fronts.push(b.id);
        }
        if(!fronts.length)return;
        const group=batch.build('pasajul-francez',{castShadow:false,matOverrides:{
            detail:surfaces(),'pp-shop':shopPaneMaterial()}});
        group.userData.noFloor=true;
        group.userData.fronts=fronts;
        ctx.add(group);
        const eye=new Vector3(), centre=group.children[0].geometry.boundingSphere.center;
        const trim=group.children.filter(m=>m.material!==shopPaneMaterial());
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            const near=eye.distanceToSquared(centre)<195*195;
            for(const mesh of trim)mesh.visible=near;
        });
    }};
}

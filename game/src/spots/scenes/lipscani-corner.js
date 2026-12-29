// The rounded corner at Smârdan and its eastern neighbours.
// Evidence and reconstruction limits are in research/lipscani-corner.md.
import { DoubleSide, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const sites = {
    w1560544918:{h:12,draw:rounded,ring:[[40.8,-50.8],[28.3,-51.6],[27.3,-52.2],[27.2,-57.2],[28,-57.8],
        [28.1,-69.5],[27.4,-69.6],[28.1,-70.9],[28.9,-71.8],[30.1,-72.5],[31.1,-72.8],[31.2,-72.2],[40.4,-71.3]]},
    w1560544913:{h:12,draw:twins,ring:[[40.9,-47.7],[40.8,-50.8],[40.4,-71.3],[57.2,-68.7],[55.2,-45.2],
        [53.4,-45.4],[53.1,-36],[46.8,-37],[45.7,-37.1],[45.9,-39.4],[46.6,-48.3],[44.3,-48.4],[44.2,-47.8]]},
    w1560544909:{h:10,draw:garden,ring:[[59.5,-30.5],[55.6,-31.6],[56.3,-35],[57.3,-34.9],[58.1,-43.7],
        [56,-43.8],[56.1,-48.4],[58.4,-48.3],[59.5,-68.4],[65.9,-67.5],[64.1,-46.5],[61.9,-37.9]]},
};
const cream='#efe0bc', chalk='#fcf2de', shade='#ac906d', wood='#58372a', grey='#777574',
    metal='#333034', pewter='#505055', warm='#e8c79f';

// Keep the glazing, open ironwork, carved foliage and garden on one small
// sheet. No photographs are embedded. Only the glass enters the night mask.
function finish() {
    const sheet=canvas(1024,512), mask=canvas(256,128);
    const g=sheet.getContext('2d'), e=mask.getContext('2d'), random=rng(14538);
    e.fillStyle='black'; e.fillRect(0,0,256,128); e.scale(.25,.25);
    for(let j=0;j<4;j++){
        const x=j*128, sky=g.createLinearGradient(x,10,x+42,230);
        sky.addColorStop(0,'#80909c');sky.addColorStop(.44,'#434951');sky.addColorStop(1,'#25272c');
        g.fillStyle=sky;g.fillRect(x,0,128,248);
        if(j===1||j===2){e.fillStyle='#ffc687';e.fillRect(x+2,2,124,244);}
        const curtain=[17,53,31,0][j];
        for(let i=0;i<curtain;i+=3){
            g.fillStyle='rgba(212,198,177,'+(.47+.22*Math.sin(i*.45))+')';
            g.fillRect(x+i,0,3,248);
        }
        for(let i=0;i<6;i++){
            g.fillStyle='rgba(7,13,19,.26)';
            g.fillRect(x+i*21,144+random()*64,21,38);
        }
    }
    // Four cells per repeat. Cut-out gaps reveal the windows behind them.
    g.fillStyle=g.strokeStyle='#302c2a';
    for(const y of [13,37,184,206])g.fillRect(518,y,500,6);
    for(let j=0;j<4;j++){
        const x=580+j*125;
        for(const u of [-59,59])g.fillRect(x+u-2,14,5,196);
        for(const s of [-1,1])for(const v of [-1,1]){
            g.beginPath();g.moveTo(x,112);
            g.bezierCurveTo(x+s*43,112+v*9,x+s*68,112+v*59,x+s*28,112+v*64);
            g.bezierCurveTo(x+s*8,112+v*63,x+s*11,112+v*35,x+s*31,112+v*42);
            g.lineWidth=6;g.stroke();
        }
        g.fillRect(x-2,16,5,191);
    }
    // Light and shadow on a repeating acanthus frieze.
    g.fillStyle='#d4be99'; g.fillRect(0,264,504,114);
    for(const [y,c] of [[5,'#a58966'],[0,'#faebce']]){
        g.fillStyle=g.strokeStyle=c;
        for(const s of [-1,1]){
            g.beginPath();g.moveTo(252,334+y);
            g.bezierCurveTo(252+s*124,306+y,252+s*157,373+y,252+s*236,308+y);
            g.lineWidth=7;g.stroke();
            for(let i=0;i<8;i++){
                g.beginPath();g.ellipse(252+s*(45+i*23),315+y+Math.sin(i*.9)*12,9,21,-s*.86,0,Math.PI*2);g.fill();
            }
        }
        for(let j=0;j<8;j++){
            const a=j*Math.PI/4;
            g.beginPath();g.ellipse(252+23*Math.sin(a),319+y+23*Math.cos(a),10,19,-a,0,Math.PI*2);g.fill();
        }
    }
    g.fillStyle='#766f68';g.fillRect(0,387,503,125);
    for(let i=0;i<12;i++){
        g.fillStyle='#565656';g.fillRect(i*42+6,387,4,125);
        g.fillStyle='#a7a6a3';g.fillRect(i*42+10,387,2,125);
    }
    for(let j=0;j<36;j++){
        const x=528+random()*470, length=44+random()*186;
        for(let i=0;i<length;i+=5){
            g.fillStyle=['#465b32','#294226','#658143','#263723'][Math.floor(random()*4)];
            g.beginPath();g.ellipse(x+12*Math.sin(i*.1+j),262+i,6,10,random()*3,0,Math.PI*2);g.fill();
        }
    }
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,side:DoubleSide,
        roughness:.63,alphaTest:.34,emissiveMap:canvasTexture(mask),emissive:'#ffffff',emissiveIntensity:0});
    m.name='lipscani-openwork';m.userData.dayGlow=0;m.userData.nightGlow=.51;
    return m;
}

// Street coordinates increase from left to right. Depth is positive out
// from the OSM boundary. Doors and occupied displays stay on the source.
function face(batch,a,b,record,colour) {
    const f=streetWall(batch,a,b,record.datum,true);
    const at=(x,y,d)=>{const [X,Z]=f.point(x,d);return [X,f.base+y,Z];};
    const swatch=(corners,[l,t,r,v])=>batch.quad(...corners,'#fff','finish',
        [l/1024,1-v/512,r/1024,1-v/512,r/1024,1-t/512,l/1024,1-t/512]);
    function detail(x,y,w,h,d,rect){
        const l=x-w/2,r=x+w/2;
        swatch([at(l,y,d),at(r,y,d),at(r,y+h,d),at(l,y+h,d)],rect);
    }
    const band=(y,h,d,c)=>f.box(f.span/2,y,f.span,h,d,d+.016,c);
    return {...f,at,detail,swatch,band,colour,e:record.h-record.datum,m:f.span/2};
}
const leaf=[7,269,497,369], rails=[520,7,1016,223], seams=[5,391,497,508];

function light(f,x,y,w,h,seed,round=false,frame=wood,trim=cream) {
    const r=w/2, rise=round ? Math.min(.55,w*.37) : 0, top=y+h-rise;
    const u=128*(seed%4);
    f.panel(x,y,w,top-y,.122,frame);
    f.detail(x,y+.049,w-.112,top-y-.083,.133,[u+6,5,u+122,241]);
    f.panel(x,y,.047,h,.149,frame);
    f.panel(x,top-(round?.043:.393),w,.061,.15,frame);
    for(const s of [-1,1])f.box(x+s*(r+.061),y,.124,top-y,.186,.203,trim);
    if(round) {
        const p=(i,extra,d)=>f.at(x-(r+extra)*Math.cos(i*Math.PI/10),top+(rise+extra)*Math.sin(i*Math.PI/10),d);
        for(let i=0;i<10;i++){
            const a=p(i,0,.129),b=p(i+1,0,.129);
            f.quad([a[0],f.base+top-.02,a[2]],[b[0],f.base+top-.02,b[2]],b,a,'#495158');
            f.quad(a,b,p(i+1,0,.187),p(i,0,.187),shade);
            f.quad(p(i,0,.187),p(i+1,0,.187),p(i+1,.123,.187),p(i,.123,.187),trim);
        }
        f.box(x,y+h-.041,.165,.206,.255,.252,chalk);
    } else f.box(x,top,w+.32,.085,.209,.223,trim);
    f.box(x,y-.078,w+.328,.083,.238,.249,trim);
}

// A real deck, open ends and returns. Curved upper balconies have a
// semicircular leading edge made from short chords.
function balcony(f,x,y,w,d,curve=false) {
    const n=curve ? 10 : Math.ceil(w/1.98);
    const at=(i,h)=>f.at(x+w*(i/n-.5),y+h,d*(curve ? Math.sqrt(Math.max(0,1-(2*i/n-1)**2)) : 1)+.098);
    const rear=(i,h)=>f.at(x+w*(i/n-.5),y+h,.039);
    for(let i=0;i<n;i++){
        const r=curve ? [520+i*49.6,7,520+(i+1)*49.6,223] : rails;
        f.swatch([at(i,0),at(i+1,0),at(i+1,.731),at(i,.731)],r);
        f.quad(at(i,-.129),at(i+1,-.129),at(i+1,0),at(i,0),cream);
        f.quad(at(i,0),at(i+1,0),rear(i+1,0),rear(i,0),'#aaa094');
        f.quad(rear(i,-.129),rear(i+1,-.129),at(i+1,-.129),at(i,-.129),shade);
    }
    for(const i of [0,n]) {
        if(!curve)f.swatch([at(i,0),rear(i,0),rear(i,.731),at(i,.731)],[520,7,765,223]);
        f.box(x+(i?1:-1)*(w/2-.013),y-.13,.034,.131,curve?.099:d+.1,curve?.109:d+.11,cream);
    }
}

function mansard(f,rise) {
    const {at,span:w,e}=f;
    const n=Math.ceil(w/6);
    for(let i=0;i<n;i++){
        const a=w*i/n,b=w*(i+1)/n;
        f.swatch([at(a,e,-.008),at(b,e,-.008),at(b,e+rise,-.82),at(a,e+rise,-.82)],seams);
    }
    for(const x of [0,w]){
        const ends=[at(x,e,-.01),at(x,e+rise,-.82),at(x,e+rise,-2.51),at(x,e,-2.51)];
        f.quad(...(x ? ends.reverse() : ends),grey);
    }
    f.quad(at(0,e+rise,-.82),at(w,e+rise,-.82),at(w,e+rise,-2.51),at(0,e+rise,-2.51),grey);
}

function dormer(f,x) {
    const y=f.e+.017;
    f.box(x,y,1.395,1.167,-.027,1.334,warm);
    f.panel(x,y+.018,1.05,.929,.018,wood);
    f.detail(x,y+.059,.932,.814,.032,[391,10,506,235]);
    f.panel(x,y+.067,.043,.799,.048,wood);
    f.box(x,y+1.031,1.573,.118,.084,1.461,cream);
    f.box(x,y+1.156,1.634,.064,.132,1.503,pewter);
}

function cornice(f,accent) {
    f.band(4.201,f.e-4.201,.047,f.colour);
    f.band(4.177,.147,.231,cream);
    f.band(4.322,.108,.167,accent);
    f.band(f.e-.184,.118,.295,cream);
    f.band(f.e-.07,.095,.39,accent);
}

function relief(f,x,w) {
    f.panel(x,4.438,w,4.724,.064,'#d8bf93');
    light(f,x,4.644,1.271,1.862,Math.floor(x),true);
    light(f,x,7.112,1.296,1.604,Math.floor(x)+2);
    f.box(x,6.705,1.546,.137,.255,.258,cream);
    f.detail(x,6.787,1.29,.247,.182,leaf);
    for(const s of [-1,1]){
        f.box(x+.523*s,6.537,.15,.173,.194,.199,cream);
        f.panel(x+.538*s,6.536,.106,.078,.201,shade);
    }
}

function ornate(f,bays) {
    cornice(f,warm);
    const {m,e,span:w}=f, step=w/bays;
    f.band(e-.747,.486,.071,cream);
    const n=Math.ceil(w/.423);
    for(let i=0;i<n;i++)f.box((i+.5)*w/n,e-.291,.135,.127,.262,.26,chalk);
    for(let i=0;i<bays;i++){
        const x=(i+.5)*step;
        f.detail(x,e-.718,step-.169,.39,.103,leaf);
        relief(f,x,Math.min(step-.13,2.25));
        if(bays===3) dormer(f,x);
        if(i!==1){
            f.panel(x,4.349,1.249,.228,.115,shade);
            for(let j=-4;j<=4;j++)f.panel(x+j*.134,4.333,.064,.239,.145,cream);
        }
    }
    if(bays===3){
        const width=w>10 ? 4.135 : w-.265;
        balcony(f,m,4.452,width,.786);
        for(const j of [-.42,.42]){
            f.box(m+j*width,4.02,.254,.31,.62,.625,shade);
            f.box(m+j*width,4.172,.309,.144,.787,.799,cream);
        }
    }
}

// A door at the centre of the bend. All the other mapped openings
// stay clear below the sign band, including both side shop windows.
function entrance(c) {
    const {m}=c;
    c.box(m,-.154,2.562,4.41,.046,.336,c.colour);
    for(let i=0;i<9;i++)c.panel(m,.283+i*.403,2.546,.019,.052,shade);
    light(c,m,.046,1.662,3.641,2,true,wood,warm);
    c.panel(m,.036,1.678,2.873,.172,wood);
    c.box(m,2.9,1.742,.119,.222,.233,'#70412c');
    for(const s of [-1,1]){
        const x=m+s*.401;
        c.panel(x,.113,.752,2.688,.188,'#805035');
        c.panel(x,.213,.633,.581,.199,wood);
        c.panel(x,.271,.51,.458,.214,'#6f452c');
        c.detail(x,.891,.63,1.761,.207,[393,5,498,239]);
        c.box(m+s*.103,.986,.043,.34,.285,.068,'#bb8c4d');
    }
    c.detail(m,3.8,2.067,.408,.152,leaf);
    c.box(m,4.301,1.69,.242,.185,.348,shade);
    for(let i=-6;i<=6;i++)c.box(m+i*.124,4.359,.058,.202,.255,.119,cream);
    c.box(m,4.543,1.842,.069,.302,.374,cream);
    c.detail(m,6.91,1.613,.321,.292,rails);
}

function rounded(edge,board) {
    // The narrow corner is four mapped chords. The middle two support
    // the projecting glazed bay, while the end ones carry the quoins.
    for(const i of [11,10,9,8,7,6,4,2]){
        const f=edge(i,i-1);
        cornice(f,warm);
        for(let k=0;k<12;k++)f.panel(f.m,4.508+k*.405,f.span,.018,.067,shade);
        f.detail(f.m,f.e-.709,f.span-.018,.41,.086,leaf);
        if(i===10||i===7) f.box(f.m,4.38,.228,4.986,.189,.204,warm);
    }
    const corner=edge(9,7);
    // The centre OSM vertex is about 20 cm outside this chord. Bring the
    // complete bay forward so glazing never cuts through the solid.
    const a=corner.point(0,.283),b=corner.point(corner.span,.283);
    const c=edge(a,b);
    c.box(c.m,4.22,c.span,c.e-4.22,.056,.347,c.colour);
    relief(c,c.m,2.132);
    c.detail(c.m,c.e-.698,c.span-.15,.398,.112,leaf);
    c.box(c.m,c.e-.176,c.span+.161,.208,.319,.64,cream);
    c.box(c.m,4.235,c.span+.11,.181,.31,.601,cream);
    entrance(c);
    dormer(c,c.m);
    const main=edge(12,11),side=edge(5,4),end=edge(3,2);
    for(const f of [main,side,end]){
        mansard(f,1.735);
        ornate(f,f===end ? 1 : 3);
    }
    dormer(end,end.m);
    for(const f of [main,side]){
        for(const s of [-1,1])f.box(f.m+s*(f.m-.303),.032,.401,4.147,.164,.179,f.colour);
    }
    for(const y of [2.63,3.21]){
        main.box(.532,y,.736,.452,.472,.406,'#b9ae9e');
        for(let i=0;i<6;i++)main.panel(.532,y+.07+i*.059,.611,.028,.479,pewter);
    }
    // Preserve the names on the original OSM POIs. Keep the boards
    // below the string course, clear of the support brackets.
    board('n8664104645',main,main.m,3.782,2.512,.49);
    board('n3653644681',end,end.m,3.756,3.721,.492);
}

function twins(edge) {
    const f=edge(3,2), {e,span:w}=f;
    cornice(f,chalk);
    mansard(f,2.279);
    f.panel(f.m,4.411,w,4.403,.063,'#e2cbad');
    for(let i=0;i<19;i++)f.panel(f.m,4.516+i*.225,w,.017,.072,'#a4917b');
    f.band(8.379,.571,.09,chalk);
    for(const [i,x] of [1.081,3.486,5.808,8.128,11.334,13.652,15.954].entries()){
        const bow=i===2||i===5;
        const width=bow ? 1.503 : 1.028;
        light(f,x,4.55,width,1.849,2+i,false,metal,warm);
        light(f,x,6.96,width,1.589,i,bow,metal,chalk);
        f.detail(x,6.548,width+.163,.278,.16,leaf);
        if(bow) balcony(f,x,6.903,width+.14,.484,true);
        else {
            f.box(x,8.713,1.453,.099,.162,.176,cream);
            f.detail(x,6.961,width,.643,.199,[520,7,765,223]);
        }
    }
    for(const [x,w] of [[1.086,1.991],[5.808,6.465],[13.652,6.361]]){
        balcony(f,x,4.432,w,.744);
        if(x>3)f.detail(x,4.071,1.227,.193,.267,leaf);
    }
    // Four skylights sit in the sloping zinc roof, parallel to the seam.
    for(const x of [1.797,6.124,10.847,15.27]){
        const p=(dx,y,extra=0)=>f.at(x+dx,e+y,.027+extra-y*.82/2.279);
        f.quad(p(-.447,.19),p(.447,.19),p(.447,.946),p(-.447,.946),pewter);
        f.quad(p(-.374,.251,.017),p(.374,.251,.017),p(.374,.877,.017),p(-.374,.877,.017),'#a7b2ba');
    }
}

function garden(edge,board) {
    const f=edge(9,8),{e,m,span:w}=f;
    cornice(f,'#b79977');
    f.band(e-.509,.242,.264,shade);
    f.band(e-.31,.141,.54,cream);
    f.band(e-.166,.196,.699,grey);
    for(const [i,x] of [m-1.458,m,m+1.458].entries()){
        light(f,x,5.695,1.033,1.748,i,true,wood,'#c9b091');
        f.box(x,7.693,1.405,.095,.273,.287,cream);
        f.detail(x,7.516,1.08,.181,.234,leaf);
    }
    for(const s of [-1,1]){
        f.box(m+s*2.768,4.353,.52,3.65,.148,.162,'#ac927a');
        for(let i=0;i<10;i++)f.panel(m+s*2.768,4.639+.318*i,.52,.022,.152,'#856c59');
        f.box(m+s*2.71,7.021,.387,.973,.346,.359,shade);
        f.detail(m+s*2.71,7.019,.395,.918,.355,leaf);
    }
    // Folds on the pale balcony screen and cascading greenery. Keep
    // the restaurant opening visible even from directly below.
    f.box(m,5.409,5.164,.155,.767,.775,grey);
    const n=26;
    for(let i=0;i<n;i++){
        const p=(j,h)=>f.at(m+5.124*(j/n-.5),5.552+h,.754+.04*Math.cos(j*1.361));
        f.quad(p(i,0),p(i+1,0),p(i+1,.718),p(i,.718),'#e5deda');
    }
    for(const s of [-1,1]){
        f.detail(m+s*1.277,4.34,2.568,1.067,.597,[514,244,1018,510]);
        f.detail(m+s*1.093,4.48,2.013,.97,.688,[514,244,1018,510]);
    }
    f.box(m,8.541,5.134,.619,.075,.889,'#988855');
    f.box(m,8.613,1.53,1.084,.108,1.105,'#9f8565');
    f.panel(m,8.867,1.147,.628,.115,'#494445');
    for(const s of [-1,1])f.panel(m+s*.206,8.849,.045,.691,.121,cream);
    board('n7613023092',f,m,3.843,4.521,.453);
}

export function prepareLipscaniCorner(ctx) {
    const fitted=new Set(), buildings=[];
    for(const b of ctx.data.buildings){
        const site=sites[b.id];
        if(!site || ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id) ||
            b.k!=='yes' || b.part || b.hasParts || b.holes?.length || b.h!=null || b.lv!=null || b.minH!=null ||
            b.minLv!=null || b.estimatedLevels!=null || b.roof || b.roofTags || b.roofH!=null || b.c || b.mat ||
            b.estimatedHeight!==site.h || b.reviewedFloors!==3 || b.estimatedRoof!=='hipped' ||
            b.poly?.length!==site.ring.length ||
            !site.ring.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z)) continue;
        const colour=spotWallColour(b);
        if(!colour)continue;
        buildings.push({b,site,colour});
        fitted.add(b.id);
    }
    return {fitted, finish(boards) {
        // The backdrop levels the terrain before placing its solids.
        // Fit the final eaves and datum, never the pre-levelling terrain.
        const cache=ctx.extras.buildings?.geometryCache;
        if(!buildings.length || !cache)return;
        const batch=new GeoBatch(), fronts=[];
        for(const {b,site,colour} of buildings){
            const record=cache.volumes.find(v=>v.source===b.id);
            if(!record || record.residual || Math.abs(record.roofTop-record.datum-site.h)>.001) continue;
            const point=i=>Array.isArray(i) ? i : b.poly[i];
            const edge=(i,j)=>face(batch,point(i),point(j),record,colour);
            site.draw(edge,(id,f,u,y,w,h)=>{
                const p=ctx.data.pois?.find(v=>v.id===id);
                if(!p || !inPoly(p.x,p.z,b.poly)) return;
                const [x,z]=f.point(u,.21);
                for(const s of boards)if(s.source===id)Object.assign(s,{x,y:f.base+y,z,w,h,yaw:f.yaw});
            });
            fronts.push(b.id);
        }
        if(!fronts.length)return;
        const group=batch.build('lipscani-corner',{castShadow:false,matOverrides:{finish:finish()}});
        group.userData.noFloor=true;
        group.userData.fronts=fronts;
        ctx.add(group);
    }};
}

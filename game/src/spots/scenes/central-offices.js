// ARCEN photographs in research/central-offices.md and research/stelea.md. Relief
// is restricted to the photographed sides of the original OSM solids.
import { GeoBatch } from '../kit.js';
import { SHOP_FLOOR_M } from '../source-facade.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { parkFronts } from './park-fronts.js';
import { signAtlas } from '../buc.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { SKIS, BOOTS, BOARDS } from '../../shop-furniture.js';

const glass = ['#3f484c','#575c60','#50585e','#41484f','#697074','#454345','#53524d'];
const cream = '#e5d9c7', ochre = '#b49b81', soot = '#645849', iron = '#3d3633';

function sash(f,x,y,w,h,d,n,seed,wood,arch=false) {
    const straight = h-(arch ? w/2 : 0);
    f.panel(x,y,w,straight,d+.015,iron);
    for (let i=0;i<n;i++) {
        const dx = x-w/2+(i+.5)*w/n;
        f.panel(dx,y+.035,w/n-.06,straight-.06,d+.029,glass[(seed+i)%glass.length],'glass');
        if (i) f.panel(dx-w/(2*n),y,.055,straight,d+.05,wood);
    }
    for (const s of [-1,1]) f.panel(x+s*(w/2+.005),y,.07,straight,d+.052,wood);
    f.panel(x,y+straight*(arch ? .92 : .72),w,.055,d+.06,wood);
    f.box(x,y-.096,w+.24,.096,d+.16,d+.16,ochre);
    if (!arch) return;
    // Layer the rounded head above the transom, with a stone border.
    const r = w/2, spring = y+straight;
    function strip(a,b,u,v,t,colour) {
        const p = (theta,len) => {
            const [X,Z] = f.point(x+Math.cos(theta)*len,d+t);
            return [X,f.base+spring+Math.sin(theta)*len,Z];
        };
        f.quad(p(a,u),p(a,v),p(b,v),p(b,u),colour);
    }
    for (let i=0;i<12;i++) {
        const a = i*Math.PI/12, b = (i+1)*Math.PI/12;
        strip(a,b,.003,r,.026,glass[seed%glass.length]);
        strip(a,b,r,r+.12,.072,cream);
    }
    f.panel(x,spring,w+.1,.055,d+.066,wood);
    f.panel(x,spring,.041,r-.02,d+.062,wood);
}

function blanari(f,top,wall) {
    // Six groups, seen from the south. The two projecting bays start
    // over arched first-floor openings. Keep every shop pane unobscured.
    const pitch = f.span/6, y0 = SHOP_FLOOR_M, rise = (top-y0-.5)/4;
    f.box(f.span/2,y0,f.span-.015,top-y0,.075,.09,wall);
    f.box(f.span/2,y0-.08,f.span,.14,.29,.31,ochre);
    for (let i=0;i<6;i++) {
        const x = (i+.5)*pitch, oriel = i===3 || i===5, gate = i===1;
        const d = oriel ? .55 : gate ? .22 : .09;
        if (oriel || gate) {
            f.box(x,y0+.07,pitch-.32,top-y0-.17,d,d+.02,wall);
            for (const s of [-1,1]) {
                f.box(x+s*(pitch/2-.25),y0+.18,.25,top-y0-.3,d+.09,.16,'#ceb595');
                f.box(x+s*1.37,y0+.14,.12,2.32,d+.15,.19,cream);
            }
        }
        for (let j=0;j<4;j++) {
            const y = y0+rise*j+.27, arch = oriel && !j;
            const w = oriel ? 1.49 : gate ? 2.36 : 2.15;
            const h = rise*(j===3 ? .61 : .72);
            const ink = j===0 ? '#bbac92' : '#eee6da';
            sash(f,x,y,w,h,d,oriel?2:3,i*3+j,ink,arch);
            if (!arch) {
                f.box(x,y+h+.018,w+.28,.099,d+.105,.132,cream);
                for (const s of [-1,1]) {
                    f.panel(x+s*(w/2+.095),y-.03,.105,h+.1,d+.07,'#ccb99f');
                    f.box(x+s*w*.35,y-.23,.12,.17,d+.108,.13,soot);
                }
            }
            if (j===1 && !oriel) {
                for (const s of [-1,1]) f.box(x+s*1.51,y-.36,.18,rise*1.95,d+.086,.13,cream);
            }
        }
        f.box(x,top-.47,pitch-.018,.2,d+.21,d+.22,cream);
        f.box(x,top-.68,pitch-.032,.11,d+.11,.2,soot);
        for (let j=-4;j<=4;j++) f.box(x+j*.44,top-.83,.16,.31,d+.29,.31,ochre);
        if (gate) {
            f.box(x,y0+.037,3.36,.176,1.06,1.1,'#b09a86');
            f.box(x,y0+1.07,3.28,.06,1.02,.075,iron);
            for (let j=-9;j<=9;j++) f.panel(x+j*.178,y0+.21,.031,.86,.993,iron);
            for (const s of [-1,1]) f.box(x+s*1.6,y0+1.07,.06,.06,1.01,.88,iron);
            for (const y of [.33,.78]) f.panel(x,y0+y,3.2,.037,1.006,iron);
        }
    }
}

function eforie(f,top,wall) {
    const centre = f.span*.5, sill = 1.16, rise = (top-sill-.28)/6;
    f.box(centre,-1.25,f.span-.04,top+1.22,.081,.1,wall);
    f.box(centre,-1.28,f.span-.05,sill+1.3,.18,.21,'#6e6760');
    const beam = '#978f83';
    for (let i=0;i<15;i++) {
        const pitch = f.span/15, x = (i+.5)*pitch;
        const end = i===0 || i===14, main = i===7;
        const d = main ? .65 : end ? .36 : .09;
        if (main || end) {
            f.box(x,-.8,pitch,top+.8,d,d+.03,main ? beam : wall);
            f.box(x,top-.09,pitch+.14,.23,d+.15,d+.19,beam);
        }
        if (main) {
            f.panel(x,-.04,3.13,4.2,.671,iron);
            for (let j=-1;j<=1;j++) f.panel(x+j*.94,.12,.87,2.86,.698,glass[0],'glass');
            f.box(x,4.03,4,.18,1.12,1.14,beam);
            f.box(x,top-.1,pitch,.6,.63,.94,wall);
        } else {
            f.panel(x,.32,1.24,.5,d+.112,iron);
            if (!end) f.panel(x-pitch/2,sill,.087,top-sill-.18,.146,'#6e655b');
        }
        for (let j=main ? 1 : 0;j<6;j++) {
            const y = sill+j*rise+.38;
            const w = main ? 1.47 : end ? 2.27 : 2.56;
            const h = main ? rise*.64 : rise*.58;
            // The tall portal occupies the bottom of the second tier.
            if (main && j===1) continue;
            sash(f,x,y,w,h,d,end?2:3,i+j,'#afa698');
            if (end || main) f.box(x,y-.21,w+.4,.133,d+.22,.29,beam);
            if (!end && !main && (i*7+j*3)%13===1) {
                f.box(x+.83,y-.57,.78,.44,.48,.44,'#c0bbb2');
                f.panel(x+.71,y-.53,.43,.37,.502,'#514c49');
            }
        }
    }
    f.box(centre,top-.23,f.span-.02,.21,.31,.35,'#908578');
}

function academiei(f,top,wall) {
    const rise = (top-.38)/7, pitch = f.span/8;
    f.box(f.span/2,-1,f.span-.032,top+.96,.061,.1,wall);
    for (let j=0;j<7;j++) {
        const y = .48+j*rise;
        for (let i=0;i<8;i++) {
            const x = pitch*(i+.5);
            sash(f,x,y,pitch-.42,rise*.59,.085,3,j*13+i,'#b3b0a7');
            if ((i+3*j)%6===2) {
                f.box(x-.87,y-.42,.72,.44,.37,.34,'#bdb8ab');
                f.panel(x-.97,y-.37,.39,.32,.386,'#59534d');
            }
        }
        f.box(f.span/2,y-.16,f.span-.01,.12,.24,.27,'#675f56');
    }
    f.box(f.span/2,top-.14,f.span,.12,.31,.35,'#787065');
}

// Stelea Spătarul 3A, 5 and 7. Model the street faces up to the actual
// eave. No side walls or gates across the open passages are added.
function plinth(f,top,wall,skirt) {
    f.box(f.span/2,-.28,f.span-.008,top+.28,.05,.07,wall);
    f.box(f.span/2,-.29,f.span-.012,skirt+.29,.085,.09,'#978679');
    f.box(f.span/2,skirt,f.span,.064,.104,.088,'#cdb7a5');
    f.box(f.span/2,top-.16,f.span,.15,.19,.215,'#cbb09a');
    f.box(f.span/2,top-.04,f.span+.04,.058,.245,.27,'#604639');
}
function villa(f,top,wall) {
    plinth(f,top,wall,.48);
    const mid = top*.48, w = f.span;
    for (let j=1;j<=6;j++) f.panel(w/2,.52+(mid-.55)*j/7,w-.04,.014,.059,'#b9ab97');
    for (const x of [.19,w-.19,w*.424]) {
        f.box(x,mid,.23,top-mid-.2,.153,.13,cream);
        f.box(x,top-.46,.35,.18,.19,.22,cream);
    }
    f.box(w/2,mid-.08,w,.15,.18,.2,cream);
    for (let j=0;j<19;j++) f.box((j+.5)*w/19,top-.34,.11,.18,.17,.13,cream);
    for (const [i,k] of [.22,.585,.836].entries()) {
        const x = k*w;
        sash(f,x,.67,1.24,mid-.99,.093,2,i,'#846049');
        const y = mid+(i ? .075 : .53);
        sash(f,x,y,1.22,top-.81-y,.11,2,5+i,'#724535');
        for (const s of [-1,1]) f.box(x+s*.71,y-.12,.136,top-y-.6,.186,.16,cream);
        f.box(x,top-.72,1.73,.13,.22,.23,cream);
        f.box(x,top-.79,.19,.22,.24,.24,'#bfab8d');
    }
    const centre = w*.71, rail = w*.45;
    f.box(centre,mid-.14,rail+.21,.16,.81,.83,'#a58f78');
    for (const s of [-1,1]) {
        f.box(centre+s*rail*.38,mid-.32,.16,.18,.59,.57,ochre);
        const x=centre+s*rail*.5;
        for (const y of [.07,.49,.59]) f.box(x,mid+y,.041,.034,.765,.68,iron);
        for (let j=0;j<4;j++) f.box(x,mid,.029,.61,.17+j*.15,.035,iron);
    }
    for (const y of [.07,.49,.59]) f.box(centre,mid+y,rail,.034,.774,.043,iron);
    for (let j=0;j<=24;j++) f.box(centre+rail*(j/24-.5),mid,.029,.61,.754,.036,iron);
}
function pairedArch(f,top,wall) {
    plinth(f,top,wall,.63);
    const cx=f.span/2, spring=top-.97, trim='#c4997f';
    for (const s of [-1,1]) {
        const x=cx+s*.731;
        f.panel(x,.205,.73,.287,.093,'#382f2b');
        for (let j=0;j<5;j++) f.panel(x,.22+.051*j,.71,.015,.102,'#79645a');
        f.box(x,.81,1.23,.14,.214,.18,trim);
        f.panel(x,.95,1.125,spring-.95,.068,'#4f3a32');
        f.panel(x,.975,1.024,spring-1.045,.077,'#947664');
        for (let j=0;j<24;j++) f.panel(x,1+j*(spring-1.08)/24,1.022,.013,.082,'#755748');
    }
    for (const x of [cx-1.41,cx,cx+1.41]) {
        f.box(x,.76,.217,spring-.76,.18,.177,trim);
        f.box(x,spring-.19,.32,.16,.226,.235,'#d7af94');
        f.box(x,spring-.255,.269,.072,.212,.186,'#976d56');
    }
    // Two concentric elliptical arcs. The shutter lintel fills the
    // space beneath them, leaving the centre keystone in relief.
    f.box(cx,spring-.05,3.24,.125,.218,.2,trim);
    const arch = (i,r,h,d) => {
        const a = Math.PI*i/18, [x,z] = f.point(cx+r*Math.cos(a),d);
        return [x,f.base+spring+h*Math.sin(a),z];
    };
    for (let i=0;i<18;i++) {
        const a=arch(i,1.45,.506,.175), b=arch(i+1,1.45,.506,.175);
        f.quad(a,arch(i,1.59,.647,.175),arch(i+1,1.59,.647,.175),b,trim);
        f.quad(arch(i,1.45,0,.109),arch(i,1.45,.506,.109),
            arch(i+1,1.45,.506,.109),arch(i+1,1.45,0,.109),'#b3876f');
    }
    f.box(cx,spring+.18,.21,.385,.224,.13,'#e2ba9f');
}
function pinkHouse(f,top,wall) {
    plinth(f,top,wall,.37);
    f.box(.6,.06,1.03,top-.52,.068,.064,'#574035');
    for (let i=0;i<8;i++) f.panel(.18+i*.12,.08,.099,top-.58,.079,'#705343');
    f.box(.86,1,.1,.075,.111,.05,'#e6ca96');
    for (const x of [2.47,4.9]) {
        sash(f,x,.66,1.22,top-1.25,.1,2,3,'#e2d9c6');
        f.box(x,top-.55,1.39,.1,.198,.18,'#ecd9c1');
    }
}

// The service yard and sports display share the 62–68 address. The
// glazed shop runs between the piers seen from the tramway. Only its
// display windows register rooms, never the gates or the plaster gable.
function mosilor(f,top,wall,ctx,batch) {
    const w=f.span, x=w/2, ink='#272a32';
    plinth(f,top,wall,.22);
    const pier=(u,width)=>{
        f.box(u,-.26,width,4.41,.22,.19,wall);
        f.box(u,-.27,width+.04,2.26,.24,.21,'#817c77');
        f.box(u,1.99,width+.06,.085,.27,.24,'#aaa399');
    };
    for (const side of [-1,1]) {
        pier(x+side*2.64,.56);
        pier(x+side*6.6,.54);
        for(const [offset,span] of [[1.59,1.38],[4.64,3.29]]){
            const u=x+side*offset;
            f.box(u,.13,span+.12,3.5,.09,.05,ink);
            const [X,Z]=f.point(u,.112);
            const layout=span>2 ? (side<0 ? 2 : BOARDS) : (side<0 ? SKIS : BOOTS);
            shopPane(ctx,batch,X,f.base+.86,Z,f.yaw,span,2.09,2,layout);
            f.box(u,.79,span+.08,.06,.207,.13,ink);
            f.panel(u,3.02,span,.36,.113,'#d6d8d7');
            f.panel(u,3.42,span,.51,.11,side>0?'#496077':'#506a7b');
        }
        const leaf=x+side*.43;
        f.box(leaf,.16,.85,3.14,.135,.07,'#d6d4cb');
        f.panel(leaf,1.01,.70,2.18,.15,'#374953','glass');
        f.panel(leaf,.27,.68,.63,.15,'#acaeab');
        f.box(x+side*.095,1.19,.034,.37,.208,.062,iron);
        f.panel(x+side*7.38,-.23,.94,4.16,.11,'#92897c');
    }
    f.box(x,.01,2.08,.15,.34,.39,'#756e64');
    f.box(x,4.02,w,.14,.31,.28,'#b7ad99');
    f.box(x,3.39,2.32,.59,.185,.11,ink);
    const [X,Z]=f.point(x,.195);
    ctx.add(signAtlas([{x:X,z:Z,y:f.base+3.68,yaw:f.yaw,w:2.21,h:.43,
        text:'SNOWSPORTS',border:false,bg:ink,fg:'#ebece6',font:s=>'bold '+s+'px Arial'}],
        {name:'mosilor-display',night:.19}));
    for(let j=0;j<6;j++) sash(f,w*(j+.5)/6,4.68,1.14,top-5.24,.105,2,j,cream);
}

function serviceEnd(f,top,wall,ctx,batch,b) {
    plinth(f,top,wall,1.71);
    for(const [u,width] of [[.45,.84],[3.07,.66],[8.71,.86]]) {
        f.box(u,.06,width,4.16,.18,.16,wall);
        f.box(u,-.24,width+.04,2.12,.2,.18,'#807f79');
    }
    for (const [u,width] of [[1.76,1.72],[5.87,4.77]]) {
        f.panel(u,.05,width,2.84,.092,'#464646');
        for (let j=0;j<Math.ceil(width*3);j++)
            f.panel(u-width/2+j*.32,.09,.052,2.77,.14,'#82837d');
        for (const side of [-1,1])
            f.box(u+width*side*.25,.02,width/2-.06,1.74,.148,.074,'#807f7a');
        f.box(u,2.89,width+.04,.95,.153,.1,'#b5ab93');
    }
    f.box(f.span/2,4,f.span,.17,.21,.2,cream);
    for (let j=0;j<3;j++) sash(f,(j+.5)*f.span/3,4.84,1.14,top-5.43,.096,2,j,cream);
    const g=streetWall(batch,b.poly[0],b.poly[3],f.base);
    plinth(g,top,wall,.44);
    sash(g,g.span*.57,4.24,.71,2.26,.095,1,1,cream);
}

function slanic(f,top,wall,ctx,batch,b) {
    plinth(f,top,wall,1.54);
    const w=f.span, trim='#ae7867', frame='#574138';
    for(const h of [4.13,top-.94,top-.53]) f.box(w/2,h,w,.14,.235,.21,trim);
    for(let j=0;j<9;j++){
        const x=w*(j+.5)/9;
        f.box(x,top-1.21,1.9,.23,.19,.16,cream);
        sash(f,x,5.17,1.3,top-6.39,.12,2,j,frame);
        if (j%3===1) sash(f,x,.12,1.51,3.12,.13,2,j,frame,true);
        else sash(f,x,1.1,1.21,2.05,.12,2,j,frame);
        const end=x+.5*w/9;
        if(j<8) f.box(end,.16,.39,top-.84,.196,.16,'#c3ad92');
    }
    const g=streetWall(batch,b.poly[7],b.poly[0],f.base);
    plinth(g,top,'#bfaa97',1.05);
    for(const u of [.37,g.span/2,g.span-.37]) g.box(u,.06,.34,top-.25,.17,.14,'#ac8879');
}

// Low outbuilding inside the fence on Cavafii Vechi. The wall is mostly
// hidden by the railings. Keep the unobserved returns plain.
function parkOutbuilding(f,top,wall,ctx,batch,b) {
    for (let i=0;i<b.poly.length;i++) {
        const g = streetWall(batch,b.poly[i],b.poly[(i+1)%b.poly.length],f.base);
        if (g.span<.05) continue;
        g.panel(g.span/2,0,g.span,top,.045,wall);
        g.panel(g.span/2,0,g.span,Math.min(.43,top),.06,'#767372');
    }
}

// Faces are indexed on the two extracts of the same OSM rings. Validate
// endpoints so a replacement outline cannot acquire a misplaced elevation.
const fronts = {
    ...parkFronts,
    // Total height, left and right vertices, street width, yaw, builder.
    w658273515: [19,0,1,25.73,.133,blanari],
    w1474722948: [22,3,0,59.7,-3.002,eforie],
    w1075487130: [18,4,3,26.1,.135,academiei],
    w1111615361: [7,1,0,11.1,.67,villa],
    w1111615360: [5,1,0,4.41,.689,pairedArch],
    w1111615359: [4,0,1,6.56,.656,pinkHouse],
    w1111615326: [10,1,0,9.18,-2.147,serviceEnd],
    w1111615327: [10,1,0,15.85,-2.401,mosilor],
    w198139730: [11,0,1,28.42,.282,slanic],
    w1453038823: [4.2,0,1,8.8,-1.571,parkOutbuilding],
};

export function centralFronts(ctx) {
    const batch = new GeoBatch(), fitted = [];
    const solids = ctx.extras.buildings.geometryCache.volumes;
    for (const b of ctx.data.buildings) {
        const spec = fronts[b.id];
        if (!spec || b.estimatedHeight!==spec[0]) continue;
        const [,start,end,length,yaw,draw] = spec;
        const v = solids.find(v=>v.source===b.id);
        const wall = spotWallColour(b);
        if (!v || !wall || !b.poly[start] || !b.poly[end]) continue;
        const f = streetWall(batch,b.poly[start],b.poly[end],v.datum,true);
        if (Math.abs(f.span-length)>.2 || Math.cos(f.yaw-yaw)<.998) continue;
        draw(f,v.h-v.datum,wall,ctx,batch,b);
        fitted.push(b.id);
    }
    if (!batch.tris) return;
    const matOverrides=batch.parts.has('pp-shop') ? {'pp-shop':shopPaneMaterial()} : {};
    const group = batch.build('central-fronts',{castShadow:false,matOverrides});
    group.userData.noFloor = true;
    group.userData.fronts = fitted;
    ctx.add(group);
}

// Surveyed street sides in the former Antim quarter. The OSM volumes keep
// their own foundations, hip roofs and collisions. See research/antim-elevations.md.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const light = '#efece4', dark = '#333137';
const panes = ['#46515c','#434346','#74797b','#5c6669','#39404a','#676b6f'];
const gradient = (f, y, top, bottom) => (_, Y) => Y > f.base + y ? top : bottom;

// One small sheet for the fine surface wear and the three legible vertical
// signs in the ARCEN corner photo. Openings and all relief are geometry.
function finish() {
    const sheet=canvas(512,512), g=sheet.getContext('2d'), rand=rng(12235);
    g.fillStyle='#faf8f6';
    g.fillRect(0,0,512,512);
    const pixels=g.getImageData(0,0,512,304);
    for (let i=0; i<pixels.data.length; i+=4) {
        const tone=rand.range(226,268);
        pixels.data.fill(tone,i,i+3);
        pixels.data[i+3]=255;
    }
    g.putImageData(pixels,0,0);
    // Water streaks under the plaster mouldings and at the plinth.
    for (const [y,scale] of [[6,1],[64,.65],[289,-1]]) {
        g.fillStyle='rgba(91,75,56,0.14)';
        for (let i=0; i<170; i++) g.fillRect(rand()*512,y,rand()*6,scale*rand()**3*45);
    }
    for (const [x,y] of [[497,39],[454,75],[501,122],[339,97],[472,252],[394,222],
        [11,138],[147,41],[208,279],[51,249],[383,114],[42,42],[122,94]]) {
        g.fillStyle='rgba(82,76,65,.16)';
        for (let j=0; j<67; j++) {
            const u=x+rand.range(-20,20), v=y+rand.range(-12,12);
            g.fillRect(u,v,rand()*5,rand()*6);
        }
        g.beginPath();
        g.moveTo(x,y);
        for (let j=0; j<11; j++) g.lineTo(x+j*1.5+rand()*4,y+j*3+rand()*5);
        g.strokeStyle='#ab9f93';
        g.lineWidth=.61;
        g.stroke();
    }
    g.fillStyle='#ad6957';
    g.font='17px sans-serif';
    g.fillText('29',320,368);
    for (const [j,word,ink,paper] of [[0,'VIESSMANN',light,'#c44536'],[1,'GRUNDFOS',light,'#243445'],
        [2,'REHAU','#505152',light]]) {
        const x=5+83*j;
        g.fillStyle=paper;
        g.fillRect(x,312,78,198);
        g.save();
        g.translate(x+39,411);
        g.rotate(-Math.PI/2);
        g.fillStyle=ink;
        g.textAlign='center';
        g.font='bold 26px sans-serif';
        g.fillText(word,0,8);
        g.restore();
    }
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.88});
    m.name='spot-antim-plaster';
    return m;
}

function print(batch,f,x,y,w,h,d,c,left,top,right,bottom) {
    const p=(u,v)=>{const [X,Z]=f.point(u,d);return [X,f.base+v,Z];};
    const a=left/512,b=right/512,l=1-bottom/512,t=1-top/512;
    batch.quad(p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h),c,'print',[a,l,b,l,b,t,a,t]);
}

function sash(f, x, y, w, h, depth, n, frame, index) {
    f.panel(x,y,w,h,depth,frame);
    const pitch = (w-.07)/n;
    for (let j=0; j<n; j++) {
        const tone = panes[(index+j)%panes.length];
        f.panel(x+(j-(n-1)/2)*pitch,y+.074,pitch-.06,h-.14,depth+.012,
            gradient(f,y+h/2,tone,panes[(index+4)%panes.length]));
    }
}

function ac(f, x, y, d) {
    f.box(x,y,.72,.48,d+.36,.37,'#c7c2b9');
    f.panel(x+.19,y+.09,.19,.3,d+.37,'#b4b1a7');
    const point = a => {
        const [X,Z] = f.point(x-.105+.187*Math.cos(a),d+.38);
        return [X,f.base+y+.246+.187*Math.sin(a),Z];
    };
    for (let i=-2; i<=2; i++) f.panel(x-.105,y+.24+i*.054,.345-i*i*.017,.014,d+.389,'#999b9a');
    for (let j=1; j<7; j+=2)
        f.quad(point(0),point(j*Math.PI/4),point((j+1)*Math.PI/4),point((j+2)*Math.PI/4),'#616362');
}

// The curved glazing turns between two straight returns. Use one continuous
// arc through the OSM chamfer. The shop below steps back under the first floor.
function gladiolelor({ batch, side, bottom, eave, tint }) {
    const f=side(1,2), corner=side(2,3), balcony=side(3,4);
    const front=.46, first=3.52, level=(eave-first)/4;
    const base='#949393', metal='#565660';
    for (const wall of [f,balcony]) {
        const x=wall.span/2;
        wall.box(x,bottom,wall.span,first-bottom,.065,.075,gradient(wall,1,'#787778',base));
        wall.box(x,first,wall.span,eave-first,front,front+.01,tint);
        wall.box(x,eave-.13,wall.span,.13,.75,.76,metal);
    }
    for (const x of [2.18,6.07]) {
        sash(f,x,.12,2.86,.84,.095,3,light,1);
        f.panel(x,1.84,1.86,1.39,.09,'#665f5c');
        f.panel(x,1.9,1.73,1.27,.11,'#e2dfda');
        for (let i=1; i<10; i++) f.panel(x,1.9+i*.123,1.72,.018,.119,'#c1bfbb');
        f.box(x,3.16,1.89,.18,.23,.17,light);
    }
    sash(f,10.52,.11,2.84,3.14,.094,3,light,3);
    f.panel(10.52,2.28,2.84,.1,.12,light);
    f.box(10.52,-.18,3.07,.31,.43,.44,'#b7afa5');
    f.box(10.83,.91,.042,.51,.21,.1,light);
    for (const x of [1.93,6.94]) {
        sash(balcony,x,.16,2.53,.75,.096,3,light,3);
        sash(balcony,x,2.01,2.53,1.34,.096,3,light,4);
    }
    for (let i=0; i<3; i++) {
        const y=first+level*i+.77;
        for (const [x,w,n] of [[2.13,3.23,3],[6.18,3.17,3],[8.55,.77,1],[10.36,.63,1]]) {
            f.panel(x,y,w+.14,1.86,front+.013,metal);
            sash(f,x,y+.025,w,1.72,front+.027,n,light,i+Math.floor(x));
            f.box(x,y-.025,w+.17,.055,front+.15,.16,light);
        }
        if (i===1) f.panel(2.13,y+.06,3.11,1.6,.516,'#e7e4df');
        ac(f,10.91,y-.19,front);
    }
    for (const x of [.32,7.99]) {
        f.box(x,first,.084,eave-first,.568,.12,metal);
        f.box(x,bottom,.084,first-bottom,.124,.127,metal);
        f.box(x,first-.084,.084,.094,.566,.481,metal);
    }
    // Loggias facing the cross street and the upper terrace.
    for (const wall of [balcony,f]) {
        const top = wall===f;
        const x=top?wall.span/2:wall.span/2+.42, width=top?wall.span:wall.span-.84;
        for (let i=top?3:0; i<4; i++) {
            const y=first+i*level;
            wall.panel(x,y,width,level-.14,.474,gradient(wall,y+1,'#aba69e','#f5efe4'));
            for (const sign of [-1,1])
                sash(wall,x+sign*width*.24,y+.12,width*.32,2.02,.49,3,light,4+i);
            wall.box(x,y,width,.24,.96,.52,tint);
            wall.panel(x,y+.24,width,.72,.91,gradient(wall,y+.5,'#9fadb0','#bbc3bf'));
            wall.box(x,y+.97,width,.043,.95,.072,light);
            for (let j=0; j<8; j++) wall.panel(x+(j-3.5)*width/8,y+.23,.042,.77,.929,light);
            if (!top) ac(wall,x-.15,y+1.98,.48);
        }
    }

    // A shallow bowed ribbon, meeting the two outside corners exactly.
    const bend = (depth,t) => {
        const a=f.point(f.span,depth), b=balcony.point(0,depth);
        const c=corner.point(corner.span/2,1.61+depth*1.23);
        return a.map((v,i)=>v*(1-t)**2+2*t*(1-t)*c[i]+t*t*b[i]);
    };
    const livery=['#e5dfd8','#cd9585','#b1bdca','#884d4d','#e1e2d8','#b84337','#d2cbc0','#273341','#dddad5'];
    for (let i=0; i<9; i++) {
        const section = d => streetWall(batch,bend(d,i/9),bend(d,(i+1)/9),corner.base);
        const low=section(.065), wall=section(front);
        low.panel(low.span/2,bottom,low.span,first-bottom,0,base);
        const label=[5,7,8].indexOf(i);
        if (label<0) low.panel(low.span/2,.25,low.span-.026,3.11,.019,livery[i]);
        else print(batch,low,.013,.25,low.span-.026,3.11,.02,'#ffffff',11+83*label,318,78+83*label,504);
        if (i===4 || i===6) {
            for (let j=0; j<4; j++) {
                low.panel(low.span/2,.78+.59*j,.242,.28,.044,j%2?'#939591':'#acb7b8');
                low.panel(low.span/2,.676+.59*j,.316,.059,.044,'#757479');
            }
        }
        wall.panel(wall.span/2,first,wall.span,eave-first,0,tint);
        const soffit = p => [p[0],corner.base+first,p[1]];
        corner.quad(soffit(bend(.065,i/9)),soffit(bend(.065,(i+1)/9)),
            soffit(bend(front,(i+1)/9)),soffit(bend(front,i/9)),base);
        for (let j=0; j<3; j++) {
            const y=first+j*level+.75;
            wall.panel(wall.span/2,y,wall.span+.012,1.88,.016,light);
            wall.panel(wall.span/2,y+.04,wall.span-.055,1.73,.029,
                gradient(wall,y+.9,['#8392a1','#afb3ac','#637180'][(i+2*j)%3],panes[(i+j)%6]));
            wall.panel(wall.span/2,y+1.79,wall.span+.02,.1,.037,dark);
        }
        wall.panel(wall.span/2,eave-2.72,wall.span-.04,2.58,.03,panes[i%6]);
        wall.panel(wall.span/2,eave-2.74,wall.span+.027,.85,.066,'#d1dad9');
        wall.panel(wall.span/2,eave-1.89,wall.span+.02,.053,.08,light);
        const lip=section(.75);
        lip.panel(lip.span/2,eave-.13,lip.span,.13,0,metal);
        const at=(d,j,y)=>{const [X,Z]=bend(d,j/9);return [X,corner.base+eave+y,Z];};
        const core=j=>{const [X,Z]=corner.point(j*corner.span/9,0);return [X,corner.base+eave,Z];};
        corner.quad(at(front,i,-.13),at(front,i+1,-.13),at(.75,i+1,-.13),at(.75,i,-.13),light);
        corner.quad(at(.75,i,0),at(.75,i+1,0),core(i+1),core(i),metal);
    }
}

// Antim 45. A projecting stepped stair bay separates the open first
// floor balconies and the second-floor balconies enclosed in glass.
function antim({ batch, side, eave, bottom, tint }) {
    const f=side(0,5), mid=f.span/2;
    const stone='#b9ad9f', edge='#ece5da';
    f.box(mid,bottom,f.span,eave-bottom,.07,.08,tint);
    f.panel(mid,bottom,f.span,.79-bottom,.087,stone);
    print(batch,f,.04,.79,f.span-.08,eave-.81,.08,tint,8,5,428,300);
    f.box(mid,2.87,4.72,eave-2.69,.602,.62,tint);
    print(batch,f,mid-2.34,2.88,4.68,eave-2.73,.613,tint,121,7,344,283);
    for (const y of [2.86,5.64]) f.box(mid,y,3.28,.093,.766,.18,stone);
    for (const sign of [-1,1]) f.box(mid+sign*1.633,2.871,.129,4.423,.69,.16,'#c9bdb2');
    f.box(mid,eave+.18,2.87,.31,.62,.64,tint);
    f.box(mid,eave+.48,3.02,.077,.665,.68,dark);
    for (const x of [3,mid,f.span-3]) {
        const centre=x===mid;
        for (let i=-1; i<=1; i++) {
            const p=x+i*1.19;
            f.panel(p,.018,.84,.696,.098,'#85786c');
            f.panel(p,.035,.772,.65,.11,'#343132');
            for (let j=-2; j<=2; j++) f.panel(p+j*.134,.035,.026,.65,.128,'#695b55');
        }
        sash(f,x,1.32,2.86,1.29,.12,3,'#593d32',4);
        f.panel(x,2.38,2.86,.22,.151,'#593d32');
        f.box(x,1.267,centre?4.76:5.01,.087,.231,.25,edge);
        const d=centre ? .63 : .102;
        for (let j=0; j<2; j++) {
            const y=3.53+j*2.2;
            sash(f,x,y,centre?3.04:2.92,1.38,d,3,dark,j+2);
            if (centre) {
                f.box(x,y-.08,3.29,.115,.77,.18,edge);
                continue;
            }
            // The outer ends curve towards the return. Three short facets
            // carry the parapet and the pale line along the coping.
            const sign=x<mid?-1:1, start=x+sign*1.8;
            const arc = a => [start+sign*.55*Math.sin(a),.38+.55*Math.cos(a)];
            f.box(x-sign*.32,y-.704,4.26,.627,.93,.94,gradient(f,y-.34,'#b2a69b',tint));
            f.box(x-sign*.32,y-.077,4.27,.097,.965,.975,edge);
            f.box(x-sign*.32,y-.742,4.25,.05,.983,.993,edge);
            f.panel(x-sign*.32,y-.963,4.25,.22,.091,gradient(f,y-.88,'#92847a',tint));
            for (let i=0; i<3; i++) {
                const a=arc(i*Math.PI/6), b=arc((i+1)*Math.PI/6);
                const point=([u,d],h)=>{const [X,Z]=f.point(u,d);return [X,f.base+y+h,Z];};
                const [l,r]=sign===1?[a,b]:[b,a];
                for (const [lo,hi,c] of [[-.704,-.077,tint],[-.077,.02,edge]])
                    f.quad(point(l,lo),point(r,lo),point(r,hi),point(l,hi),c);
            }
            if (j) {
                for (const s of [-1,1]) f.box(x-sign*.32+s*2.091,y,.073,1.51,.953,.9,'#9a9590');
                sash(f,x-sign*.32,y,4.25,1.51,.945,6,'#999e9f',3);
                f.panel(x-sign*.32,y+1.14,4.25,.046,.975,'#c0c3c2');
                f.box(x-sign*.32,y+1.51,4.41,.08,1.14,1.16,'#675c54');
            } else f.panel(x,y+1.38,4.41,.12,.103,'#97877b');
        }
        for (let j=-1; j<=1; j++) sash(f,x+j,8.075,.93,.782,d,1,edge,j+2);
        f.box(x,8.008,3.04,.07,d+.14,.18,edge);
        if (!centre) {
            f.box(x,9.265,4.97,.069,.267,.28,edge);
            f.box(x,eave-.063,5.03,.078,.373,.39,dark);
            ac(f,x+(x<mid?-1:1)*1.12,7.604,.109);
        }
    }
    ac(f,mid-.85,5.33,.668);
}

function crest(f,x,radius,y,h) {
    const at = (i,r,d) => {
        const a=i*Math.PI/12;
        const [X,Z]=f.point(x-r*radius*Math.cos(a),d);
        return [X,f.base+y+h*r*Math.sin(a),Z];
    };
    for (let j=0; j<12; j++) {
        const strip = (lo,back,hi,front,c) =>
            f.quad(at(j,lo,back),at(j+1,lo,back),at(j+1,hi,front),at(j,hi,front),c);
        strip(0,.102,.714,.102,'#b19a7c');
        strip(.714,.102,.79,.21,'#d1bc9d');
        strip(.79,.21,.92,.21,'#ede0c6');
        strip(.92,.21,1,.27,'#beb097');
        strip(1,.27,1,-.16,'#886553');
    }
}

function georgescu({ batch, side, eave, bottom, tint }) {
    const f=side(1,0), x=f.span/2, wood='#8d4f40', stone='#b6a692';
    f.box(x,bottom,f.span,3.235-bottom,.051,.061,tint);
    print(batch,f,0,.21,f.span,2.914,.063,tint,3,4,509,290);
    f.panel(x,bottom,f.span,.21-bottom,.067,'#8b786d');
    f.box(x,2.54,f.span,.082,.126,.144,stone);
    f.box(x,3.123,f.span,.106,.196,.21,'#eadac1');
    f.box(x,3.226,f.span,.053,.231,.24,'#896d5c');
    for (const [p,w,h] of [[.69,.607,.46],[5.76,1.095,.695],[f.span-.64,.556,.46]]) {
        crest(f,p,w,3.228,h);
        const width=p>9 ? .768 : w*1.67;
        f.box(p,.21,width,2.914,.099,.11,'#e0d6c5');
        print(batch,f,p-width/2,.21,width,2.914,.11,'#e3daca',5,4,135,290);
        f.box(p,.623,width,.102,.16,.17,stone);
        f.box(p,.728,width+.025,.076,.211,.224,'#f2e2c2');
    }
    // Raised medallion and the paired scrolls below the central arch.
    const disc=(x,y,w,h,d,c)=>{
        const point=a=>{
            const [X,Z]=f.point(x+w*Math.cos(a),d);
            return [X,f.base+y+h*Math.sin(a),Z];
        };
        for(let j=1; j<11; j+=2)
            f.quad(point(0),point(j*Math.PI/6),point((j+1)*Math.PI/6),point((j+2)*Math.PI/6),c);
    };
    disc(5.76,3.461,.217,.224,.14,'#d6c2a5');
    disc(5.76,3.461,.158,.168,.156,'#b49b79');
    disc(5.76,3.461,.128,.132,.168,'#dccbb3');
    for(const sign of [-1,1]) for(let j=0; j<3; j++) {
        disc(5.76+sign*(.25+.13*j),3.387-j*.021,.087,.103,.146,'#dfcdb1');
        disc(5.76+sign*(.21+.19*j),2.29+.022*j,.126,.078,.151,'#a19179');
        disc(5.76+sign*(.21+.19*j),2.33+.022*j,.119,.079,.164,'#f0e0c1');
    }
    for(let j=0; j<12; j++) {
        const u=4.89+j*.159;
        f.panel(u,2.637,.068,.427,.12,stone);
        f.panel(u+.024,2.637,.025,.427,.14,'#f6eaca');
    }
    for(let j=0; j<46; j++) f.panel(4.795+.113*j,3.033,.063,.08,.16,'#f1e1c6');
    // The boarded joinery, red door and neighbouring letter slot remain
    // separate from the weathered render around them.
    f.panel(2.979,.109,3.18,2.08,.11,'#71534a');
    f.panel(2.48,.147,2.032,.775,.13,'#aca38b');
    for(let j=0; j<3; j++) {
        const u=1.81+.667*j;
        f.panel(u,.966,.617,1.15,.132,['#a9b3a6','#c79b75','#d1a47f'][j]);
        if(j) for(let k=-1; k<=1; k++) f.panel(u+k*.174,.97,.02,1.139,.144,'#ad7753');
    }
    f.panel(2.478,1.817,.678,.053,.16,wood);
    f.panel(4.042,.147,.901,2,.134,wood);
    f.panel(4.042,1.511,.65,.499,.148,'#4b4541');
    f.panel(3.836,1.511,.222,.499,.161,'#daa777');
    f.box(2.977,2.172,3.307,.131,.191,.216,'#cebaa0');
    f.box(2.977,.013,3.327,.114,.23,.252,stone);
    f.box(1.326,bottom,.11,2.766-bottom,.202,.177,'#934f38');
    sash(f,7.328,1.225,.902,1.122,.098,1,'#4e3a34',1);
    f.panel(8.779,.096,1.101,2.091,.13,'#8c725b');
    f.panel(8.779,.104,.946,2,.147,'#b3a395');
    for(let j=-2;j<=2;j++) f.panel(8.779+j*.173,.124,.015,1.965,.157,'#a59280');
    f.panel(8.779,1.578,.367,.052,.169,dark);
    print(batch,f,9.445,1.56,.404,.308,.15,tint,315,346,344,372);
    f.box(8.779,2.198,1.219,.111,.2,.219,'#b69a7a');
    const flank=side(0,3);
    flank.panel(flank.span/2,bottom,flank.span,eave-bottom,.036,'#b8aeaa');
    for (let i=0; i<3; i++) print(batch,flank,i*flank.span/3,.08,flank.span/3,eave-.24,.045,'#b8aeaa',5,4,509,290);
    flank.box(flank.span/2,eave-.16,flank.span,.139,.236,.254,'#755546');
    f.box(f.span-.033,.146,.172,2.445,.127,.165,'#b8876d');
    for(let j=0; j<23; j++) f.panel(f.span-.053, .18+j*.107, .141+j%2*.086,.022,.136,'#cbb29a');
    for (const [u,w,h] of [[1.22,.28,.38],[3.74,1.09,1.46]]) sash(flank,u,eave-.46-h,w,h,.054,2,wood,3);
}

const houses = [
    ['w419487947',12246,18,6,[[177.2,440.2],[160.7,444.4],[166.9,457.4],[171.2,459.6],[181.2,457.4]],gladiolelor],
    ['w565046898',12071,12,4,[[131.9,223.5],[146,234.1],[143.5,239.9],[140.2,237.3],[137.1,240.4],[124.1,235.9]],antim],
    ['w239902315',12235,4,1,[[200,391.9],[208.5,386.2],[223.5,408.4],[215,414.1]],georgescu],
];

export function addAntimElevations(ctx) {
    if (ctx.data.id!=='buc-parliament') return;
    const batch=new GeoBatch(), ids=[];
    for (const [id,pin,height,levels,ring,build] of houses) {
        const b=ctx.data.buildings.find(b=>b.id===id);
        if (b?.inventoryPin!==pin || b.estimatedHeight!==height || b.reviewedFloors!==levels ||
            b.estimatedRoof!=='hipped' || b.shop || b.amenity || b.c || b.mat || b.k!=='yes' ||
            b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null || b.part || b.hasParts ||
            b.roof || b.roofTags || b.roofH!=null || b.holes?.length ||
            ctx.skipBuildings.has(id) || JSON.stringify(b.poly)!==JSON.stringify(ring)) continue;
        const v=ctx.extras.buildings.geometryCache?.volumes.find(v=>v.source===id);
        if (!v || v.residual || !(v.h>v.datum && v.h<v.roofTop) || Math.abs(v.roofTop-v.datum-height)>.001) continue;
        const side=(a,z)=>streetWall(batch,b.poly[a],b.poly[z],v.datum,true);
        build({batch,side,bottom:v.minH-v.datum,eave:v.h-v.datum,tint:spotWallColour(b)});
        ids.push(id);
    }
    if (ids.length) {
        const group=batch.build('antim-elevations',{castShadow:false,matOverrides:{print:finish()}});
        group.userData.ids=ids;
        ctx.add(group);
    }
}

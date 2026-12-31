// Strada Palatul Justiției 60. See research/zet.md for the four exposures.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { signAtlas } from '../buc.js';
import { polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const id='w1327927520';
const ring=[[-49.2,342.5],[-30.5,347.2],[-31.6,351.7],[-36.4,353.2],[-51,349.6]];
const plinth='#687781', portal='#3a4045', frame='#f6f4ed', wood='#865e42',
    fascia='#3c5046', green='#365948', glass='#46524c', eave=2.35;

export function prepareZet(ctx) {
    if(ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id))return;
    const b=ctx.data.buildings.find(r=>r.id===id);
    if(!b || b.name!=='Zet' || b.amenity!=='restaurant' || b.k!=='yes' || b.h!==3 || b.lv!==1 ||
        b.part || b.hasParts || b.minH!=null || b.minLv!=null || b.estimatedHeight!=null ||
        b.estimatedRoof || b.roof || b.rc || b.roofTags || b.c || b.mat || b.holes?.length ||
        b.poly?.length!==ring.length || ring.some(([x,z],i)=>b.poly[i][0]!==x || b.poly[i][1]!==z) ||
        !spotWallColour(b))return;
    ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const {datum,bottom}=sourceRecord(b,0,ctx.ground);
        const batch=new GeoBatch(), signs=[], wall=spotWallColour(b);
        const [nw,ne,east,se,sw]=b.poly;
        const face=(l,r)=>streetWall(batch,l,r,datum);
        const park=face(sw,se), corner=face(se,east), end=face(east,ne);
        const street=face(ne,nw), west=face(nw,sw);
        batch.prism(b.poly,bottom,datum+.105,plinth,'paint');
        batch.flat(b.poly,datum+.108,'#ceb596','paint');
        batch.prism(b.poly,datum+2.24,datum+eave,wall,'paint',{bottom:true});
        for(const f of [street,west,end]) {
            f.box(f.span/2,.10,f.span,.14,0,.16,plinth);
            f.box(f.span/2,.24,f.span,2,0,.16,wall);
        }
        parkFront(park,wall,signs);
        diningWindows(park,8.1,4);
        diningWindows(corner,0,3);
        serviceWall(street,end,wall,signs);
        roof(batch,b.poly,west,end,street,park,corner,wall);
        forecourt(batch,park,corner,end,street,signs);
        const group=batch.build('zet-restaurant',{castShadow:false});
        group.userData.source=id;
        if(typeof document!=='undefined')group.add(signAtlas(signs,{name:'zet-letters',night:.45}));
        ctx.add(group);
        ctx.colliders.push({...polyCollider(b.poly,bottom-30,datum+b.h),holes:[],source:id,sources:[id]});
    };
}

function forecourt(batch,park,corner,end,street,signs) {
    // Match the turn in footway 1327927513 and leave the OSM Robinia
    // at (-30.2,350.1) in the little gated bed on the street corner.
    const y=park.base, p=end.point, L=end.span;
    batch.prism([park.point(0,0),corner.point(0,0),p(0,0),p(.28,1.87),
        p(.28,3.8),p(-1.18,3.8),[-42.5,357.4],park.point(0,5.48)],y-.25,y+.009,'#847c73','paint');
    // Meet the south kerb of service way 23485005 along the full run.
    batch.prism([street.point(street.span,0),street.point(0,0),p(L,1.88),p(.28,1.88),
        p(.28,3.8),street.point(-3.8,2.15),street.point(street.span,2.15)],y-.3,y+.054,'#aea99f','paint');
    street.box(street.span/2-1.9,-.21,street.span+3.8,.28,2.17,.145,'#cec7b7');
    const fence=(a,b)=>{
        const f=streetWall(batch,a,b,y);
        f.box(f.span/2,-.165,f.span,.37,.067,.14,'#bcb3a2');
        for(const h of [.3,1.05])f.box(f.span/2,h,f.span,.04,.024,.044,green);
        const n=Math.ceil(f.span/.142);
        for(let i=0;i<n;i++)f.box(i*f.span/n,.2,.027,.93,0,.03,green);
    };
    fence(p(.28,0),p(.28,1.87));
    fence(p(.28,1.87),p(L,1.87));
    fence(p(L,1.87),p(L,0));
    end.box(.49,0,.06,2.39,1.86,.059,fascia);
    end.box(.49,1.48,1.18,1.01,1.94,.096,fascia);
    lettering(signs,end,.49,2.04,1.11,.41,1.95,'RESTAURANT');
    lettering(signs,end,.49,1.52,1.11,.52,1.95,'Zet');
    street.box(-.93,.07,.054,1.56,.28,.057,'#c17332');
    street.box(-.93,.5,.54,.43,.34,.17,'#d8d2b5');
    street.panel(-.93,.67,.12,.065,.349,glass);
}

function lettering(signs,f,u,y,w,h,d,text,fg='#007544') {
    const [x,z]=f.point(u,d);
    signs.push({source:id,text,x,z,y:f.base+y+h/2,yaw:f.yaw,w,h,bg:frame,fg,
        border:false,font:q=>(text==='Zet'?'italic ':'')+'bold '+q+'px Arial, sans-serif'});
}

function parkFront(f,wall,signs) {
    f.box(2.92,.10,5.84,.14,0,.18,plinth);
    f.box(2.92,.24,5.84,2,0,.18,wall);
    f.box(1,.11,.96,1.97,.034,.06,'#47352f');
    f.box(1.36,1,.14,.035,.068,.04,'#ccc8ae');
    for(const x of [2.7,4.05]) {
        f.box(x,1.52,.51,.38,.045,.05,frame);
        f.panel(x,1.57,.41,.28,.05,glass);
    }
    // Projecting service cupboard immediately to the left of the vestibule.
    f.box(5.05,.10,1.65,1.71,.24,.27,wall);
    f.box(5.05,1.81,1.74,.073,.29,.31,plinth);
    f.box(5.05,.08,1.66,.14,.245,.04,plinth);
    f.box(6.9,-.07,2,.18,.63,.68,'#a79b86');
    f.box(6.9,.11,1.81,.08,.44,.5,'#bcad92');
    for(const x of [6.11,7.69])f.box(x,.105,.82,2.22,.193,.37,portal);
    f.box(6.9,1.9,1.02,.43,.194,.37,portal);
    f.box(6.9,.108,1,.09,.2,2.6,'#b59b75');
    f.box(6.9,.19,1.29,2.05,-2.37,.11,'#edcd95');
    for(const x of [6.36,7.44])f.box(x,.18,.12,2.06,-.13,2.32,'#d8bd95');
    f.box(6.9,1.94,1.13,.64,.55,.39,'#21292c');
    lettering(signs,f,6.9,2.32,1.05,.21,.56,'TRIBVNAL','#263545');
    lettering(signs,f,6.9,1.99,1.05,.33,.56,'Zet');
    f.box(8.12,.10,.076,2.24,.104,.09,'#c8c7c3');
}

function diningWindows(f,from,count) {
    const width=(f.span-from)/count;
    f.box(from+width*count/2,.10,width*count,.21,0,.16,plinth);
    f.box(from+width*count/2,2.135,width*count,.105,0,.15,frame);
    for(let i=0;i<count;i++) {
        const x=from+width*(i+.5);
        for(const side of [-1,1])f.box(x+side*(width/2-.052),.31,.104,1.825,.044,.17,frame);
        f.panel(x,.31,width-.10,.79,.003,'#a9b3ad');
        f.panel(x,1.10,width-.10,.08,.003,'#bec6c0');
        f.box(x,1.18,width-.10,.047,.026,.09,frame);
        f.box(x,.31,width-.10,.063,.048,.19,frame);
        // The clear upper lights look into a furnished dining room.
        f.box(x,.11,width,2.13,-2.24,.08,'#ae896a');
        f.box(x,1.26,.57,.64,-2.18,.078,wood);
        f.panel(x,1.302,.48,.556,-2.175,'#e7dcbe');
        f.panel(x,1.355,.39,.446,-2.17,i%2?'#695441':'#585748');
        f.box(x,.11,.12,.71,-1.14,.12,wood);
        f.box(x,.81,.88,.14,-.86,.7,'#efdfc1');
        for(const side of [-1,1]) {
            f.box(x+side*.56,.11,.07,1.2,-.94,.49,'#63392c');
            f.box(x+side*.41,.56,.27,.077,-.95,.46,'#985945');
        }
        f.box(x,1.87,.026,.37,-1.13,.026,wood);
        f.box(x,1.71,.28,.16,-1,.28,'#ffe5b6');
    }
}

function serviceWall(f,end,wall,signs) {
    for(const [u,door] of [[7.16,true],[9.1,false],[11.3,true],[13.3,false],[15.18,false],[16.36,false]]) {
        const y=door ? .12:1.53, h=door?1.96:.43, w=door?1:.61;
        f.box(u,y,w,h,.03,.04,'#c2c0b6');
        f.panel(u,y+.035,w-.094,h-.08,.036,door?frame:glass);
        if(door)f.box(u+.35,.94,.125,.036,.08,.062,'#5d6466');
    }
    for(const u of [5.56,8.16,14.26,17.81])f.box(u,0,.081,2.32,.104,.10,'#cdcac0');
    for(const [face,u,y] of [[f,6.19,1.68],[f,8.27,1.71],[f,12.54,1.72],[end,2.57,1.28]]) {
        face.box(u,y,.8,.49,.32,.34,'#d7d3c6');
        face.panel(u-.07,y+.042,.46,.4,.325,'#828381');
        for(let j=1;j<6;j++)face.panel(u-.07,y+.042+j*.061,.46,.014,.33,'#bcbab0');
        face.panel(u+.28,y+.36,.14,.036,.33,'#6f8c92');
    }
    end.box(1.37,.108,.98,1.87,.031,.05,'#d2d3cd');
    end.panel(1.37,.16,.87,1.72,.041,'#999d9a');
    end.box(2.15,1.99,2.94,.09,.44,.48,wood);
    end.box(2.15,2.08,3.03,.06,.48,.5,green);
    end.box(2.34,2.49,.43,.145,.01,.05,glass);
    end.box(3.53,1.4,.96,.49,.032,.05,wall);
    lettering(signs,end,3.53,1.42,.91,.45,.041,'Zet');
    lettering(signs,f,17.1,1.14,1.03,.47,.043,'Zet');
}

function vertex([x,z],y) { return [x,y,z]; }
function roof(batch,p,west,end,street,park,corner,wall) {
    const y=west.base;
    const v=p.map(q=>vertex(q,y+eave));
    // Ridge meets the two unequal gables. The last roof bay turns with
    // the chamfer instead of continuing above the path beyond the corner.
    function gable(f,centre,rise,half,d,colour) {
        const pt=(x,h)=>vertex(f.point(centre+x,d),y+h);
        const lo=pt(-half,eave), hi=pt(half,eave);
        const l=pt(-.032,rise),r=pt(.032,rise);
        batch.quad(lo,hi,r,l,colour,'paint');
        for(const [a,b] of [[lo,l],[l,r],[r,hi]])batch.rod(a,b,.047,fascia,'paint',5);
        return [l,r];
    }
    const [wn,ws]=gable(west,west.span/2,2.95,west.span/2,0,wall);
    const [es,en]=gable(end,end.span/2,2.95,end.span/2,0,wall);
    const mid=ws.map((n,i)=>n+(es[i]-n)*park.span/street.span);
    batch.quad(v[1],v[0],wn,en,green,'paint');
    batch.quad(en,wn,ws,es,fascia,'paint');
    batch.quad(v[4],v[3],mid,ws,green,'paint');
    batch.quad(v[3],v[2],es,mid,green,'paint');
    for(const f of [street,park,corner]) {
        f.box(f.span/2,eave-.125,f.span+.19,.106,.198,.23,wood);
        f.box(f.span/2,eave-.07,f.span+.22,.08,.23,.25,fascia);
    }
    for(const [a,b,left,right] of [[v[0],v[1],wn,en],[v[4],v[3],ws,mid],[v[3],v[2],mid,es]]) {
        const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
        const count=Math.ceil(length/.39);
        for(let i=1;i<count;i++) {
            const split=(a,b)=>a.map((val,j)=>val+(b[j]-val)*i/count);
            // A folded seam cast into the roof, with no buried end caps.
            const base=split(a,b), top=split(left,right);
            const shift=(q,s)=>[q[0]+(b[0]-a[0])*s/length,q[1]+.004,q[2]+(b[2]-a[2])*s/length];
            const side=a===v[0]?-.017:.017;
            batch.quad(shift(base,-side),shift(base,side),shift(top,side),shift(top,-side),'#466654','paint');
        }
    }
    const [l,r]=gable(park,6.9,2.96,1.26,.48,portal);
    const a=vertex(park.point(5.64,.48),y+eave), b=vertex(park.point(8.16,.48),y+eave);
    const back=q=>{const [x,z]=park.point(6.9,-2),[u,v]=park.point(6.9,.48);return [q[0]+x-u,q[1]-.17,q[2]+z-v];};
    for(const [s,t] of [[a,l],[l,r],[r,b]])batch.quad(s,t,back(t),back(s),green,'paint');
    park.box(6.9,2.24,2.44,.11,.48,.54,portal);
}

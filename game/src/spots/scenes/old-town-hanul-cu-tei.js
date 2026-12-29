// Hanul cu Tei. Both vaulted footways join the open court. See research/hanul-cu-tei.md.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { shopPane, shopPaneMaterial, shopSlot } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';

const id='r19931391';
const outer=[[202,-126.9],[213,-128.4],[226.8,-130.2],[221.6,-92],[221.3,-87.6],[219.8,-56.3],[208.1,-56.8],[205.6,-56.9],[204.5,-56.2],[201,-56.4],[200.1,-57.3],[196.7,-57.5],[198.7,-83.9],[199.3,-92.3]];
const inner=[[211.4,-121.9],[212.6,-122],[214.8,-122.1],[214.4,-115.7],[210.6,-64.5],[208.7,-64.6],[206.9,-64.8]];
const routes=[
    ['w658009188',outer[1],inner[1]], ['w658009189',inner[1],inner[5]], ['w658009190',inner[5],outer[6]],
];
const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const move=(a,b,d)=>point(a,b,d/length(a,b));
const wood='#4c3022', iron='#302f2b', moulding='#f1e6d0';
const inside=new Set(['n1814904274','n10775260926','n10775260927','n10775438987','n10775962189','n10775962190','n10775962192','n10775962193']);

export function prepareTei(ctx,inn) {
    const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    if (ctx.data.id!=='buc-old-town' || inn?.id!==id || inn.lv!==4 || inn.k!=='yes' ||
        inn.h!=null || inn.minH!=null || inn.minLv!=null || inn.part || inn.hasParts || inn.roofTags || inn.roof ||
        ctx.skipBuildings.has(id) || !equal(inn.poly,outer) || !equal(inn.holes,[inner])) return;
    for (const [way,a,b] of routes) {
        const r=ctx.data.ways.find(w=>w.id===way);
        if(r?.k!=='footway' || !equal(r.pts,[a,b]) || (way==='w658009189'?!!r.tunnel:r.tunnel!=='yes')) return;
    }
    ctx.skipBuildings.add(id);
    ctx.exclude.push(inn.poly);
    // Each cut ends ON a mapped segment. The two walls and two ceilings
    // therefore cover exactly the former ring minus the open courtyard.
    const n=[move(outer[1],outer[0],1.51),move(outer[1],outer[2],1.51),
        move(inner[1],inner[2],1.09),move(inner[1],inner[0],1.09)];
    const s=[move(outer[6],outer[7],1.57),move(outer[6],outer[5],1.57),
        move(inner[5],inner[4],1.46),move(inner[5],inner[6],1.46)];
    const west=[outer[0],n[0],n[3],inner[0],inner[6],s[3],s[0],...outer.slice(7)];
    const east=[n[1],...outer.slice(2,6),s[1],s[2],inner[4],inner[3],inner[2],n[2]];
    return {inside, finish:signs=>{
        const {datum,bottom,height}=sourceRecord(inn,0,ctx.ground);
        const b=new GeoBatch(), ivory=spotWallColour(inn) || '#e4dcc8', top=datum+height;
        for (const ring of [west,east,s,n]) {
            const bridge=ring===n || ring===s;
            const cap = bridge ? [ring[0],ring===s?outer[6]:outer[1],ring[1],ring[2],
                ring===s?inner[5]:inner[1],ring[3]] : ring;
            b.prism(cap,bridge ? datum+3.58 : bottom,top,ivory,'concrete',{noTop:true});
            b.flat(cap,top,'#66544a','roofs');
            ctx.poly(cap,{y0:bridge ? datum+2.72 : bottom-30,y1:top,source:id,sources:[id],
                building:true,holes:[],passageCeiling:bridge});
        }
        const edge=(a,z)=>{
            const w=length(a,z), dx=(z[0]-a[0])/w, dz=(z[1]-a[1])/w, yaw=Math.atan2(-dz,dx);
            const at=(u,v)=>[a[0]+dx*u-dz*v,a[1]+dz*u+dx*v];
            const box=(u,y,v,width,height,depth,c,key='concrete')=>{
                const [x,z]=at(u,v);
                b.box(x,datum+y,z,width,height,depth,c,key,yaw);
            };
            return {w,yaw,box,at};
        };

        const tenants=ctx.data.pois.filter(p=>inside.has(p.id));
        const face=(p,h)=>[p[0],datum+h,p[1]];
        const panel=(a,z,c,d,col,key)=>{
            b.quad(a,z,c,d,col,key);
            b.quad(d,c,z,a,col,key);
        };
        // Hip ends stop short of the two party walls. The surveyed 8 m is
        // approximate, as are the ridge heights and the arch clearances.
        for(const [a,z,c,d] of [
            [[202.1,-121.8],inner[0],inner[6],[197.7,-65.25]],
            [inner[3],[224.4,-115.7],[220.1,-64.5],inner[4]],
        ]) {
            const p=point(a,z,.5),q=point(d,c,.5),u=face(move(p,q,3.6),8),v=face(move(q,p,3.6),8);
            const eaves=[a,z,c,d].map(t=>face(t,height));
            for (let i=0;i<4;i++) {
                const l=[u,u,v,v];
                const j=(i+1)%4;
                b.quad(eaves[j],eaves[i],l[i],l[j],'#64564c','roofs');
            }
        }

        function vault(ring,south) {
            const [left,right,inRight,inLeft]=ring;
            const curve=t=>2.72+.64*Math.sqrt(Math.max(0,1-(2*t-1)**2));
            let p=face(left,curve(0)),q=face(inLeft,curve(0));
            for (let i=1;i<=16;i++) {
                const t=i/16, next=face(point(left,right,t),curve(t)),end=face(point(inLeft,inRight,t),curve(t));
                panel(p,next,end,q,south?'#d7cbbb':'#915841',south?'concrete':'brick');
                for (const [a,z] of [[p,next],[q,end]]) {
                    panel(a,z,[z[0],datum+3.58,z[2]],[a[0],datum+3.58,a[2]],ivory,'concrete');
                    b.rod(a,z,.085,moulding,'stone',6);
                }
                p=next; q=end;
            }
            const sides=south ? [[left,inLeft],[inRight,right]] : [[right,inRight],[inLeft,left]];
            for (const [i,[a,z]] of sides.entries()) {
                const gate=edge(a,z);
                const u=i===0 ? 1.15 : gate.w-1.15;
                for (let j=0;j<11;j++) gate.box(u+(j-5)*.15,.06,.09,.035,2.39,.045,iron,'metal');
                for (const y of [.14,.42,2.33]) gate.box(u,y,.09,1.61,.055,.052,iron,'metal');
                for(const side of [-1,1])gate.box(u+.77*side,.06,.09,.066,2.46,.073,iron,'metal');
                lantern(gate,gate.w*.5,2.22);
            }
            const {w,box,at,yaw}=edge(...(south?[left,right]:[right,left]));
            for (const x of [-.2,w+.2]) {
                box(x,-.4,.01,.37,3.92,.31,moulding,'stone');
                box(x,.02,.11,.43,.42,.29,'#968d81','stone');
                box(x,2.58,.09,.5,.16,.29,moulding,'stone');
            }
            box(w/2,3.27,.085,.26,.39,.26,moulding,'stone');
            const [x,z]=at(w/2,.24);
            signs.push({x,z,y:datum+3.79,yaw,w:2.83,h:.39,text:'HANUL CU TEI',bg:'#36271c',fg:'#e7c995',
                font:k=>'700 '+k+'px Georgia,serif'});
            const mid=point(left,inRight,.5);
            ctx.lampPoints.push({x:mid[0],z:mid[1],h:2.66,noPost:true});
        }
        function lantern(e,u,y) {
            e.box(u,y+.35,.155,.042,.065,.34,iron,'metal');
            e.box(u,y+.32,.26,.23,.045,.2,iron,'metal');
            e.box(u,y+.03,.26,.158,.29,.14,'#ffdd9e','glass');
            e.box(u,y,.26,.21,.047,.19,iron,'metal');
            for(const p of [-1,1]) e.box(u+.087*p,y+.04,.33,.021,.29,.03,iron,'metal');
        }
        vault(n,false); vault(s,true);

        // Timber windows and iron rails are batched with the masonry. The
        // ground panes use the same near-field 3D fittings as other shops.
        function sash(e,u,y,w,h,arched=false) {
            const {at,box}=e;
            const base=y+h-(arched ? .36 : 0);
            box(u,y,.048,w,base-y,.09,wood,'wood');
            box(u,y+.08,.086,w-.15,base-y-.12,.052,'#404443','glass');
            box(u,y,.113,.057,base-y,.05,wood,'wood');
            box(u,base-.35,.114,w,.065,.05,wood,'wood');
            box(u,y-.06,.08,w+.28,.085,.25,moulding,'stone');
            if(!arched)return;
            const pt=(t,rise)=>face(at(u+w*t/2,.081),base+rise);
            let a=pt(-1,0);
            for(let i=1;i<=10;i++){
                const t=i/5-1,z=pt(t,.36*Math.sqrt(Math.max(0,1-t*t)));
                b.quad(pt(t-.2,-.008),pt(t,-.008),z,a,'#3d4041','glass');
                b.rod(a,z,.068,moulding,'stone',6);
                a=z;
            }
            box(u,base+.29,.093,.16,.21,.19,moulding,'stone');
        }
        function rail(e,u,y,w,depth) {
            const {box}=e;
            box(u,y,.5*depth,w+.16,.13,depth+.12,'#c8bba7','stone');
            for (let j=0;j<=Math.round(w/.14);j++)
                box(u-w/2+j*w/Math.round(w/.14),y+.12,depth,.023,.83,.026,iron,'metal');
            for(const yy of [.18,.82,.95]){
                box(u,y+yy,depth,w+.07,.037,.05,iron,'metal');
                for(const m of [-1,1])box(u+m*w*.5,y+yy,depth/2,.037,.037,depth,iron,'metal');
            }
        }
        function display(e,u,w,shop=tenants){
            const [x,z]=e.at(u,.114);
            shopPane(ctx,b,x,datum+.23,z,e.yaw,w,2.38,shopSlot(shop,x,z));
            for (const x of [u-w/2,u+w/2]) e.box(x,.18,.115,.1,2.48,.15,wood,'wood');
            for (const y of [.18,2.15,2.59]) e.box(u,y,.114,w+.13,.09,.15,wood,'wood');
            e.box(u,.21,.141,.052,2.41,.09,wood,'wood');
        }
        const street=(a,z)=>{
            const e=edge(a,z);
            e.box(e.w/2,-.49,.01,e.w,.68,.13,'#958e82','stone');
            e.box(e.w/2,3.99,.06,e.w,.12,.24,moulding,'stone');
            e.box(e.w/2,6.34,.09,e.w,.16,.32,moulding,'stone');
            return e;
        };
        const left=street(outer[11],outer[10]),oriel=street(outer[9],outer[8]),right=street(outer[6],outer[5]);
        for(const e of [left,oriel]){
            sash(e,e.w/2,4.31,1.28,1.75,true);
            display(e,e.w/2,e.w-.81,ctx.data.pois.filter(p=>p.id==='n6564941890'));
        }
        for(const [a,z] of [[outer[10],outer[9]],[outer[8],outer[7]]]){
            const e=street(a,z);
            sash(e,e.w/2,4.31,.66,1.74,true);
        }
        const over=street(outer[7],outer[6]);
        sash(over,over.w-.94,4.31,1.08,1.75,true);
        sash(right,.94,4.31,1.08,1.75,true);
        for(let j=0;j<4;j++){
            const u=2.82+j*2.49;
            sash(right,u,4.24,1.22,1.82,true);
            display(right,u,1.84,[]);
            right.box(u+1.17,0,.022,.22,6.33,.17,moulding,'stone');
        }
        rail(right,6.56,4.09,4.36,.7);
        const north=street(outer[2],outer[1]),northRight=street(outer[1],outer[0]);
        for (const e of [north,northRight]) {
            const xFromGate=x=>e===north?e.w-x:x;
            for (let i=0;i<3;i++){
                const u=xFromGate(1.85+(i+.5)*(e.w-2)/3);
                e.box(u,.52,.06,1.56,2.12,.13,wood,'wood');
                e.box(u,.5,.119,.05,2.16,.05,iron,'metal');
                for(const y of [.84,2.27])e.box(u,y,.14,1.48,.075,.054,iron,'metal');
            }
            for (let i=0;i<2;i++) {
                const u=xFromGate((i+1)*e.w/2.67);
                sash(e,u,4.21,1.38,1.85);rail(e,u,4.11,1.72,.21);
            }
        }
        sash(north,north.w,4.21,1.34,1.91,true);
        rail(north,north.w,4.11,1.9,.26);
        const innerNorth=edge(inner[0],inner[2]),innerSouth=edge(inner[4],inner[6]);
        for (const m of [.25,.75]) sash(innerSouth,m*innerSouth.w,4.18,1,1.87,true);
        for(const m of [.13,.39,.61,.87]) sash(innerNorth,m*innerNorth.w,4.54,.52,1.09);

        for(const [a,z,count] of [[inner[6],inner[0],14],[inner[2],inner[3],2],[inner[3],inner[4],12]]) {
            const e=edge(a,z), {box,w}=e, step=w/count;
            box(w/2,-.6,.015,w,.8,.13,'#918679','stone');
            box(w/2,3.49,.065,w,.21,.27,wood,'wood');
            box(w/2,3.68,.045,w,.55,.11,'#704d35','wood');
            box(w/2,4.17,.087,w,.088,.2,wood,'wood');
            for(let j=0;j<count;j++){
                const u=(j+.5)*step;
                display(e,u,step*.62);
                box(u-step*.48,-.14,.05,.23,3.62,.19,moulding,'stone');
                if (j%2===1) lantern(e,u-step*.48,2.47);
                for(const m of [-1,1]){
                    box(u+m*.365*step,.29,.073,.31,2.28,.092,'#3d3b39','metal');
                    for(const yy of [.52,2.27])box(u+m*.365*step,yy,.12,.33,.048,.05,iron,'metal');
                }
                for(let k=0;k<3;k++)sash(e,u+(k-1)*step/3,4.29,step/3-.043,1.91);
            }
        }
        ctx.add(b.build('hanul-cu-tei',{matOverrides:{'pp-shop':shopPaneMaterial()}}));
    }};
}

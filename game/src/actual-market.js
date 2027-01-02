// Piața Sfântul Ștefan 17. This shop fills a photographed gap. Neither
// adjoining OSM polygon is the shop. See research/actual-market.md.
import { streetFrame } from './mosilor-yard.js';
import { rgb } from './geobuild.js';
import { footprintCells } from './building-parts.js';

const south = [[559.762,-538.1123],[558.6968,-522.7872],[551.8682,-522.3649],
    [552.0828,-507.0398],[563.546,-506.6952],[570.8436,-538.1123]];
const north = [[569.0073,-561.3055],[573.8962,-561.3611],[577.1555,-559.3718],
    [574.866,-548.6365],[569.7863,-548.4586]];
const depth=7.5, base=.18, floor=.50, ceiling=3.54, ridge=4.168, overhang=.94;
const frame='#55524d', lip='#88847b', render='#aaa59c', trim='#bab4a7', rubber='#242021';
const red='#bc1520', fabric='#df3b39', seam='#921722', dark='#252125', warm='#f9ddad';

function matches(b,pts) {
    return b && !b.skip && !b.minH && !b.overlapCut && !b.holes?.length && !b.passages?.length &&
        b.ring?.length===pts.length && pts.every(([x,z],i)=>
            Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.025);
}

export function actualMarketPlan(bRecs,onRibbon) {
    const s=bRecs.find(b=>b.sourceId==='w418249649'), n=bRecs.find(b=>b.sourceId==='w178837511');
    if (!matches(s,south) || !matches(n,north)) return null;
    const a=[s.ring[5][0]+1.25,s.ring[5][1]-.29];
    const b=[n.ring[3][0]-.81,n.ring[3][1]+.29];
    const {w,p}=streetFrame(null,a,b,base,0,ceiling);
    const planPoint=(u,d)=>{const [x,,z]=p(u,0,d);return [x,z];};
    // Oblique rear corners follow the party walls, keeping the NW corner
    // clear of the adjoining narrow rear range (w178837519).
    const ring=[a,b,planPoint(w-1.86,-depth),planPoint(-1.38,-depth)];
    const steps=[planPoint(3.12,.67),planPoint(6.43,.67),planPoint(6.43,0),planPoint(3.12,0)];
    const c=planPoint(w*.5-.4,-depth*.5);
    // Reject a later surveyed building in the gap, including one much
    // smaller than the reconstructed store. Include the canopy projection.
    const envelope=[planPoint(0,overhang),planPoint(w,overhang),b,ring[2],ring[3],a];
    const nearby=[];
    for(const o of bRecs) {
        if (!o.ring?.length || o.x1<560 || o.x0>576 || o.z1< -549 || o.z0> -537) continue;
        nearby.push(o.ring);
    }
    if (footprintCells(envelope,nearby).some(cell=>cell.covered.length)) return null;
    // Sample the canopy edge with overlapping clearance discs.
    for (let i=0;i<=26;i++) {
        if (onRibbon(...planPoint(w*i/26,overhang),.25)) return null;
    }
    return {ring,steps,c};
}

function shell(mb,f,ring) {
    const {p,w}=f, up=[0,1,0], down=[0,-1,0];
    // Inside faces shade the open display bays, outside faces close the
    // shop even from the lane and through the small gap at either side.
    const liner=[[.10,0],[w-.10,0],[w-1.94,-depth+.09],[-1.26,-depth+.09]]
        .map(([u,d])=>{const [x,,z]=p(u,0,d);return [x,z];});
    for(let i=1;i<=3;i++) {
        const [x,z]=ring[i], [X,Z]=ring[(i+1)%4], l=Math.hypot(X-x,Z-z);
        const ox=(z-Z)/l, oz=(X-x)/l, col=rgb('#969088');
        mb.wall(x,z,X,Z,base,ceiling,ox,oz,col);
        if (i!==2) mb.face3([x,ceiling,z],[X,ceiling,Z],[(x+X)/2,ridge,(z+Z)/2],col,[ox,0,oz]);
        const [a,b]=liner[i], [A,B]=liner[(i+1)%4], length=Math.hypot(A-a,B-b);
        mb.wall(a,b,A,B,floor,ceiling,(B-b)/length,(a-A)/length,rgb('#493f38'));
    }
    mb.flatFan(ring,floor,rgb('#5a4c41'));
    const plane=(u,t,h)=>p(u*w-(1.38+.48*u)*t,h,-depth*t);
    mb.face4(plane(0,0,ceiling),plane(1,0,ceiling),plane(1,1,ceiling),plane(0,1,ceiling),rgb('#373232'),down);
    for(const t of [0,1]) {
        mb.face4(plane(0,t,ceiling),plane(1,t,ceiling),plane(1,.5,ridge),plane(0,.5,ridge),rgb('#944838'),up);
        for(let i=1;i<14;i++) {
            const seamAt=(j,q,h)=>plane((i+j)/14,q,h+.012);
            mb.face4(seamAt(-.02,t,ceiling),seamAt(.02,t,ceiling),
                seamAt(.02,.5,ridge),seamAt(-.02,.5,ridge),rgb('#73382e'),up);
        }
    }
    // Narrow ceiling battens sit above the front counters and the aisle.
    for(const x of [1.62,4.93,7.44]) {
        f.box(x,3.41,1.55,.085,-1.12,.23,'#756f63');
        f.box(x,3.385,1.42,.026,-1.15,.17,'#fff1c3');
    }
}

// Printed fruit, leaves and cheese wedges on the glass. The spaces between
// these cutouts are open, giving the products and aisle real parallax.
function vinyl(f,x,y,d,w,h,cols,rows) {
    const {p,quad,line}=f;
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
        const u=x+(i+.5+.12*(j%2))*w/cols, v=y+(j+.47+.1*(i%2))*h/rows;
        const kind=(i+3*j+(i>1?2:0))%5, s=Math.min(w/cols,h/rows)*.29;
        const pt=(dx,dy)=>p(u+s*dx,v+s*dy,d);
        if(kind<2) {
            const c=kind?'#eca841':'#db473a';
            quad(pt(-.92,0),pt(-.56,-.78),pt(.56,-.78),pt(.92,0),c);
            quad(pt(-.92,0),pt(.92,0),pt(.60,.69),pt(-.6,.69),c);
            quad(pt(-.2,.69),pt(.14,1.21),pt(.86,1.2),pt(.46,.78),'#72ad47');
        } else if(kind===2) {
            quad(pt(-1,-.48),pt(.2,.82),pt(.97,.54),pt(.77,-.87),'#f6ce55');
            line(u-.42*s,v-.19*s,u+.59*s,v-.41*s,.014,d+.006,'#b76724');
        } else {
            const sign=kind===3?1:-1;
            quad(pt(-.85*sign,-.87),pt(.32*sign,-.60),pt(.85*sign,.87),
                pt(-.41*sign,.43),kind===3?'#4fb790':'#add455');
            line(u-.92*s*sign,v-s,u+.47*s*sign,v+.39*s,.013,d+.006,'#ffecbc');
        }
    }
}

function front(f) {
    const {box,w}=f;
    // Opening ratios from ARCEN 54849. The right-hand serving hatch
    // continues almost to the pavement, below the left display sill.
    box(w*.5,base,w,floor-base,0,.15,'#786f65');
    for (const [lo,hi,sill] of [[0,3.99,1.02],[6.05,w,.64]]) {
        const span=hi-lo, centre=(lo+hi)*.5;
        box(centre,floor,span,sill-floor,.043,.19,render);
        box(centre,sill-.032,span,.046,.085,.26,trim);
        box(centre,base,span,.11,.106,.11,'#8e887d');
    }
    for(const [x,y] of [[.084,1.03],[3.11,1.03],[3.99,floor],[6.05,floor],[6.62,.65],[w-.084,.65]])
        box(x,y,.135,2.79-y,.017,.174,frame);
    box(1.61,1.03,.092,1.77,.012,.14,frame);
    box(8.29,1.74,.10,1.05,.01,.14,frame);
    box(8.30,1.63,3.31,.11,.038,.20,lip);
    for(const x of [6.81,8.29,9.80]) box(x,.665,.097,.97,.04,.172,frame);
    for(const x of [6.96,9.65]) box(x,.665,.2,.94,-.037,.076,'#43403e');
    box(8.24,.97,.025,.28,.088,.056,trim);
    box(5.02,2.56,2.1,.23,.008,.154,frame);
    box(4.53,2.42,.96,.14,.012,.149,lip);
    box(5.53,2.42,1,.14,.012,.149,lip);
    box(5.03,floor,.075,1.92,.031,.126,frame);
    box(4.87,1.25,.028,.32,.092,.061,trim);
    // Distinct frosted graphics on the two displays and door sidelight.
    vinyl(f,.18,1.10,-.012,2.78,1.58,8,5);
    vinyl(f,3.20,1.11,-.018,.65,1.53,2,4);
    vinyl(f,4.12,.59,-.019,.82,.75,3,3);
    vinyl(f,6.76,1.80,-.025,3.02,.9,9,3);
    for(const x of [7.09,8.44]) vinyl(f,x,.71,-.02,1.09,.83,3,2);
    for(const x of [.09,w-.09]) {
        box(x,base,.082,2.66,.12,.082,red);
        box(x,2.63,.155,.17,.153,.15,seam);
    }
    // Two continuous terracotta treads with separate tile joints.
    for(const [x,y,l,d,size] of [[3.12,base,3.31,.67,.67],[3.30,.34,2.96,.352,.352]]) {
        box(x+l/2,y,l,.16,d,size,'#ac5b32');
        for(let n=0;n<11;n++) {
            const width=l/11;
            box(x+(n+.5)*width,y+.009,width-.009,.15,d+.008,.017,'#cf7538');
        }
    }
    box(5.5,.502,.82,.012,.28,.275,rubber);
    box(4.20,.50,.295,.58,.311,.284,'#195488');
    box(4.20,1.08,.329,.092,.327,.32,'#113967');
    box(4.20,.98,.207,.086,.318,.013,'#142335');
}

function displays(f) {
    const {box,panel,p,surface}=f;
    const stock=['#bc5235','#bc9240','#736c41','#ded0a0','#895336','#58898e','#d0733c'];
    // Stock sits on a shelf, facing the street. Omit the concealed bases
    // and backs. Keep the side returns and tops visible from oblique views.
    function pack(x,y,w,h,d,t,c) {
        panel(x,y,w,h,d,c);
        for (const side of [-1,1]) {
            const u=x+side*w/2;
            surface(p(u,y,d),p(u,y,d-t),p(u,y+h,d-t),p(u,y+h,d),c,side,0,0);
        }
        surface(p(x-w/2,y+h,d),p(x+w/2,y+h,d),p(x+w/2,y+h,d-t),p(x-w/2,y+h,d-t),c,0,1,0);
    }
    // A short display rack, a deeper run seen through the entrance and a
    // tall refrigeration cabinet. All heights are local to each shelf.
    function rack(x,d,l,y,tiers,count,pitch,fridge=false) {
        const c=fridge?'#7e8887':'#6a4c34';
        box(x,y,l,pitch*tiers+.09,d-.38,.07,fridge?'#20363c':dark);
        for(const dir of [-1,1])
            box(x+dir*(l/2-.034),y,.068,pitch*tiers+.09,d,.38,c);
        for(let j=0;j<tiers;j++) {
            const bottom=y+j*pitch;
            box(x,bottom,l-.136,.047,d,.38,c);
            panel(x,bottom+.017,l-.18,.02,d+.005,fridge?'#bed8e2':'#dfbd82');
            for(let i=0;i<count;i++) {
                const idx=i+3*j, step=(l-.21)/count, px=x+(i-(count-1)/2)*step;
                const h=pitch*(.52+.047*(idx%4)), w=step*(fridge ? .64 : .86);
                const dd=d-.038-.032*(idx%3), colour=stock[(idx+j+count)%stock.length];
                pack(px,bottom+.047,w,h,dd,.179,fridge?'#426369':colour);
                panel(px,bottom+.047+h*.32,w*.84,h*.37,dd+.007,fridge?colour:'#e7cf99');
                if(fridge) pack(px,bottom+.047+h,w*.53,.05,dd-.048,.073,colour);
            }
        }
        const hi=y+tiers*pitch;
        box(x,hi,l-.136,.09,d,.38,c);
        if(fridge) {
            box(x,hi-.06,l-.16,.076,d+.029,.054,'#b4dbdd');
            box(x,y,.073,hi-y,d+.058,.08,'#626b69');
        }
    }
    rack(1.76,-.84,2.86,.95,3,9,.445);
    rack(5.20,-5.16,3.73,.54,4,9,.40);
    rack(7.93,-.77,1.98,.61,4,6,.426,true);
    box(1.76,floor,2.86,.45,-.84,.42,'#593b2c');
    box(7.93,floor,1.98,.11,-.77,.43,'#374345');
    box(3.43,floor,1.07,.69,-1.77,.69,'#79533e');
    box(3.43,1.19,1.16,.072,-1.74,.74,'#c3a77d');
    box(3.61,1.262,.29,.245,-1.90,.122,'#303437');
    panel(3.61,1.29,.245,.176,-1.891,'#59716b');
    // Open produce bins, offset from the cooler and the door.
    for(const x of [6.25,6.87]) {
        box(x,floor,.56,.50,-1.69,.48,'#5d4528');
        for(const y of [.59,.77,.95]) box(x,y,.57,.105,-1.666,.035,'#96714c');
        for(let j=0;j<3;j++) for(let i=0;i<2;i++)
            box(x+(j-1)*.158,.995,.137,.093+.02*((j+i)%2),-1.73-i*.173,.14,x<6.5?'#b74426':'#a89731');
    }
}

function awning(mb,f,letter) {
    const {box,p,w}=f;
    const [x,,z]=p(0,0,1), [x0,,z0]=p(0,0,0), front=[x-x0,0,z-z0];
    // The atlas receives unlit colours. Match the fascia under the
    // projecting canopy so the type sits on a continuous dark red strip.
    const panel=(x,y,width,height,d,text,bg='#720006',fg='#fff5e5')=>{
        const [px,,pz]=p(x,y,d);
        letter?.(text,px,pz,Math.atan2(front[0],front[2]),width,height,y,bg,fg);
    };
    box(w*.5,2.79,w,.675,.145,.31,red);
    box(w*.5,3.465,w,ceiling-3.465,.064,.19,seam);
    panel(4.95,3.135,4.72,.644,.158,'ACTUAL MARKET');
    // Keep this address on one line as photographed. SignAtlas splits
    // small type at regular spaces.
    panel(1.31,3.07,2.36,.455,.158,'P-ța\u00a0Sf.\u00a0Ștefan\u00a0nr.17');
    panel(8.63,3.07,1.73,.401,.158,'NON STOP');
    // Three pitched fabric sections with folded end panels.
    const high=3.98, low=3.762, valance=3.476;
    const cloth=(x,t,lift=0)=>p(x,high+(low-high)*t+lift,overhang*t);
    for(let i=0;i<3;i++) {
        const l=i*w/3,r=(i+1)*w/3;
        mb.face4(cloth(l,0),cloth(r,0),cloth(r,1),cloth(l,1),
            rgb(i===1?'#e95045':fabric),[0,1,0]);
        if (i>0) mb.face4(cloth(l-.011,0,.007),cloth(l+.011,0,.007),cloth(l+.011,1,.007),cloth(l-.011,1,.007),
            rgb(seam),[0,1,0]);
    }
    mb.face4(p(0,valance,0),p(w,valance,0),p(w,valance,overhang),p(0,valance,overhang),
        rgb('#6e191d'),[0,-1,0]);
    mb.face4(p(0,ceiling,0),p(w,ceiling,0),cloth(w,0),cloth(0,0),rgb(seam),front.map(v=>-v));
    for(const x of [0,w]) {
        const normal=x===0?[-front[2],0,front[0]]:[front[2],0,-front[0]];
        mb.face4(cloth(x,0),cloth(x,1),p(x,valance,overhang),p(x,valance,0),rgb(seam),normal);
    }
    box(w*.5,valance,w,low-valance,overhang,.055,red);
    panel(4.91,3.619,1.91,.276,overhang+.012,'ACTUAL');
    for(const x of [.76,w-.76]) {
        const point=a=>p(x+.315*Math.cos(a),3.62+.129*Math.sin(a),overhang+.007);
        for(let i=0;i<14;i++) mb.face3(p(x,3.62,overhang+.007),point(i*Math.PI/7),
            point((i+1)*Math.PI/7),rgb('#f2e3cc'),front);
        panel(x,3.62,.45,.147,overhang+.020,'Chio','#f2e3cc','#a32323');
    }
    for(const x of [.76,3.4,6.74,w-.76]) {
        box(x,3.424,.127,.052,.754,.18,frame);
        box(x,3.409,.09,.017,.737,.12,warm);
    }
}

export function drawActualMarket(mb,plan,letter) {
    const start=mb.ic;
    const {ring}=plan;
    const f=streetFrame(mb,ring[0],ring[1],base,0,ceiling);
    shell(mb,f,ring);
    displays(f);
    front(f);
    awning(mb,f,letter);
    return (mb.ic-start)/3;
}

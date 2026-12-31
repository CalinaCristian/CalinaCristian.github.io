// Photographs in research/bucharest-inventory.md and research/enescu.md. The long frontages
// use the original OSM endpoints. Revert to the district renderer on a new
// footprint or height, even if the source id stays the same.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const elevations = {
    w1476640703: { x:224.35, z:-134.52, nx:-.092, nz:-.996, length:9.52, eaves:4.5 },
    w269823335: { x:320.36, z:-436.70, nx:-.578, nz:-.816, length:9.77, eaves:4.7 },
    w269823330: { x:295.74, z:-447.96, nx:-.170, nz:.985, length:20.63, eaves:4.9 },
    w263312819: { x:46.43, z:-309.17, nx:.181, nz:-.984, length:10.52, eaves:5.4 },
    w187078779: { x:197.05, z:-396.66, nx:-.234, nz:-.972, length:17.54, eaves:3.23 },
    w1080925393: { x:-507.97, z:598.87, nx:.979, nz:.204, length:14.14, eaves:5.75 },
};
const terracotta = [
    { x:277.69, z:-442.88, nx:.046, nz:-.999, length:6.03, eaves:4.55 },
    { x:281.52, z:-441.73, nx:.779, nz:-.627, length:2.60, eaves:4.55 },
    { x:282.77, z:-435.27, nx:.997, nz:-.080, length:10.93, eaves:4.55 },
];
const soareEntrance = { x:306.16, z:-454.77, nx:.99955, nz:.03016, length:17.13, eaves:4.9 };
// Both faces meet at this hip. Bisect the actual angle at OSM vertex 9
// so there is no extra triangle sticking out over the corner gutter.
const hipRun = 1.15186743;
const mansard = [[0,0,.001],[.06,.56,.001],[.74,1.95,.92],[1.2,1.98,1.74],[2.9,0,4.1]];
const reveals = rgb('#382923'), wood = rgb('#674233'), iron = rgb('#353535');
const glazing = ['#726861','#605954','#646569','#675e55'].map(rgb);
const sky = ['#8b8d8e','#777876','#837e78','#73797e'].map(rgb);
const plaster = rgb('#efe8d9'), zinc = rgb('#7d7e7d');

export function emitUniriiElevation(wall,detail,id,{ax,az,bx,bz,L,nx,nz,y0,h},colour,props) {
    const corner = id==='w187078744';
    const entrance = id==='w269823330' && Math.abs(L-soareEntrance.length)<.04;
    const profile = entrance ? soareEntrance : corner ? terracotta.find(r=>Math.abs(L-r.length)<.04) : elevations[id];
    if (!profile || Math.abs(y0)>.2 || Math.abs(h-profile.eaves)>.015 ||
        Math.abs(L-profile.length)>.04 || nx*profile.nx+nz*profile.nz<.999 ||
        Math.hypot((ax+bx)/2-profile.x,(az+bz)/2-profile.z)>.06) return false;

    // The horizontal coordinate runs to the viewer's right in each photo.
    const [x,z] = (bx-ax)*nz > (bz-az)*nx ? [ax,az] : [bx,bz];
    const p = (u,y,d) => [x+nz*u+nx*d,y,z-nx*u+nz*d];
    const normal = [nx,0,nz], yaw = Math.atan2(nz,-nx);
    function panel(u,y,w,rise,d,col,mb=detail) {
        const [a,,b] = p(u-w/2,0,d), [c,,e] = p(u+w/2,0,d);
        mb.wall(a,b,c,e,y,y+rise,nx,nz,col);
    }
    function box(u,y,w,rise,depth,col) {
        const [a,,b] = p(u,0,depth/2-.002);
        detail.box(a,y,b,depth,rise,w,yaw,col);
    }
    function halfOval(u,y,r,rise,d,col,mb=detail) {
        const sample = i => p(u+r*Math.cos(i*Math.PI/10),y+rise*Math.sin(i*Math.PI/10),d);
        for(let i=0;i<10;i++) mb.face3(p(u,y,d),sample(i),sample(i+1),col,normal);
    }
    function arch(u,y,r,rise,depth,thickness,col) {
        const sample = (i,t) => p(u+(r+t)*Math.cos(i*Math.PI/8),y+(rise+t)*Math.sin(i*Math.PI/8),depth);
        for (let i=0;i<8;i++)
            detail.face4(sample(i,0),sample(i+1,0),sample(i+1,thickness),sample(i,thickness),col,normal);
    }
    const shade = shadeRgb(colour,.72), lip = shadeRgb(colour,1.13);
    // Raised circular mouldings around the side oculus, wreaths and fanlights.
    function ring(u,y,r,width,depth,finish) {
        const at=(i,w)=>p(u+(r+w)*Math.cos(i*Math.PI/10),y+(r+w)*Math.sin(i*Math.PI/10),depth);
        for(let i=0;i<20;i++)
            detail.face4(at(i,0),at(i+1,0),at(i+1,width),at(i,width),finish,normal);
    }
    function opening(i,u,sill,top,w,trim,round=0) {
        // The opening stays visible when the trim cell drops out of view.
        panel(u,sill,w,top-sill,.014,reveals,wall);
        panel(u,sill+.04,w-.08,top-sill-.04,.026,wood);
        const rail = top-(round ? 0 : (top-sill)*.24);
        for(const side of [-1,1]) {
            box(u+side*(w/2+.061),sill,.122,top-sill,.074,trim);
            panel(u+side*(w*.25-.011),sill+.085,w*.5-.125,rail-sill-.122,.04,glazing[i%4]);
            if(!round) panel(u+side*(w*.25-.011),rail+.05,w*.5-.125,top-rail-.091,.04,sky[(i+1)%4]);
        }
        if(round) {
            halfOval(u,top,w/2,round,.014,reveals,wall);
            halfOval(u,top,w/2-.083,round-.072,.039,sky[(i+1)%4]);
            arch(u,top,w/2,round,.071,.12,trim);
        } else box(u,top,w+.244,.078,.092,trim);
        box(u,sill-.09,w+.34,.09,.142,trim);
    }
    const robescu = id==='w263312819', school = id==='w1080925393';
    const arches=id==='w269823330', soare=id==='w269823335', povernei=id==='w1476640703';
    const plinth = robescu ? .91 : school ? .42 : corner ? .81 : arches ? .85 : .6;
    wall.wall(ax,az,bx,bz,y0,plinth,nx,nz,robescu ? rgb('#a96651') : shade,0,L/3,0,.3,TILE.plain+16*7);
    wall.wall(ax,az,bx,bz,plinth,h,nx,nz,colour,0,L/3,0,(h-plinth)/3,TILE.plain+16*6);
    box(L/2,plinth,L,.043,.042,lip);
    const entryCentre=6.68;
    function cornice(left,right) {
        const mid=(left+right)/2, w=right-left;
        box(mid,h-.24,w,.068,.087,shade);
        box(mid,h-.172,w,.111,.121,lip);
        box(mid,h-.061,w,.061,.173,robescu ? rgb('#813e38') : zinc);
    }
    if(entrance) {
        cornice(0,entryCentre-1.38);
        cornice(entryCentre+1.38,L);
    } else cornice(0,L);

    if (povernei || soare) {
        // ARCEN 7897 and 19438. Three pediments on Povernei, a single
        // pediment over the central bay and paired pilasters at Popa Soare 6.
        const ashlar=shadeRgb(colour,.84), stone=shadeRgb(colour,1.15);
        if (soare) for (let i=0;i<7;i++) panel(L/2,.89+i*.46,L,.204,.009,rgb('#c99681'));
        for (const t of [.043,.332,.666,.957]) {
            const s=t*L;
            box(s,.66,.32,h-1.03,.092,stone);
            box(s,h-.61,.47,.14,.149,lip);
            box(s,h-.76,.39,.12,.127,ashlar);
            if (soare) for(const dx of [-.08,0,.08]) panel(s+dx,1.22,.018,h-2.06,.105,ashlar);
        }
        box(L/2,.99,L,.085,.145,stone);
        for(const [j,f] of [.18,.50,.82].entries()) {
            const s=L*f;
            opening(j,s,1.10,3.22,1.26,stone);
            panel(s,.693,1.52,.23,.029,ashlar);
            panel(s,.725,1.37,.156,.044,lip);
            box(s,3.36,1.83,.11,.179,stone);
            if (soare && j!==1) continue;
            const w=soare?1.47:1.03, y=soare?h-.24:3.54, rise=soare?.55:.38;
            const a=p(s-w,y,.12), b=p(s+w,y,.12), c=p(s,y+rise,.12);
            detail.face3(a,b,c,ashlar,normal);
            detail.face3(p(s-w+.23,y+.05,.134),p(s+w-.23,y+.05,.134),p(s,y+rise-.09,.134),colour,normal);
            for(const side of [-1,1]) {
                detail.face4(p(s+side*w,y,.18),p(s,y+rise,.18),p(s,y+rise+.078,.18),p(s+side*w,y+.078,.18),lip,normal);
                detail.face4(p(s+side*w,y+.078,.18),p(s,y+rise+.078,.18),
                    p(s,y+rise+.078,-.22),p(s+side*w,y+.078,-.22),shade,[0,1,0]);
            }
            halfOval(s,y+.073,.115,.12,.159,stone);
        }
        for(let i=0;i<15;i++) box(L*(i+.5)/15,h-.38,.108,.157,.13,lip);
    } else if (corner) {
        const lintel=rgb('#e4bf95'), boards=rgb('#94463d');
        panel(L/2,y0,L,plinth-y0,.01,rgb('#eacfc2'),wall);
        box(L/2,h-.63,L,.086,.084,lintel);
        if (L>9) {
            // Dark timber strip set back above the terracotta parapet.
            const [a,,b]=p(L*.48,h,-.94), width=L*.68;
            wall.box(a,h-.015,b,1.62,1.11,width,yaw,wood);
            wall.box(a,h+1.095,b,1.83,.085,width+.27,yaw,zinc);
            for (let j=0;j<8;j++) panel(L*.48+(j-3.5)*width/8,h+.14,width/8-.09,.827,-.11,sky[j%4],wall);
        }
        const centres=L>9?[.29,.59,.88]:L<3?[.5]:[.21,.74];
        for (const [i,t] of centres.entries()) {
            const s=t*L;
            opening(i,s,1.56,3.32,1.02,colour);
            box(s,3.51,1.58,.12,.146,lintel);
            for(const d of [-1,1]) box(s+d*.68,3.32,.104,.21,.118,lintel);
            if (L>9 && i===1) {
                box(s,1.56,1.07,1.81,.11,boards);
                for(let j=1;j<15;j++) panel(s,1.56+j*.12,1.05,.014,.125,wood);
                box(s,1.56,.059,1.81,.141,boards);
            }
            panel(s,.24,.82,.47,.034,iron,wall);
            for (let n=-2;n<=2;n++) panel(s+n*.144,.24,.026,.47,.059,lintel);
        }
    } else if (entrance) {
        // ARCEN 19442, frames 59685, 59686 and 59691. The entry looks
        // east into the garden. Only the south face has five dormers.
        const u=entryCentre, slate=rgb('#54565a'), lightStone=rgb('#f3f0e9');
        // A shallow, hipped return, behind the larger street mansard.
        const front=mansard.map(([,rise,d])=>p(hipRun*d,h+rise,-d));
        const rear=mansard.map(([inset,rise,d])=>p(14.3-inset,h+rise,-d));
        for(let i=0;i<4;i++){
            wall.face4(front[i],rear[i],rear[i+1],front[i+1],i ? slate : colour,i ? [0,1,0] : normal);
            if(i) wall.face3(rear[0],rear[i],rear[i+1],slate,[nz,0,-nx]);
        }
        for(const [i,s] of [2.09,11.27].entries()){
            opening(i,s,1.31,3.43,1.08,lip,.36);
            arch(s,3.43,.65,.47,.111,.084,lip);
            panel(s,.36,.54,.4,.02,iron,wall);
        }
        for(const [i,s] of [2.09,u,11.27].entries()){
            const [a,,b]=p(s,h,-.785);
            wall.box(a,h-.008,b,1.59,1.37,1.67,yaw,colour);
            const crown=h+1.35;
            const pt=(j,d)=>p(s+.835*Math.cos(j*Math.PI/10),crown+.48*Math.sin(j*Math.PI/10),d);
            for(let j=0;j<10;j++){
                wall.face3(p(s,crown,.011),pt(j,.011),pt(j+1,.011),colour,normal);
                wall.face4(pt(j,.011),pt(j+1,.011),pt(j+1,-1.58),pt(j,-1.58),slate,[0,1,0]);
            }
            opening(i,s,h+(i===1?.76:.21),h+1.23,1,lip,.39);
        }
        // The entrance is boarded in the source. The rounded hood and
        // oculus rise above the spring line of the neighbouring windows.
        panel(u,.89,2.96,3.98,.043,lightStone,wall);
        halfOval(u,4.68,1.48,.96,.052,lightStone,wall);
        panel(u,.87,1.6,2.21,.055,iron,wall);
        panel(u,.87,1.52,2.16,.068,rgb('#897663'));
        for(const side of [-1,1]){
            const slit=u+side*2.03;
            panel(slit,1.51,.32,1.96,.018,reveals,wall);
            for(let j=0;j<3;j++)panel(slit,1.56+j*.63,.244,.59,.029,glazing[1]);
            box(u+side*1.01,.84,.31,2.59,.112,lip);
            box(u+side*.908,.85,.063,2.37,.141,shade);
        }
        box(u,3.19,2.13,.08,.129,lip);
        arch(u,4.66,1.21,.76,.123,.21,lip);
        arch(u,4.66,1.42,.97,.148,.082,slate);
        for(let i=1;i<14;i++){
            const a=i*Math.PI/14;
            box(u+1.21*Math.cos(a),4.615+.77*Math.sin(a),.095,.102,.161,lightStone);
        }
        halfOval(u,4.044,.528,.528,.063,iron,wall);
        halfOval(u,4.044,.528,-.528,.063,iron,wall);
        ring(u,4.044,.481,.063,.081,shade);
        ring(u,4.044,.544,.125,.108,lip);
        ring(u,4.044,.669,.033,.117,shade);
        // ARCEN 59691 shows the top landing above several stone treads.
        // Their widths and rises are estimated. The walk surface and the
        // vehicle collider are made from exactly the same tread rectangles.
        for(let i=0;i<5;i++){
            const start=i===0 ? 0 : .65+(i-1)*.335, run=i===0 ? .65 : .335;
            const width=2.26+i*.145, top=.874-i*.157;
            const [sx,,sz]=p(u,0,start+run/2);
            wall.box(sx,0,sz,run,top,width,yaw,shade);
            const xy=(s,d)=>{const [x,,z]=p(s,0,d);return [x,z];};
            const a=u-width/2,b=u+width/2;
            props?.push({x:sx,z:sz,r:Math.hypot(run,width)/2,hw:run/2,hd:width/2,angle:yaw,
                poly:[xy(a,start),xy(a,start+run),xy(b,start+run),xy(b,start)],
                h:top,y1:top,prop:true,kind:'entrance-step',sourceId:id,estimated:true});
        }
        for(const s of [3.82,9.48]){
            ring(s,h+.29,.135,.058,.051,lip);
            ring(s,h+.29,.191,.026,.055,shade);
        }
    } else if (arches) {
        // The eastern run of No. 9. Each arched dormer has two cheeks,
        // a curved hood and a closed back so oblique views stay solid.
        const slate=rgb('#54565a');
        // Keep the roof behind all five openings continuous from the street.
        // The short back slope runs down into the original hipped roof.
        const step=(i,side)=>{
            const [u,rise,d]=mansard[i];
            return p(side>0?L-hipRun*d:u,h+rise,-d);
        };
        for(let i=0;i<mansard.length-1;i++) {
            wall.face4(step(i,-1),step(i,1),step(i+1,1),step(i+1,-1),
                i===0 ? colour : slate,i===0 ? normal : [0,1,0]);
        }
        const centre=p(2.9,h,-1.6);
        for(let i=0;i<4;i++) wall.face3(centre,step(i,-1),step(i+1,-1),slate,[-nz,0,nx]);
        wall.face3(centre,step(4,-1),step(0,-1),slate,[0,-1,0]);
        box(L/2,h+.46,L-.12,.09,.02,lip);
        for(const s of [.105,.296,.748,.942]){
            ring(s*L,h+.256,.152,.045,.048,lip);
            ring(s*L,h+.256,.192,.026,.05,shade);
        }
        for(let i=0;i<12;i++) panel(L/2,1.055+i*.278,L,.011,.004,shade);
        for(let i=0;i<52;i++) box((i+.5)*L/52,h-.31,.16,.09,.133,lip);
        for (const [j,t] of [.19,.39,.52,.65,.85].entries()) {
            const s=t*L, w=(j===0||j===4)?1.58:1.13;
            opening(j,s,1.31,3.43,w,lip,.36);
            // The large pair have four lights below the transom. All
            // five have a small circular light inside the dark fanlight.
            const stain=rgb('#392825');
            if(j===0||j===4)for(const side of [-1,1])
                panel(s+side*.47,1.37,.052,1.785,.063,stain);
            panel(s,3.07,w-.18,.32,.053,glazing[(j+1)%4]);
            arch(s,3.058,w/2-.085,.096,.064,.05,stain);
            ring(s,3.407,.196,.038,.062,stain);
            for(const side of [-1,1])panel(s+side*.31,3.17,.042,.47,.066,stain);
            arch(s,3.43,w/2+.10,.49,.109,.09,lip);
            box(s,3.84,.145,.21,.132,lip);
            panel(s,.36,.58,.41,.022,iron,wall);
            box(s,.75,.76,.105,.154,shade);
            for(const side of [-1,1]) {
                const u=s+side*(w*.5+.33);
                box(u,h-.86,.14,.63,.106,lip);
                box(u,h-.89,.21,.09,.14,shade);
                const rail=s+side*1.09;
                panel(rail,h+.118,.52,.345,.011,shade);
                box(rail,h+.108,.554,.063,.06,lip);
                for(let q=-2;q<=2;q++){
                    panel(rail+q*.097,h+.17,.049,.279,.046,lip);
                    halfOval(rail+q*.097,h+.24,.038,.119,.054,lip);
                }
            }
            const top=h+1.24;
            const pt=(i,d)=>p(s+.79*Math.cos(i*Math.PI/10),top+.63*Math.sin(i*Math.PI/10),d);
            for(let i=0;i<10;i++) {
                wall.face3(p(s,top,.002),pt(i,.002),pt(i+1,.002),colour,normal);
                wall.face3(p(s,top,-1.79),pt(i,-1.79),pt(i+1,-1.79),slate,[-nx,0,-nz]);
                wall.face4(pt(i,.002),pt(i+1,.002),pt(i+1,-1.79),pt(i,-1.79),slate,[0,1,0]);
            }
            const [a,,b]=p(s,h,-.894);
            wall.box(a,h-.012,b,1.792,1.252,1.58,yaw,colour);
            opening(j,s,h+.19,top,1.02,lip,.44);
            box(s,top+.48,.132,.164,.134,lip);
        }
    } else if (robescu) {
        const burnt = rgb('#914939'), stone = rgb('#d8c6aa');
        // Three small recessed motifs beneath each bay. The fourth opening
        // is walled up, with its original surround and sill still in place.
        for (let i=0;i<5;i++) {
            const u=L*(.148+i*.176), w=1.19;
            if (i===3) {
                panel(u,1.53,w,2.17,.014,shade,wall);
                panel(u,1.54,w-.08,2.1,.024,colour);
                box(u,1.44,w+.34,.09,.142,plaster);
            } else opening(i,u,1.53,3.7,w,plaster);
            for (const side of [-1,1]) {
                panel(u+side*.731,2.06,.115,1.94,.083,plaster);
                arch(u+side*.488,4,.19,.118,.089,.11,plaster);
            }
            arch(u,4,.298,.22,.089,.11,plaster);
            // The white head follows the shaped window frame. Join the
            // arcade to the adjacent group with a low horizontal course.
            arch(u,3.75,.613,.079,.096,.072,plaster);
            if (i) panel(u-.088*L,4.61,.176*L-1.31,.066,.052,plaster);
            box(u,1.384,w+.24,.056,.118,stone);
            for (const s of [-1,0,1]) {
                const centre=u+s*.394;
                panel(centre,1.11,.285,.154,.021,burnt);
                halfOval(centre,1.264,.142,.099,.021,burnt);
                halfOval(centre,1.11,.142,-.099,.021,burnt);
            }
            for (const s of [-1,0,1]) {
                const centre=u+s*.435;
                arch(centre,4.61,.161,.157,.062,.111,plaster);
                if(s) panel(centre+s*.218,4.515,.108,.099,.064,plaster);
            }
        }
        for(const u of [.18,L-.18]) box(u,.05,.072,h-.29,.082,burnt);
    } else if (school) {
        // Calea Șerban Vodă. The original institution label is positioned
        // in the solid upper strip. The roof and courtyard stay independent.
        for (const s of [-1,1])
            box(L/2+s*L*.456,plinth+.043,L*.084,h-plinth-.286,.083,plaster);
        for (const [i,t] of [.259,.5,.741].entries()) {
            const u=L*t;
            opening(i,u,.73,2.18,1.42,plaster);
            opening(i,u,2.77,3.79,1.32,shade,.4);
        }
        box(L/2,2.35,L*.835,.09,.19,rgb('#574f4c'));
        box(L/2,2.44,L*.829,.065,.151,zinc);
    } else {
        // Zborului 10. Paired windows flank a single centre window.
        for (const [i,t] of [.126,.259,.50,.741,.874].entries()) {
            const u=L*t;
            opening(i,u,.87,2.403,.991,lip);
            box(u,2.481,1.31,.086,.126,shade);
            box(u,2.567,1.48,.062,.169,lip);
            for(let n=-3;n<=3;n++) panel(u+n*.177,2.491,.082,.062,.131,lip);
            for (const s of [-1,1]) box(u+s*.645,.87,.064,1.594,.105,shade);
            if (i===2) arch(u,2.618,.61,.079,.15,.046,lip);
        }
        for(const t of [.365,.635]) box(t*L,.11,.083,h-.35,.154,zinc);
        box(L/2,.68,L,.071,.099,lip);
        for (let j=0;j<63;j++) box((j+.5)*L/63,h-.314,.117,.074,.099,shade);
    }
    return true;
}

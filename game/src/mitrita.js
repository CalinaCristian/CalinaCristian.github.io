// Strada Mitriță St. Constantinescu and two nearby houses.
// Numbered photographs and assumptions in research/mitrita.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { roofMesh } from './building-roofs.js';
import { distPointSeg } from './util.js';
import { triangulate } from './triangulate.js';

export const mitritaFronts = {
    w230093250: {h:4,rise:.65,ring:[[857.31,-336.31],[835.98,-338.45],[836.2,-340.62],[836.53,-343.79],[857.64,-341.65]]},
    w230093249: {h:4,rise:.65,ring:[[835.98,-338.45],[857.31,-336.31],[857,-331.44],[845.7,-332.65],[835.49,-333.75]]},
    w230092242: {h:10.5,rise:2.65,ring:[[846.41,-326.74],[852.8,-326.25],[853.03,-329.25],[857.7,-328.88],
        [856.53,-313.85],[842.31,-314.96],[842.95,-323.04],[846.11,-322.79]]},
    w227681189: {h:11.5,rise:2.2,ring:[[834.21,-311.17],[854.46,-309.04],[853.61,-298.4],[832.95,-300.49]]},
    w227681187: {h:5,rise:.51,ring:[[833.1,-296.98],[847.06,-295.7],[846.71,-291.75],[856.63,-290.84],[855.95,-283.52],[832.06,-285.71]]},
    w322077724: {h:10.3,rise:2.15,shape:'mansard',ring:[[842.71,-279.51],[854,-277.6],[853.79,-268.23],[843.98,-269.3],[842.54,-271.55]]},
    w1393368223: {h:8,rise:.52,ring:[[783.72,-276.16],[792.25,-283.55],[797.35,-277.69],[788.81,-270.31]]},
    w245117700: {h:12,rise:2.12,ring:[[827.81,-496.07],[842.67,-496.94],[843,-491.26],[830.7,-490.54],
        [831.1,-483.54],[826,-483.25],[825.37,-493.96],[827.92,-494.12]]},
};

const plaster=rgb('#e0dbd1'), white=rgb('#f1efeb'), soot=rgb('#393335'), oak=rgb('#51362d'),
    lead=rgb('#635d58'), zinc=rgb('#77797b'), red=rgb('#833c2c'), shadow=rgb('#211f20'),
    panes=['#365266','#2c4252','#61727c','#25333e','#464e52'].map(c=>rgb(c));

// Coordinates are local to a street face. Keep the panes and stone
// reveals on the main mesh when small projecting details drop out.
function window(f,x,y,w,h,frame=oak,columns=2,d=0) {
    f.panel(x,y,w+.16,h+.14,shadow,d+.017);
    f.panel(x,y+.058,w,h-.024,frame,d+.031);
    const step=(w-.08)/columns;
    for(let j=0;j<columns;j++){
        const u=x+(j-(columns-1)/2)*step;
        const tone=panes[(Math.round(x*9+y)+j)%panes.length];
        f.panel(u,y+.136,step-.06,h*.72-.149,tone,d+.051);
        f.panel(u,y+h*.72+.063,step-.06,h*.28-.099,panes[2],d+.051);
    }
    f.box(x,y-.052,w+.29,.091,d+.195,plaster);
}

function oval(f,x,y,rx,ry,d,col,full=false) {
    const step=Math.PI/10, point=a=>[x+rx*Math.cos(a),y+ry*Math.sin(a),d];
    for(let k=0;k<(full?20:10);k++)f.triangle([[x,y,d],point(k*step),point((k+1)*step)],col);
}

function cornice(f,top,colour) {
    f.box(f.L/2,top-.31,f.L,.11,.075,colour);
    f.box(f.L/2,top-.18,f.L+.04,.12,.133,colour);
    f.box(f.L/2,top-.067,f.L+.08,.067,.202,lead);
}

function dormer(f,x,y,w,arched) {
    const d=-.64;
    // Side cheeks extend back into the pitched surface. The glass faces out.
    f.box(x,y,w,.91,2.6,lead,d-2.6);
    f.panel(x,y+.08,w-.21,.76,plaster,d+.012);
    f.panel(x,y+.164,w-.38,.556,panes[1],d+.026);
    f.panel(x,y+.134,.054,.64,white,d+.04);
    if(arched){
        oval(f,x,y+.89,w*.5,.37,d+.035,plaster);
        oval(f,x,y+.87,w*.28,.24,d+.047,shadow);
    }else f.box(x,y+.912,w+.21,.09,2.49,soot,d-2.38);
}

function scoredHouse(f) {
    const {L,box,panel}=f;
    const ash=rgb('#beb8ac');
    panel(L/2,0,L,.83,lead,.011);
    box(L/2,.81,L,.076,.09,ash);
    for(let j=0;j<10;j++)panel(L/2,.92+j*.34,L,.018,rgb('#512f30'),.012);
    box(L/2,4.365,L+.06,.12,.142,soot);
    for(let j=0;j<4;j++) {
        const x=L*[.138,.362,.638,.862][j];
        panel(x,1.23,1.87,2.14,plaster,.026);
        window(f,x,1.32,1.44,1.99,white,2,.042);
        // Signs of piecemeal repairs, including the closed top lights.
        panel(x,2.87,1.34,.386,j%2?zinc:rgb('#969a92'),.118);
        for(const s of [-1,1]) {
            box(x+s*.824,1.21,.115,2.21,.135,white);
            box(x+s*.825,1.15,.163,.137,.164,ash);
            box(x+s*.72,3.66,.17,.169,.153,ash);
        }
        box(x,3.429,1.91,.092,.161,white);
        box(x,3.833,1.91,.081,.203,plaster);
        box(x,3.918,2.13,.068,.233,ash);
        // Garlands in the shallow relief under the lintel.
        for(let i=-3;i<=3;i++) {
            const y=3.579+.013*i*i;
            box(x+i*.178,y,.15,.069,.123,i%2?ash:plaster);
        }
        box(x,3.679,.153,.149,.16,plaster);
    }
}

function redEntry(f) {
    const x=6.91;
    f.panel(x,.14,2.31,3.29,plaster,.034);
    f.panel(x,.12,1.55,2.6,oak,.071);
    f.panel(x,2.86,2.01,.47,panes[2],.07);
    f.box(x,.14,.055,2.57,.104,soot);
    for(let i=-5;i<=5;i++)f.box(x+i*.181,2.86,.026,.465,.099,white);
    for(const s of [-1,1]){
        f.box(x+s*1.31,0,.177,4.382,.191,red);
        for(let j=0;j<2;j++){
            window(f,x+s*(2.66+j*2.04),1.24,1.21,2.15,oak);
            f.box(x+s*(2.66+j*2.04),3.58,1.63,.088,.174,plaster);
        }
    }
    oval(f,x,4.26,1.64,1.23,.093,soot);
    oval(f,x,4.26,1.49,1.105,.103,red);
    for(let j=-1;j<=1;j++){
        const u=x+j*.61, h=j?.39:.635;
        f.panel(u,4.094,.423,h,plaster,.123);
        oval(f,u,4.094+h,.212,.213,.123,plaster);
        f.panel(u,4.165,.266,h-.07,shadow,.142);
        oval(f,u,4.094+h,.133,.15,.142,shadow);
    }
}

// The ridge runs along the exact common edge between 5 and 7. Return
// only this property's pitches and no wall across the shared boundary.
function halfRoof(r,north) {
    const xyz=(i,y=3.35)=>[r[i][0],y,r[i][1]];
    const a=xyz(north?1:0), b=xyz(north?0:1);
    const hip=t=>[a[0]*(1-t)+b[0]*t,4,a[2]*(1-t)+b[2]*t];
    const u=hip(.14),v=hip(.86);
    const faces=north ? [[a,xyz(2),u],[xyz(2),xyz(3),u],[xyz(3),xyz(4),v],[xyz(3),v,u],[xyz(4),b,v]] :
        [[a,u,xyz(4)],[xyz(4),u,xyz(3)],[xyz(3),u,v],[xyz(3),v,xyz(2)],[xyz(2),v,b]];
    // Interpolate the actual pitch under the query. For a near miss, project
    // onto the footprint, including the raised party edge between the halves.
    function heightAt(x,z,radius=0) {
        for (const [p,q,s] of faces) {
            const dx=q[0]-p[0], dz=q[2]-p[2], ex=s[0]-p[0], ez=s[2]-p[2];
            const det=dx*ez-dz*ex;
            if (Math.abs(det)<1e-8) continue;
            const t=((x-p[0])*ez-(z-p[2])*ex)/det, k=((z-p[2])*dx-(x-p[0])*dz)/det;
            if (t>=-1e-8 && k>=-1e-8 && t+k<=1+1e-8) return p[1]+t*(q[1]-p[1])+k*(s[1]-p[1]);
        }
        if (radius<=0) return null;
        let closest=null;
        for (const [i,p] of r.entries()) {
            const at=distPointSeg(x,z,...p,...r[(i+1)%r.length]);
            if (at.d<=radius && (!closest || at.d<closest.d)) closest=at;
        }
        return closest && heightAt(closest.cx,closest.cz);
    }
    return {faces,walls:[],heightAt};
}

function violetPair(f,north) {
    const {L,box,panel}=f;
    const pier=north ? L-.149 : .149;
    panel(L/2,0,L,.563,rgb('#5f5257'),.014);
    box(pier,.56,.292,2.491,.091,white);
    box(north?.214:L-.214,.56,.271,2.454,.096,plaster);
    box(L/2,2.88,L,.079,.123,plaster);
    box(L/2,3.13,L,.087,.167,plaster);
    box(L/2,3.263,L,.099,.17,red);
    for(const a of [.263,.732]) {
        const x=a*L;
        window(f,x,.944,1.183,1.64,oak);
        for(const s of [-1,1]){
            box(x+s*.706,.614,.148,2.177,.106,white);
            box(x+s*.706,2.46,.221,.243,.174,plaster);
            box(x+s*.706,2.641,.294,.052,.198,white);
        }
        box(x,.645,1.29,.198,.06,plaster);
        box(x,2.692,1.71,.11,.093,plaster);
        for(let j=-2;j<=2;j++)box(x+j*.205,.986,.021,1.552,.147,soot,.001);
    }
    if(!north)box(L*.47,.15,.069,3.23,.174,red);
}

function villa(f,eaves) {
    const {L,box,panel}=f;
    panel(L/2,0,L,1.85,rgb('#b4aea1'),.013);
    for(const y of [.45,1.23,1.79])box(L/2,y,L,.097,.139,plaster);
    for(const x of [L*.231,L*.605]){
        panel(x,.635,1.61,.477,shadow,.045);
        for(let j=-4;j<=4;j++)box(x+j*.163,.612,.023,.497,.074,lead);
        window(f,x,2.145,1.49,2.47,white);
        window(f,x,5.957,1.49,2.51,oak);
        box(x,5.918,1.89,.114,.223,lead);
        for(let j=-5;j<=5;j++)box(x+.142*j,5.393,.051,.456,.102,plaster);
        for(let j=-3;j<=3;j++)box(x+.216*j,8.56,.142,.174,.184,lead);
        dormer(f,x,eaves+.19,1.07,false);
    }
    // Narrow dark green entrance under a column of smaller openings.
    const x=L-.784;
    panel(x,.48,1.32,2.77,shadow,.039);
    panel(x,.561,1.18,2.03,rgb('#233f35'),.06);
    for(const s of [-1,1])panel(x+s*.276,.74,.363,1.66,shadow,.082);
    panel(x,2.742,1.072,.391,panes[1],.091);
    window(f,x,4.14,1.03,1.952,oak);
    box(x,6.19,1.46,.263,.321,plaster);
    for(let j=-2;j<=2;j++)box(x+.245*j,6.04,.073,.144,.291,lead);
    box(x,6.47,1.31,2.447,.181,rgb('#948e84'));
    box(x,8.916,1.474,.192,.326,lead);
    box(L*.414,.072,.068,eaves-.077,.128,lead);
}

function gardenHouse(f) {
    const {L,box,panel}=f;
    panel(L/2,0,L,.63,lead,.014);
    window(f,L*.246,.658,1.82,2.41,white,3);
    window(f,L*.659,.691,2.33,1.834,white,4);
    oval(f,L*.659,2.55,1.21,.864,.037,white);
    oval(f,L*.659,2.55,1.119,.776,.064,panes[1]);
    for(let j=-1;j<=1;j++)box(L*.659+j*.54,2.54,.06,j?.676:.786,.078,white);
    window(f,L*.234,4.65,1.6,1.88,oak);
    window(f,L*.634,4.754,1.69,1.979,white,3);
    box(L*.492,3.623,L*.958,.234,.763,lead);
    box(L*.492,3.847,L*.925,.749,.138,plaster,.562);
    box(L*.492,4.562,L*.947,.121,.756,lead);
    for(let j=0;j<9;j++) {
        const x=L*(.085+.101*j);
        panel(x,3.952,.462,.276,lead,.712);
        oval(f,x,4.196,.231,.225,.713,lead);
    }
    dormer(f,L*.657,8.102,1.06,false);
    const x=L*.252;
    f.triangle([[x-1.716,7.757,.041],[x+1.716,7.757,.041],[x,9.78,.041]],soot);
    panel(x,7.84,1.168,.765,shadow,.058);
    box(x,7.81,.065,1.137,.086,plaster);
    box(x,8.365,1.216,.061,.082,plaster);
}

function gardenMansard(f,eaves) {
    const {L,box,panel}=f;
    box(L/2,3.76,L,.117,.19,plaster);
    window(f,.985,1.112,1.29,2.15,oak);
    panel(L*.629,.265,L*.552,2.928,oak,.04);
    for(let i=0;i<5;i++)panel(L*(.423+i*.104),.44,L*.083,2.54,panes[1],.069);
    window(f,L*.648,4.749,L*.507,1.95,oak,5);
    window(f,L*.185,4.709,1.36,1.96,plaster);
    box(L*.657,4.045,L*.576,.174,.33,lead);
    for(let j=0;j<11;j++)box(L*(.401+j*.051),4.208,.107,.436,.216,plaster);
    dormer(f,L*.563,eaves+.175,1.33,true);
    dormer(f,L*.834,eaves+.175,1.13,true);
}

// The curved return on Fetițelor 20 is made of shallow masonry segments.
// Keep the foot of the building at the original survey coordinates.
function fetitelor(f) {
    const {L,panel,box}=f;
    const stripe=rgb('#bda68e'), casing=rgb('#925341');
    panel(L/2,0,L,.52,lead,.02);
    for(const x of [1.082,L-1.231])window(f,x,.58,1.506,2.061,plaster);
    box(L/2+.31,3.015,L-.62,.144,.498,lead);
    box(2.895,3.146,4.55,.118,.524,plaster);
    box(4.125,3.255,7.01,2.746,.371,stripe);
    for(let j=0;j<9;j++){
        box(3.329,.54+j*.244,3.062,.136,.077,plaster);
        box(3.372,4.103+j*.192,2.336,.086,.448,plaster);
    }
    window(f,1.462,4.051,1.347,1.619,casing,2,.374);
    window(f,L-1.364,4.105,1.739,1.279,casing,2,.374);
    box(L-1.235,5.945,2.47,1.724,.406,stripe);
    window(f,L-1.235,6.291,1.289,.645,casing,2,.414);
    box(2.88,5.942,4.52,1.278,.383,stripe);
    box(2.88,7.205,4.52,.115,.449,soot);
    for(let i=0;i<6;i++){
        const x=.948+i*.754;
        oval(f,x,6.787,.19,.19,.394,plaster,true);
        oval(f,x,6.787,.132,.132,.414,shadow,true);
    }
    // Join adjacent arcs at shared vertices, including the soffit below.
    const arc=(j,y,d)=>[.62*(1-Math.cos(j*Math.PI/16)),y,d*Math.sin(j*Math.PI/16)];
    for(let j=0;j<8;j++){
        for(const [lo,hi,finish] of [[3.015,3.15,lead],[3.15,3.26,plaster],[3.26,4.05,stripe],
                [4.05,4.14,casing],[4.14,5.68,j===4?casing:panes[3]],[5.68,5.8,casing],
                [5.8,7.205,stripe],[7.205,7.32,soot]]){
            const d=lo<3.26?.498:.371;
            f.surface([arc(j,lo,d),arc(j+1,lo,d),arc(j+1,hi,d),arc(j,hi,d)],finish);
        }
        for(const [y,d0,d1,dir] of [[3.015,0,.498,-1],[3.26,.371,.498,1],[7.32,0,.371,1]]){
            f.surface([arc(j,y,d0),arc(j+1,y,d0),arc(j+1,y,d1),arc(j,y,d1)],stripe,[0,dir,0]);
        }
    }
}

function courtyard(f) {
    for(const x of [f.L*.188,f.L*.5,f.L*.812]){
        for(const y of [.83,3.961,7.06]){
            window(f,x,y,1.718,1.659,oak,2);
            oval(f,x,y+1.7,.956,.606,.047,plaster);
            oval(f,x,y+1.7,.831,.519,.071,panes[1]);
            f.box(x,y+1.694,.063,.534,.094,oak);
        }
    }
    dormer(f,f.L*.812,10.063,1.34,false);
}

export function emitMitrita(b,side,colour,buildings,fitted) {
    const r=b.ring, p=b.roofProfile, h=p.eavesM, id=b.sourceId;
    const five=id==='w230093250', seven=id==='w230093249';
    if(five || seven){
        const peer=buildings?.find(v=>v.sourceId===(five?'w230093249':'w230093250'));
        if(!peer || peer.skip || !fitted(peer) || peer.sourceSurface || b.sourceSurface)return null;
    }
    const brick=shadeRgb(colour,.77), fascia=shadeRgb(colour,1.21);
    // Each projected polygon here has positive signed area. Walk in
    // reverse along its boundary so the opening normals face out.
    for(let i=0;i<r.length;i++) {
        if(((five || seven) && i===0) || (five && i===1))continue;
        const a=r[(i+1)%r.length], z=five && i===2 ? r[1] : r[i];
        const f=side(a,z,h,0,TILE.plain+16*6);
        if((five && i===2) || (seven && i===4)){violetPair(f,five);continue;}
        if(id==='w227681187' && i===5){scoredHouse(f);continue;}
        if(id==='w1393368223' && i===1){fetitelor(f);continue;}
        f.panel(f.L/2,0,f.L,.497,brick,.007);
        cornice(f,h,id==='w227681189'?lead:fascia);
        if(id==='w227681187' && i===4){redEntry(f);continue;}
        if(id==='w227681189' && i===3){villa(f,h);continue;}
        if(id==='w230092242' && i===5){gardenHouse(f);continue;}
        if(id==='w322077724' && i===4){gardenMansard(f,h);continue;}
        if(id==='w245117700' && i===2){courtyard(f);continue;}
        // Leave party walls blind. The exact courtyard fenestration away
        // from the camera is uncertain. Restrict it to exposed returns.
        const openings=id==='w230093250' ? i===3 : id==='w230093249' ? i===2 || i===3 :
            id==='w227681187' ? i===3 : id==='w227681189' ? i===0 || i===2 :
            id==='w245117700' ? i===3 || i===4 : id==='w230092242' ? i===4 || i===0 :
            id==='w322077724' ? i===0 || i===2 : i===2;
        if(!openings || f.L<3)continue;
        const floors=b.levels, n=Math.max(1,Math.round(f.L/3.72));
        for(let j=0;j<n;j++)for(let level=0;level<floors;level++){
            const x=f.L*(j+.5)/n,y=.84+level*h/floors;
            if(id==='w227681189' && !i && Math.abs(x-f.L/2)<2.42)continue;
            window(f,x,y,1.117,Math.min(1.86,h/floors-1.24),level?oak:plaster);
        }
        if(id==='w227681189' && !i) {
            f.box(f.L/2,.015,3.44,8.71,.21,fascia);
            window(f,f.L/2,.981,1.82,2.57,oak,2,.21);
            window(f,f.L/2,5.28,1.78,1.939,oak,2,.21);
            oval(f,f.L/2,7.241,.953,.792,.242,shadow);
            f.box(f.L/2,7.26,.051,.762,.263,plaster);
        }
    }
    if(five || seven){
        const roof=halfRoof(r,five);
        // A modest plate below the sill keeps the red pipe and grilles clear.
        if(seven){
            const [[x,z],,,,end]=r, dx=end[0]-x, dz=end[1]-z;
            roof.plaque={x:x+dx*.267,z:z+dz*.267,angle:Math.atan2(-dz,dx),y:.758};
        }
        return roof;
    }
    return roofMesh(r,[],p,triangulate);
}

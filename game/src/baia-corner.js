// Strada Baia de Fier 6 and 8. Street elevations above the existing 3D retail.
// Photographs, roof assumptions and attribution in research/baia-corner.md.
import { rgb, shadeRgb } from './geobuild.js';
import { streetFrame, fullYardWall } from './mosilor-yard.js';

const sites={
    w658582898:{n:6,height:10,eaves:7.68,parapet:9.68,points:[[494.3,102.9],[502.3,92.3]]},
    w658582902:{n:10,height:13,eaves:10.62,parapet:12.42,
        points:[[502.3,92.3],[507.5,85.8],[508.6,84.9],[510,84.3],[511.3,84.3],[514.6,84.8],[526.4,96.1]]}
};

// Guard against changed survey boundaries, roof plans and cut shop fronts.
export function baiaFront(id,ring,height,top,bands,datum=0,drive=false) {
    const s=sites[id];
    if(!s || ring?.length!==s.n || !(Math.abs(height-s.height)<.01) ||
        !(Math.abs(top-datum-s.eaves)<.01))return;
    for(let i=0;i<s.points.length;i++){
        const [x,z]=s.points[i], [a,b]=ring[i];
        if(!(Math.hypot(x-a-(drive?756:0),z-b-(drive?177.8:0))<.18))return;
        if(bands && i<s.points.length-1){
            const slice=bands[i];
            if(!slice?.length || !(slice[0][2]<=datum+.05) || !fullYardWall(slice,slice[0][2],top))return;
        }
    }
    return s;
}

const red='#7c3734', chalk='#dedcd2', zinc='#696761', black='#322e2a';
const panes=['#586671','#526069','#637079','#615f5b','#474e53'];

// A closed, mitred parapet over the eaves. Intersect the neighbouring
// offsets at each OSM vertex so the curved corner has no vertical slits.
function shell(mb,site,ring,datum,bottom,tone) {
    const count=site.points.length-1,normal=[];
    for(let i=0;i<count;i++) {
        const [x,z]=ring[i],dx=ring[i+1][0]-x,dz=ring[i+1][1]-z,L=Math.hypot(dx,dz);
        normal.push([dz/L,-dx/L]);
    }
    function p(i,d,y) {
        const [u,v]=normal[Math.max(0,i-1)],[a,b]=normal[Math.min(count-1,i)];
        const k=d/(1+u*a+v*b);
        return [ring[i][0]+k*(u+a),datum+y,ring[i][1]+k*(v+b)];
    }
    function course(y,t,front,back,c) {
        for(let i=0;i<count;i++){
            const [a,b]=normal[i],j=i+1;
            const l=p(i,front,y),r=p(j,front,y),L=p(i,front,t),R=p(j,front,t);
            const u=p(i,back,y),v=p(j,back,y),U=p(i,back,t),V=p(j,back,t);
            mb.face4(l,r,R,L,c,[a,0,b]);
            mb.face4(u,v,V,U,shadeRgb(c,.66),[-a,0,-b]);
            mb.face4(l,r,v,u,zincRGB,[0,-1,0]);
            mb.face4(L,R,V,U,c,[0,1,0]);
            if(i===0)mb.face4(l,L,U,u,c,[b,0,-a]);
            if(j===count)mb.face4(r,R,V,v,c,[-b,0,a]);
        }
    }
    const zincRGB=rgb(zinc),h=site.parapet;
    course(bottom-.04,h-.074,.105,-.215,tone);
    course(h-.074,h,.172,-.24,zincRGB);
}

// The replacement vinyl frames differ from the narrow oxblood timber
// casements. The panes have a vertical light gradient and deep shared sill.
function windowRow(f,x,y,w,h,n,c,d,seed) {
    f.box(x,y-.039,w+.13,h+.122,d,.066,black);
    f.panel(x,y,w,h,d+.012,c);
    for(let i=0;i<n;i++){
        const u=x+(i-(n-1)/2)*w/n;
        f.panel(u,y+.062,w/n-.068,h-.119,d+.023,panes[(seed+i)%panes.length]);
        if(i)f.box(u-w/n/2,y+.012,.048,h-.024,d+.047,.042,c);
    }
    f.box(x,y-.072,w+.245,.082,d+.144,.238,zinc);
    f.panel(x,y-.124,w+.14,.042,d-.013,'#564d44');
}

function cooler(f,x,y,d) {
    f.box(x,y,.69,.431,d+.347,.397,'#bcbab1');
    f.panel(x-.092,y+.035,.387,.354,d+.359,'#545855');
    for(let j=0;j<7;j++)f.panel(x-.092,y+.062+j*.045,.401,.019,d+.375,'#9c9c96');
    f.panel(x+.21,y+.241,.133,.061,d+.364,'#486083');
    for(const k of [-.243,.243])f.box(x+k,y-.062,.049,.058,d+.321,.34,zinc);
}

// Interrupted islands of pale substrate and brick in the archive views.
// Offset from the render and kept away from the glazing surfaces.
function wear(f,x,y,w,h,c,d,bricks=false) {
    const profile=[[0,.22,.44],[.11,.1,.81],[.24,.18,.74],[.45,0,1],[.58,.15,.8],[.77,.13,.67],[.86,.27,.71],[1,.36,.51]];
    const q=([u,v,t],high)=>f.p(x+u*w,y+(high?t:v)*h,d);
    for(let j=1;j<profile.length;j++){
        const a=profile[j-1],b=profile[j];
        f.quad(q(a,false),q(b,false),q(b,true),q(a,true),c);
    }
    if(bricks)for(let j=0;j<3;j++)for(let k=0;k<4-j;k++)
        f.panel(x+w*(.214+.068*j+.135*k),y+h*(.3+.108*j),.12*w,.085*h,d+.011,(j+k)%2?'#985a48':'#ac7258');
}

function redFront(f,tone) {
    const {w}=f;
    for(const x of [w*.268,w*.742]){
        f.panel(x,5.806,w*.409,.444,.122,shadeRgb(tone,.78));
        f.panel(x,7.87,w*.426,.092,.13,shadeRgb(tone,.61));
        f.box(x,8.74,w*.349,.068,.23,.207,'#b1a896');
    }
    const centres=[.165,.371,.626,.831];
    for(const [i,r] of centres.entries()){
        const x=r*w;
        windowRow(f,x,4.74,1.94,1.05,i===1?4:3,i===3?chalk:red,.187,i+2);
        windowRow(f,x,6.88,1.96,.99,4,red,.187,i);
        windowRow(f,x,8.85,1.68,.335,3,red,.16,6-i);
    }
    wear(f,.18*w,5.94,2.24,.65,'#c1bbb0',.141);
    wear(f,.44*w,7.03,1.26,1.45,'#c9c0af',.146,true);
    wear(f,.788*w,6.11,1.81,.8,'#c7c2b9',.144);
    wear(f,.726*w,4.288,1.49,.37,'#c39d86',.134,true);
    wear(f,.695*w,9.235,1.82,.34,'#d1c2ac',.136,true);
    f.box(w*.5,4.27,.068,5.27,.232,.135,'#703f30');
    for(const [x,y] of [[.169,4.33],[.179,6.436],[.939,4.33]])cooler(f,x*w,y,.212);
    f.line(.176*w,4.54,.501*w,4.355,.022,.293,black);
    f.line(.501*w,4.355,.939*w,4.54,.022,.293,black);
    f.line(.15*w,6.46,.501*w,5.953,.016,.287,black);
}

function pair(f,x,y,w,h,seed,blind) {
    const mid=w*.206;
    f.box(x,y-.077,w,.092,.374,.223,zinc);
    f.panel(x,y,mid,h,.268,'#887a67');
    for(let j=0;j<10;j++)f.panel(x,y+j*h/10,mid,h/19,.284,'#b4ab99');
    for(const side of [-1,1]){
        const u=x+side*(w+mid)/4;
        windowRow(f,u,y,(w-mid)/2-.086,h,seed===0?3:2,chalk,.321,side+seed+2);
        if(blind && side===1){
            f.panel(u,y+.04,(w-mid)/2-.107,h-.043,.38,'#8d847a');
            for(let i=0;i<17;i++)f.panel(u,y+.07+i*(h-.08)/17,(w-mid)/2-.12,.024,.39,'#b5a99b');
        }
    }
    if(seed===2)f.box(x,y+h+.102,w+.344,.128,.569,.431,zinc);
}

function stairWall(f,tone) {
    // From the approach on the cross street, two projecting wings flank
    // the narrow stairwell. Four ribs and three 4-pane strips per flight.
    const {w}=f,m=w*.511,half=1.285;
    for(const [l,r] of [[.02,m-half],[m+half,w-.02]]){
        const x=(l+r)/2;
        f.box(x,4.302,r-l,8.065,.241,.179,tone);
        f.box(x,4.242,r-l,.061,.252,.217,'#888176');
        for(let i=0;i<3;i++)pair(f,x,[5.16,7.76,10.49][i],(r-l)*.69,i===2?.76:1.16,i,false);
        wear(f,l+.12,6.55,(r-l)*.29,.85,'#b0a597',.257);
        wear(f,r-2.34,9.11,1.984,.81,'#afa699',.26);
    }
    cooler(f,w*.257,7.217,.33);
    cooler(f,w*.221,9.98,.33);
    cooler(f,w*.821,7.24,.33);
    for(let k=-1;k<=1;k++){
        f.panel(m+k*.469,4.317,.396,6.99,.151,'#6f4835');
        for(let i=0;i<16;i++)
            f.panel(m+k*.469,4.364+i*.433,.375,i%4===3?.213:.407,.178,panes[(i+4*k+9)%5]);
    }
    for(let i=0;i<4;i++){
        const x=m+(i-1.5)*.469;
        f.box(x,4.266,.115,7.997,.281,.203,'#ab9b84');
        f.box(x,12.092,.146,.212,.325,.185,zinc);
    }
}

function paleWing(f,k,tone) {
    const {w}=f;
    if(k===5){stairWall(f,tone);return;}
    if(k===0) {
        f.box(w*.639,4.289,w*.71,8.026,.228,.15,tone);
        for(let i=0;i<3;i++)pair(f,w*.62,[5.16,7.76,10.49][i],w*.54,i===2?.76:1.16,i,i===0);
        cooler(f,w*.718,4.671,.32);
        cooler(f,w*.35,7.232,.32);
        cooler(f,w*.352,9.977,.32);
        wear(f,.22,7.49,1.59,.79,'#b2a796',.126);
        wear(f,4.17,6.662,1.83,.681,'#afa598',.241);
    }else if(k===2 || k===3){
        // Each pane group remains on its actual facet of the OSM curve.
        for(let i=0;i<3;i++){
            const y=[5.16,7.76,10.49][i],h=i===2?.76:1.16;
            windowRow(f,w*.5,y,w-.24,h,2,chalk,.17,i+1);
            if(i===2)f.box(w*.5,y+h+.1,w-.035,.115,.414,.381,zinc);
        }
        if(k===3)cooler(f,w*.454,7.207,.194);
    }else if(k===4){
        wear(f,.33,5.66,1.84,.879,'#b3ab9d',.125);
        f.box(.319,4.279,.046,7.975,.186,.105,'#675d52');
    }
}

export function emitBaia(mb,site,ring,datum,bottom,tone) {
    shell(mb,site,ring,datum,bottom,tone);
    for(let k=0;k<site.points.length-1;k++){
        const f=streetFrame(mb,ring[k+1],ring[k],datum+bottom,datum,datum+site.parapet);
        if(site.n===6)redFront(f,tone);
        else paleWing(f,k,tone);
    }
}

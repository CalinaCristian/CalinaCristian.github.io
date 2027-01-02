// Doctor Burghelea 14 at the junction with Mihăileanu, and the two-tone
// frontage of Constantinescu 3. Elevation references in research/burghelea.md.
import { roofMesh } from './building-roofs.js';
import { rgb, shadeRgb } from './geobuild.js';
import { streetFrame } from './mosilor-yard.js';
import { triangulate } from './triangulate.js';

const tower=[[721.1,-583.7],[727.6,-590.8],[729.3,-593.7],[732.5,-595.5],[737.2,-593.5],
    [737.2,-589.9],[741.3,-577.5],[731,-574.1],[727.8,-577.4],[723.3,-577.2]];
const ochre=[[838.5,-357.8],[851.7,-357.4],[852,-359.6],[857.1,-359.6],
    [857.2,-356.9],[857,-345.7],[837.4,-346.8],[837.9,-352.6]];
const timber='#422723',iron='#272627',gold='#b39763',trim='#e7d8b2';
const glass=['#526069','#615f5b','#474e53','#586671','#637079'];
const tau=2*Math.PI;

function rail(f,x,y,w,d,n) {
    for(const h of [0,.43,.54])f.box(x,y+h,w,.034,d,.042,iron);
    for(let i=0;i<=n;i++)f.panel(x+w*(i/n-.5),y,.025,.564,d+.008,iron);
}

function light(f,x,y,arch,i,balcony=false) {
    const w=1.28,h=arch?1.94:2.355;
    f.box(x,y,w,h,.092,.106,timber);
    for(const s of [-1,1]){
        f.panel(x+s*.29,y+.093,.509,h-.16,.108,glass[(i+s+5)%5]);
        f.panel(x+s*.29,y+.09,.502,.05,.119,'#8e7765');
    }
    if(arch){
        const a=y+h,pt=(j,r,d)=>f.p(x+Math.cos(j*tau/32)*r,a+Math.sin(j*tau/32)*r,d);
        const cap=f.p(x,a,.104);
        for(let j=0;j<16;j++){
            const next=j+1;
            f.quad(cap,pt(j,.64,.104),pt(next,.64,.104),cap,glass[(i+1)%5]);
            for(const [r,t,d,c] of [[.558,.64,.126,timber],[.67,.746,.068,trim]])
                f.quad(pt(j,r,d),pt(j,t,d),pt(next,t,d),pt(next,r,d),c);
        }
        f.box(x,a-.032,w,.082,.148,.089,timber);
        f.panel(x,a,.047,.594,.135,timber);
    }else f.panel(x,y+1.696,w,.098,.131,timber);
    f.box(x,y-.086,1.451,.091,.207,.261,trim);
    if(balcony){
        f.box(x,y-.195,2.04,.134,.484,.525,'#c6b687');
        rail(f,x,y-.041,1.92,.45,16);
        for(const s of [-1,1])f.box(x+s*.95,y+.491,.035,.035,.44,.42,iron);
    }else if(arch)rail(f,x,y+.016,1.29,.193,12);
}

function villaWall(f,k,tone) {
    const {w}=f,m=w/2,corner=k>0&&k<5;
    f.panel(m,f.low,w,f.H-f.low,0,tone);
    f.panel(m,.186,w,.83,.018,'#bb9a66');
    f.box(m,1.525,w,.115,.105,.155,gold);
    f.box(m,1.64,w,.052,.13,.164,trim);
    if(!corner){
        f.box(m,8.47,w,.18,.283,.338,timber);
        f.box(m,8.335,w,.109,.194,.246,gold);
    }
    if(k>5){
        if(w>6)for(let x=2;x<w-.9;x+=3.14){
            light(f,x,1.81,false,k);
            light(f,x,5.13,true,k);
        }
        return;
    }
    if(!corner){
        f.panel(m,7.944,w,.299,.028,'#956446');
        for(let i=1;i<5;i++){
            f.box(w*i/5,7.907,.337,.385,.074,.087,trim);
            f.panel(w*i/5,8.019,.091,.121,.093,timber);
        }
        f.box(m,7.84,w,.076,.118,.168,gold);
        f.box(m,8.609,w+.09,.055,.509,.677,'#743523');
    }else{
        f.box(m,4.475,w,.073,.111,.17,'#c0a76e');
    }
    const centres=corner?[.5]:k===0?[.201,.503,.789]:[.288,.523,.786];
    for(const [i,t] of centres.entries()){
        const x=t*w;
        light(f,x,1.814,false,k+i);
        if(!corner)light(f,x,5.027,true,k+i,k===5&&i===2);
        f.panel(x,.473,.778,.281,.038,'#896b46');
        for(let j=-1;j<=1;j++)f.box(x+j*.453,1.183,.258,.222,.06,.083,'#d9c798');
    }
    if(k===5){
        f.panel(w*.088,5.081,w*.145,2.679,.056,'#322521');
        f.box(w*.088,5.031,w*.159,.12,.282,.32,trim);
        rail(f,w*.088,5.153,w*.146,.251,15);
        for(const s of [.012,.161])f.box(w*s,5.102,.115,2.799,.14,.161,timber);
        for(const t of [.177,.917]){
            f.box(w*t,3.035,.682,.471,.398,.419,'#b9ad95');
            f.panel(w*t-.079,3.08,.367,.364,.408,'#544e47');
        }
    }
}

// A projecting round bay hides the straight OSM chords only above the
// lower floor. Soffit, projecting ledge, rear return and flashing meet.
function roundBay(mb,tone) {
    const cx=732.377,cz=-590.689,r=5.625;
    const pt=(a,y,d)=>[cx+d*Math.cos(a),y,cz+d*Math.sin(a)];
    const left=2.92,right=6.505,step=(right-left)/32;
    for(let i=0;i<32;i++){
        const a=left+i*step,b=a+step;
        const front=[Math.cos(a),0,Math.sin(a)];
        const arc=(lo,hi,d,col)=>mb.face4(pt(a,lo,d),pt(b,lo,d),pt(b,hi,d),pt(a,hi,d),rgb(col),front);
        const lip=(lo,hi,s,t,c,up)=>mb.face4(pt(a,lo,s),pt(b,lo,s),pt(b,hi,t),pt(a,hi,t),rgb(c),[0,up,0]);
        arc(4.537,4.713,r+.081,'#c3ad7b');
        lip(4.537,4.537,3.47,r+.081,trim,-1);
        lip(4.713,4.713,r,r+.081,trim,1);
        arc(4.713,8.424,r,tone);
        arc(8.424,8.61,r+.08,trim);
        lip(8.424,8.424,r,r+.08,gold,-1);
        lip(8.61,8.698,r+.08,4.12,'#826c52',1);
    }
    for(const [a,s] of [[left,-1],[right,1]])
        mb.face4(pt(a,4.537,3.46),pt(a,4.537,r+.082),pt(a,8.61,r+.082),pt(a,8.61,3.46),
            tone,[-s*Math.sin(a),0,s*Math.cos(a)]);
    for(let k=0;k<4;k++){
        const a=3.426+k*.841;
        // Small tangent planes leave the masonry continuously curved.
        const q=i=>{const [x,,z]=pt(a+i*.185,0,r/Math.cos(.185));return [x,z];};
        light(streetFrame(mb,q(1),q(-1),0,0,8.65),r*Math.tan(.185),4.976,true,k+1,true);
    }
}

// The main hip runs through the enclosed lantern. Only the cap above
// the lantern reaches the full silhouette height on this corner.
function turret(mb,b) {
    const p=b.roofProfile, hip=roofMesh(b.ring,[],{...p,totalM:10,riseM:1.35},triangulate);
    const cx=732.377,cz=-590.689;
    const colours=hip.faces.map(()=>rgb(b.roofColour));
    const n=32,pt=(i,y,r)=>[cx+Math.cos(i*tau/n)*r,y,cz+Math.sin(i*tau/n)*r];
    function strip(y,h,r,c){
        for(let i=0;i<n;i++)
            mb.face4(pt(i,y,r),pt(i+1,y,r),pt(i+1,h,r),pt(i,h,r),rgb(c),[Math.cos((i+.5)*tau/n),0,Math.sin((i+.5)*tau/n)]);
    }
    strip(8.54,8.719,4.43,'#cebb8b');
    strip(8.719,11.115,4.185,'#302729');
    strip(8.831,9.421,4.207,'#563127');
    strip(9.429,9.505,4.226,'#8c6342');
    strip(10.926,11.118,4.216,timber);
    strip(11.116,11.244,4.693,'#612e20');
    for(let i=0;i<n;i++){
        const a=pt(i,0,4.208);
        if(i%2===0)mb.box(a[0],8.715,a[2],.122,2.378,.122,-i*tau/n,rgb('#70402d'));
        mb.face4(pt(i,11.116,4.14),pt(i,11.116,4.693),pt(i+1,11.116,4.693),pt(i+1,11.116,4.14),rgb(timber),[0,-1,0]);
        mb.face4(pt(i,9.549,4.193),pt(i+1,9.549,4.193),pt(i+1,10.893,4.193),pt(i,10.893,4.193),
            rgb(i%5===0?'#493530':'#353136'),[a[0]-cx,0,a[2]-cz]);
    }
    // A small faceted finial and two conical slopes in the snow-aware roof batch.
    const path=[[4.693,11.244],[4.191,11.53],[.242,14.723],[.195,14.914],[.158,15.106],[0,15.35]];
    for(let i=0;i<n;i++)for(let k=1;k<path.length;k++){
        const [r,y]=path[k-1],[s,h]=path[k],a=pt(i,y,r),z=pt(i+1,y,r),v=pt(i,h,s);
        const colour=k>2?rgb('#867b67'):shadeRgb(rgb(b.roofColour),i%2?.914:1.04);
        hip.faces.push([a,z,v]);colours.push(colour);
        if(s){hip.faces.push([z,pt(i+1,h,s),v]);colours.push(colour);}
    }
    return {...hip,colours,heightAt(x,z,radius=0){
        const d=Math.max(0,Math.hypot(x-cx,z-cz)-radius);
        for(let k=path.length-1;k>0;k--){
            const [r,y]=path[k-1],[s,h]=path[k];
            if(d<=r)return h+(y-h)*Math.max(0,(d-s)/(r-s));
        }
        return hip.heightAt(x,z,radius);
    }};
}

function pairedWall(f,k,tone) {
    const w=f.w;
    f.panel(w*.5,f.low,w,f.H-f.low,0,tone);
    if(k<6){
        if(w>6)for(let t=1.79;t<w-1;t+=3.21){
            light(f,t,1.011,false,k);
            light(f,t,4.23,false,k);
        }
        return;
    }
    const dark=k===6,c=dark?'#47312a':'#efe5cf';
    if(dark)f.panel(w*.5,.676,w,3.087,.034,'#8e8b70');
    f.box(w*.5,.181,w,.503,.058,.1,dark?'#463734':'#837868');
    f.box(w*.5,3.73,w,.137,.143,.2,c);
    f.box(w*.5,7.238,w,.163,.291,.412,'#494642');
    for(let i=0;i<2;i++){
        const x=w*(.253+.488*i);
        for(const y of [1.064,4.333]){
            const edge=y<3?c:'#ebdfc7',frame=dark||y>3?'#ddd9cb':timber;
            f.box(x,y,1.621,2.342,.079,.126,edge);
            f.panel(x,y+.122,1.324,2.124,.096,frame);
            f.panel(x,y+.18,1.197,1.998,.109,glass[(k+i)%5]);
            f.panel(x,y+.149,.059,1.493,.127,frame);
            f.panel(x,y+1.63,1.233,.079,.131,frame);
            f.box(x,y-.036,1.785,.087,.207,.249,edge);
        }
    }
    f.box(w*.506,4.635,.227,2.234,.134,.154,'#ece4d4');
}

export function burgheleaHouse(b,mb,tone,y0) {
    const villa=b.sourceId==='w178706155';
    if(!villa && b.sourceId!=='w227681188')return;
    const plan=villa?tower:ochre,p=b.roofProfile;
    if(!b.reviewedHeight || b.minH || b.assembly || b.overlapCut || b.holes?.length || b.passages?.length ||
        p?.shape!==(villa?'hipped':'gabled') || b.h!==(villa?15.35:9) || p.eavesM!==(villa?8.65:7.42) ||
        b.ring.length!==plan.length || !plan.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.08))return;
    const ring=b.ring;
    for(let i=0;i<ring.length;i++){
        const f=streetFrame(mb,ring[(i+1)%ring.length],ring[i],y0,0,p.eavesM);
        if(villa)villaWall(f,i,tone);
        else pairedWall(f,i,tone);
    }
    if(villa)roundBay(mb,tone);
    return villa?turret(mb,b):roofMesh(ring,[],p,triangulate);
}

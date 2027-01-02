// The four observed street faces are documented in research/floreasca-north.md.
import {streetFrame} from './mosilor-yard.js';
import {shadeRgb} from './geobuild.js';

const sites={
    w545983791:{eaves:13.2,draw:gradistea,ring:[[13.0056,-298.0894],[7.9845,-286.5316],[14.809,-283.5755],[19.8301,-295.1333]]},
    w545983806:{eaves:12.95,draw:plum,ring:[[1.9147,-305.5463],[-4.0518,-291.2881],[3.6149,-288.0986],[8.5644,-300.1675]]},
    w545983799:{eaves:4.15,draw:villa,ring:[[52.0461,-454.5188],[46.6913,-440.7717],[52.0937,-438.6825],[57.4485,-452.4295]]},
    w545983794:{eaves:7.85,draw:terrace,ring:[[39.5887,-458.2639],[34.7344,-446.7062],[40.2958,-444.3724],[45.15,-455.9413]]}
};
const metal='#312a27', light='#b8ad9e', grey='#938d84', ochre='#ac6943', sill='#534940';

// Columns span the entire wall with no full-height sheet behind their openings.
// Each opening owns its four reveals and the glazing sits behind the frame.
function strip(f,col,a,b,lo,hi,windows=[]){
    const {p,surface,panel}=f,x=(a+b)/2,w=b-a;
    let start=lo;
    for(const [bottom,top,n,depth=.21,c='#586671'] of windows){
        if(bottom>start)panel(x,start,w,bottom-start,0,col);
        for(const u of [a,b])
            surface(p(u,bottom,0),p(u,bottom,-depth),p(u,top,-depth),p(u,top,0),sill,u===a?1:-1,0,0);
        for(const y of [bottom,top])
            surface(p(a,y,0),p(b,y,0),p(b,y,-depth),p(a,y,-depth),grey,0,y===bottom?1:-1,0);
        panel(x,bottom,w,top-bottom,-depth,metal);
        const pitch=(w-.075)/n;
        for(let j=0;j<n;j++)panel(a+.038+(j+.5)*pitch,bottom+.08,pitch-.063,top-bottom-.16,.026-depth,c);
        start=top;
    }
    if(hi>start)panel(x,start,w,hi-start,0,col);
}

function gradistea(f,col){
    const {w,H,low,band,box,panel}=f;
    const base=(a,b,windows)=>strip(f,col,a,b,low,3.36,windows);
    base(0,.94);
    base(.94,1.99,[[low,2.49,1,.31,'#474e53']]);
    base(1.99,3.22);
    base(3.22,6.41,[[.99,1.955,3,.225,'#474e53']]);
    base(6.41,w);
    panel(1.72,1.17,.052,.57,-.247,light);
    band(1.465,2.69,.39,.31,.099,metal);
    panel(1.465,2.724,.31,.242,.112,'#e3dcc7');
    panel(6.17,1.972,.86,.272,.022,ochre);
    band(w/2,3.167,w,.193,.57,grey);

    // Offset openings alternate on the two upper storeys. The copper panels
    // are confined to the narrow spandrels visible in both street views.
    strip(f,col,0,.74,3.36,9.63);
    strip(f,col,.74,2.74,3.36,9.63,[[3.76,4.17,1],[4.64,5.94,1],[7.3,8.22,1],[8.71,9.21,1]]);
    strip(f,col,2.74,3.27,3.36,9.63);
    strip(f,col,3.27,6.55,3.36,9.63,[[3.57,6.02,3],[6.98,9.04,3]]);
    strip(f,col,6.55,w,3.36,9.63);
    for(const [x,y,l,h] of [[.48,3.41,.48,.62],[3.013,7.01,.45,1.52],[6.85,3.52,.43,2.28],[3.799,9.087,1.06,.32]])
        panel(x,y,l,h,.025,ochre);
    for(const [x,y,l,h] of [[1.53,4.158,2.58,.244],[1.68,8.422,2.32,.224],[4.936,6.145,3.94,.298],[5.159,6.56,3.56,.186]])
        band(x,y,l,h,.325,grey);
    for(const [x,y,h] of [[.35,4.402,4.02],[2.94,4.99,1.155],[2.996,8.532,.923],[6.849,5.91,.235],[6.89,6.746,1.532],[4.463,6.746,2.615]])
        band(x,y,.24,h,.279,grey);

    strip(f,col,0,.52,9.63,H);
    strip(f,col,.52,2.91,9.63,H,[[10.404,11.727,2,.38]]);
    strip(f,col,2.91,3.285,9.63,H);
    strip(f,col,3.285,w-.47,9.63,H,[[9.997,12.66,3,.97,'#474e53']]);
    strip(f,col,w-.47,w,9.63,H);
    band(.825,10.47,.48,1.17,.127,ochre);
    band(3.516,10.26,.43,1.16,.154,ochre);
    band(w/2,9.455,w,.353,.454,grey);
    band(w/2,12.93,w,.27,.518,grey);
    for(const x of [.18,w-.18])band(x,9.808,.359,3.121,.443,grey);
    box(4.765,10.02,2.98,.635,.364,.18,'#465359');
    box(4.765,10.648,2.98,.069,.417,.173,metal);
    for(const x of [3.348,6.192])box(x,9.808,.239,3.121,.419,.234,light);
    box(w/2,12.371,w-.72,.191,.354,.186,sill);
}

// The plum paint belongs on the projecting panel only. The windows and
// spandrels beside it run along a shallow bow with metal joints at each pane.
function plum(f,col){
    const {w,H,low,p,surface,band,panel}=f;
    const brass='#b68c52',stone='#a89d89',bronze='#614438',split=4.62;
    strip(f,stone,0,.74,low,2.96);
    strip(f,stone,.74,2.02,low,2.96,[[low,2.486,1,.39,'#474e53']]);
    strip(f,stone,2.02,split+.17,low,2.96);
    strip(f,stone,split+.17,w-.31,low,2.96,[[low,2.484,1,.262,'#615f5b']]);
    strip(f,stone,w-.31,w,low,2.96);
    for(let j=1;j<7;j++)panel((split+w-.14)/2,low+j*.324,w-split-.64,.029,-.207,sill);
    band((w+split)/2,2.96,w-split,H-2.96,.47,brass);
    panel((w+split)/2,3.192,w-split-.389,H-3.406,.485,col);
    for(let j=1;j<5;j++)panel((w+split)/2,3.192+j*1.89,w-split-.389,.027,.496,shadeRgb(col,.52));
    // Sample the curve only at shared pane boundaries. Intermediate metal
    // joints lie on those chords so they meet the spandrel without pinholes.
    const rib=i=>1.84*i*(5-i)/25;
    const depth=x=>{
        const t=5*x/split,i=Math.floor(t);
        return rib(i)+(rib(i+1)-rib(i))*(t-i);
    };
    function arc(a,b,y,h,c){
        const d=depth(a),D=depth(b),s=(D-d)/(b-a),n=Math.hypot(1,s);
        surface(p(a,y,d),p(b,y,D),p(b,y+h,D),p(a,y+h,d),c,-s/n,0,1/n);
    }
    for(let j=0;j<5;j++){
        const a=split*j/5,b=split*(j+1)/5;
        for(const y of [2.96,6.33]){
            arc(a,b,y,.645,y===2.96?bronze:stone);
            arc(a,b,y+.645,.087,metal);
            arc(a,a+.074,y+.732,2.638,bronze);
            arc(a+.074,b,y+.732,.84,'#4a5152');
            arc(a+.074,b,y+1.572,.093,bronze);
            arc(a+.074,b,y+1.665,1.705,'#566d76');
        }
        const A=depth(a),B=depth(b);
        surface(p(a,2.96,-.01),p(a,2.96,A),p(b,2.96,B),p(b,2.96,-.01),sill,0,-1,0);
        surface(p(a,9.7,-.01),p(a,9.7,A),p(b,9.7,B),p(b,9.7,-.01),bronze,0,1,0);
    }
    strip(f,stone,0,.48,9.7,H);
    strip(f,stone,.48,3.87,9.7,H,[[10.14,12.446,3,.64]]);
    strip(f,stone,3.87,split,9.7,H);
    band(split/2,9.72,split,.173,.375,bronze);
    band(split/2,H-.21,split,.21,.32,stone);
}

function terrace(f,col){
    const {w,H,low,box,panel,band}=f;
    strip(f,col,0,.45,low,H);
    strip(f,shadeRgb(col,.85),.45,1.651,low,H,[[low,2.727,1,.43,'#474e53'],[4.83,5.85,1]]);
    strip(f,col,1.651,2.619,low,H);
    strip(f,col,2.619,5.436,low,H,[[1.032,2.976,3],[4.301,6.161,3]]);
    strip(f,col,5.436,w,low,H);
    band(1.047,2.851,2.091,.169,.492,sill);
    for(const y of [1.01,4.24]){
        band(4.027,y,3.012,.091,.092,sill);
        for(let j=0;j<7;j++)box(2.77+.418*j,y-.105,.045,.149,.126,.115,metal);
    }
    for(let j=0;j<14;j++)panel(2.68+j*.206,1.12,.024,1.848,.033,metal);
    band(w/2,H-.14,w,.14,.091,light);
    band(w-.187,low,.093,H-low-.18,.126,sill);
    panel(w/2,3.752,w,.029,.021,sill);
    panel(w/2,7.338,w,.033,.021,sill);
}

function villa(f,col){
    const {w,H,low,band,panel}=f;
    const trim='#cc965f',pipe='#56352b',cap='#6c5040';
    strip(f,col,0,.453,low,H);
    strip(f,col,.453,1.952,low,H,[[1.05,2.754,2,.194,'#474e53']]);
    strip(f,col,1.952,w,low,H);
    band(1.202,.955,1.693,.107,.109,trim);
    for(const [y,r,d,c] of [[3.087,.138,.098,trim],[3.25,.109,.159,trim],[3.385,.074,.21,cap],[3.983,.167,.24,cap]])
        band(w/2,y,w,r,d,c);
    // Rounded porch in the western half. The photograph establishes the arch
    // shape but only the upper door is visible behind the iron gate.
    const cx=4.055,y=2.127,r=.854;
    panel(cx,low,2*r,y-low,.016,pipe);
    panel(cx,low,1.588,y-low,.038,'#474e53');
    for(const s of [-1,1])band(cx+s*(r+.074),low,.147,y-low,.177,trim);
    for(let j=0;j<14;j++){
        const arc=(i,radius,d)=>f.p(cx+radius*Math.cos(Math.PI*i/14),y+radius*Math.sin(Math.PI*i/14),d);
        const a=arc(j,r,.025);
        f.quad(f.p(cx,y,.025),a,a,arc(j+1,r,.025),'#474e53');
        f.quad(arc(j,r,.177),arc(j,r+.147,.177),arc(j+1,r+.147,.177),arc(j+1,r,.177),trim);
        const angle=(j+.5)*Math.PI/14;
        for(const s of [-1,1]){
            const radius=s>0?r+.147:r;
            f.surface(arc(j,radius,.019),arc(j,radius,.177),arc(j+1,radius,.177),
                arc(j+1,radius,.019),trim,s*Math.cos(angle),s*Math.sin(angle),0);
        }
    }
    band(cx,low,.078,y-low,.06,pipe);
    for(const x of [.112,w-.112])band(x,low,.081,3.34-low,.244,pipe);
}

export function floreascaNorthWall(mb,b,k,wall,y0,h){
    const site=sites[b.sourceId];
    if(!site || !b.reviewedHeight || b.sourceColour || b.assembly || b.passages?.length || b.holes?.length ||
        b.overlapCut || b.minH>0 || y0!==.18 || Math.abs(h-site.eaves)>.001 ||
        b.ring?.length!==4 || !site.ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.02))return false;
    if(k!==3 && site.draw!==plum && !(site.draw===gradistea && (k===0 || k===2)))return false;
    const f=streetFrame(mb,b.ring[k],b.ring[(k+1)%4],y0,0,h);
    if(k===3)site.draw(f,wall);
    else if(site.draw===plum){
        // Only the east return at the front is visible beyond the tree.
        // Keep the rest of the volume neutral, including the unseen rear.
        const stone='#a89d89';
        if(k===2){
            strip(f,stone,0,f.w-4.31,y0,h);
            strip(f,stone,f.w-4.31,f.w-.17,y0,h,[[3.68,5.96,3],[6.99,9.4,3],[10.16,12.42,3]]);
            strip(f,stone,f.w-.17,f.w,y0,h);
        }else f.panel(f.w/2,y0,f.w,h-y0,0,stone);
    }else f.panel(f.w/2,y0,f.w,h-y0,0,wall);
    return true;
}

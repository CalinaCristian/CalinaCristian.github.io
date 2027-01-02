// Stelea Spătarul, two houses at the back of the block. See research/stelea.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { roofFromFaces } from './dinamo-north.js';
import { matchesStelea } from './stelea-plan.js';

const tile=kind=>TILE.plain+16*kind;
const plaster=rgb('#9f9180'), chalk=rgb('#d8cabb'), frame=rgb('#422a26'),
    door=rgb('#3a1e1e'), brass=rgb('#a5845f'), rail=rgb('#251e24'),
    grey=rgb('#6d6b68'), light=rgb('#d8d4c7'), panes=rgb('#484646');

// In the local frame the long south edge runs from left to right.
// Heights vary along the creases so each return drains to the outside.
function pitched(b,old) {
    const p=b.roofProfile, r=b.ring, e=r.map(([x,z])=>[x,p.eavesM,z]);
    const [x,z]=r[1], [u,v]=r[2], l=Math.hypot(u-x,v-z), dx=(u-x)/l,dz=(v-z)/l;
    const at=(s,t,h=b.h)=>[x+s*dx+t*dz,h,z+s*dz-t*dx];
    const faces=[], colours=[];
    const metal=rgb(b.roofColour);
    function facet(i,...ridge) {
        const a=e[i],j=e[(i+1)%e.length], strip=[j,...ridge];
        for(let k=1;k<strip.length;k++){
            faces.push([a,strip[k-1],strip[k]]);
            colours.push(shadeRgb(metal,[.84,.96,1.08,.91,1.14][i%5]));
        }
    }
    if(old) {
        const a=at(4.18,3.04),m=at(25.06,2.99),n=at(26.12,12.17,6.78),
            h=at(6.1,6.61),k=at(4.38,10.66,6.94),g=at(2.25,15.8,6.72);
        facet(0,a,h,k,g);
        facet(1,m,a);
        facet(2,n,m);
        facet(3,n);
        facet(4,m,n);
        facet(5,m);
        facet(6,m);
        facet(7,a,m);
        facet(8,h,a);
        facet(9,h);
        facet(10,k,h);
        facet(11,k);
        facet(12,g,k);
        facet(13,g);
    } else {
        const a=at(4.63,3.43,8.74),m=at(17.99,3.28,8.82),
            n=at(23.32,12.53,8.69),k=at(9.33,7.15);
        facet(0,a);
        facet(1,m,a);
        facet(2,n,m);
        facet(3,n);
        facet(4,m,n);
        facet(5,m);
        facet(6,k,m);
        facet(7,k);
        facet(8,a,k);
        facet(9,a);
        faces.push([a,m,k]);
        colours.push(metal);
    }
    return {...roofFromFaces(faces,[],[],3.1),colours};
}

function lightwell(f,x,y,w,h,trim=frame) {
    f.panel(x,y,w+.14,h+.16,rail,.024);
    f.panel(x,y+.019,w+.094,h+.092,trim,.041);
    for(const sign of [-1,1])f.panel(x+sign*w*.248,y+.091,w*.429,h-.046,panes,.062);
    f.panel(x,y+.72*h,w,.06,trim,.083);
    f.box(x,y-.065,w+.21,.093,.107,trim);
}

function timberDoor(f,x,glazed) {
    f.panel(x,.09,1.032,2.322,rail,.023);
    f.panel(x,.118,.922,2.23,door,.046);
    for(let j=0;j<3;j++)f.panel(x,.234+j*.416,.749,.332,frame,.061);
    f.panel(x,1.481,.755,.771,glazed?panes:rail,.071);
    if(glazed) {
        f.panel(x,1.48,.037,.771,frame,.088);
        f.panel(x,1.87,.755,.041,frame,.089);
    } else for(const edge of [-1,1]){
        const polygon=[[x-.35,1.87-.35*edge,.095],[x+.35,1.87+.35*edge,.095],
            [x+.35,1.93+.35*edge,.095],[x-.35,1.93-.35*edge,.095]];
        f.surface(polygon,frame);
    }
    f.box(x-.326,1.02,.146,.035,.05,brass,.083);
}

function entrance(f) {
    // ARCEN 13620. The round opening is high on the left of the two doors.
    const x=1.241,y=6.61;
    for(const [r,t,c] of [[.363,.04,frame],[.303,.055,light],[.24,.07,panes]]){
        const pt=a=>[x+r*Math.cos(a),y+r*Math.sin(a),t];
        for(let i=0;i<16;i++)f.triangle([[x,y,t],pt(i*Math.PI/8),pt((i+1)*Math.PI/8)],c);
    }
    f.box(f.L/2,2.598,f.L,.12,.086,chalk);
    timberDoor(f,.969,false);
    timberDoor(f,3.026,true);
    for(const y of [.72,1.535]) f.box(2.018,y,.31,.422,.101,frame);
    lightwell(f,4.56,1.26,2.08,1.005);
    lightwell(f,4.046,2.961,2.087,2.066);
    f.box(4.046,2.715,2.495,.171,.548,light);
    for(const h of [2.955,3.355,3.791])f.box(4.046,h,2.391,.037,.054,rail,.451);
    for(let i=0;i<13;i++)f.box(2.861+.197*i,2.854,.024,.972,.024,rail,.466);
    for(const s of [-1,1])f.box(4.046+s*1.178,3.791,.041,.038,.51,rail);
    f.box(4.046,5.192,2.43,.122,.417,chalk);
}

// The thresholds visible below the court door in ARCEN 13615 are
// approximate. Draw and collide with each tread in the same wall frame.
function steps(f,r,contacts) {
    const [x,z]=r[10],[a,c]=r[11],dx=(a-x)/f.L,dz=(c-z)/f.L;
    const point=(s,d)=>[x+s*dx-d*dz,z+s*dz+d*dx];
    const w=1.42, s=2.2;
    for(let j=0;j<7;j++){
        const d=1.95-.25*j,h=.206+j*.173;
        f.box(s,h-.133,w,.133,d,frame);
        f.box(s,h-.056,w+.021,.056,.053,plaster,d-.053);
        const poly=[point(s-w/2,0),point(s+w/2,0),point(s+w/2,d),point(s-w/2,d)];
        const [u,v]=point(s,d/2),hw=(Math.abs(dx)*w+Math.abs(dz)*d)/2,hd=(Math.abs(dz)*w+Math.abs(dx)*d)/2;
        contacts.push({x:u,z:v,hw,hd,poly,h,angle:0,minH:0,estimated:true,r:Math.hypot(hw,hd)});
    }
    for(const side of [-1,1]){
        const x=s+.662*side;
        for(let j=0;j<7;j++)f.box(x,0,.083,.132+j*.173,.101,frame,1.806-.25*j);
        f.box(x,1.216,.048,.854,.046,rail,.277);
        f.box(x,.17,.048,.854,.046,rail,1.786);
        const bar=[[x-.023,2.03,.277],[x+.023,2.03,.277],[x+.023,.994,1.832],[x-.023,.994,1.832]];
        f.surface(bar,rail,[0,1,0]);
        f.surface(bar.slice().reverse(),rail,[0,-1,0]);
    }
}

function court(f,i,b,contacts) {
    // Exposed brick and fragments of plaster in ARCEN 13615.
    if(i===7) {
        lightwell(f,1.493,3.418,1.36,1.228,light);
        lightwell(f,3.55,3.418,1.13,1.228,light);
        for(const s of [1.289,1.819])f.box(s,3.088,.048,.091,.465,grey);
        f.box(1.553,3.147,.727,.49,.329,light,.182);
        f.panel(1.638,3.201,.395,.384,grey,.532);
        for(let j=0;j<6;j++)f.panel(1.307,3.212+j*.06,.104,.022,grey,.531);
    }
    if(i===10) {
        f.panel(2.2,1.196,1.313,2.491,frame,.045);
        f.panel(2.2,1.275,1.04,2.219,door,.068);
        f.panel(2.2,2.37,.958,1.056,panes,.085);
        if(contacts)steps(f,b.ring,contacts);
    }
    if(i===3 || i===13)lightwell(f,f.L*.48,3.25,1.29,1.412);
}

export function emitStelea(b,side,colour,contacts) {
    if(!matchesStelea(b) || !b.reviewedHeight || !b.reviewedNoShopfront || !b.roofColour)return null;
    const old=b.sourceId==='w1536553394',p=b.roofProfile;
    if(p?.shape!=='hipped' || b.h!==(old?7:9) || p.totalM!==b.h || p.riseM!==(old?1.42:1.31) ||
        b.levels!==(old?2:3) || p.heightSource!=='ARCEN inventory estimate')return null;
    const roof=pitched(b,old),r=b.ring;
    for(let i=0;i<r.length;i++){
        const brick=old && i>=6 && i<=12;
        const tone=brick || (!old && i===7) ? colour : old?plaster:chalk;
        const f=side(r[i],r[(i+1)%r.length],p.eavesM,0,tile(brick?19:6),tone);
        f.panel(f.L/2,.012,f.L,.173,grey,.021);
        f.box(f.L/2,p.eavesM-.122,f.L,.132,.133,old?grey:frame);
        if(old)court(f,i,b,contacts);
        else if(i===7)entrance(f);
        else if(i===4 || i===9)for(let j=0;j<2;j++)lightwell(f,f.L/2,3.11+j*2.371,1.471,1.35,light);
    }
    return roof;
}

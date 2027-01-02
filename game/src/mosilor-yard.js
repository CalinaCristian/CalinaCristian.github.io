// Central Bucharest elevations, in metres on the original OSM edges.
// See research/mosilor-yard.md for photographs, inferred spans and limits.
import { rgb, shadeRgb } from './geobuild.js';

const OFFICE='w1472489656', COURT='w1410523444', ROW='w1410523443';
const sites={
    // Visit coordinates. The drive pack is offset by one projection origin.
    [OFFICE]:{n:15,height:6,start:2,points:[[469.5,58.3],[461.5,67.7],[450.3,80.9],[462.6,91.2]]},
    [COURT]:{n:13,height:7,start:8,points:[[474,117.2],[477.7,112.1],[467,104.2],[469.2,101.2],[480.3,109.4],[483.6,104.9]]},
    [ROW]:{n:12,height:7,start:1,points:[[483.6,104.9],[509.6,72.3]]}
};
// Standalone sites farther east, outside the walking scene. Coordinates
// in the original driving district. The last edge wraps to index zero.
const east={
    w863531364:{n:4,start:0,height:8,eaves:5.86,points:[[683.678,-199.06],[675.149,-199.137]],draw:shutters},
    w863531365:{n:4,start:3,height:8,eaves:5.89,points:[[707.948,-201.549],[700.818,-200.916]],draw:quoins},
    w863531366:{n:6,start:5,height:12,eaves:10.25,points:[[718.569,-201.738],[709.705,-200.904]],draw:apartments},
    w179954215:{n:7,start:0,height:6,eaves:6,reverse:true,points:[[805.464,-266.45],[811.434,-258.549],[812.675,-253.703]],draw:corner}
};

export function yardFront(id,ring,height,drive=false) {
    const site=sites[id] || (drive && east[id]);
    if (!site || ring?.length!==site.n || Math.abs(height-site.height)>.001 || !Number.isFinite(height)) return;
    const fit=site.points.every(([x,z],i)=>{
        const [a,b]=ring[(site.start+i)%ring.length];
        const shift=drive && !site.draw;
        return Math.hypot(x-a-(shift?756:0),z-b-(shift?177.8:0))<.18;
    });
    return fit ? site : undefined;
}

const lead='#666965', ecru='#dfd9cc', iron='#292a2a', timber='#593730', brass='#b29258';
const shadow='#463d36', glass=['#586671','#526069','#637079','#615f5b','#474e53'];

// x runs left-to-right from the pavement, d towards the viewer. The open
// sides of a projecting arch and the gate use the same frame as the glazing.
export function streetFrame(mb,a,b,y0,datum,top) {
    const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
    const u=dx/w,v=dz/w,yaw=Math.atan2(-v,u),out=[-v,0,u];
    const p=(x,y,d)=>[a[0]+x*u-d*v,datum+y,a[1]+x*v+d*u];
    function box(x,y,l,h,d,depth,c) {
        const [px,py,pz]=p(x,y,d-depth/2);
        mb.box(px,py,pz,l,h,depth,yaw,rgb(c));
    }
    function quad(a,b,c,d,col) {
        if(b[1]===c[1] && b[0]===c[0] && b[2]===c[2])mb.face3(a,b,d,rgb(col),out);
        else if(a[1]===d[1] && a[0]===d[0] && a[2]===d[2])mb.face3(a,b,c,rgb(col),out);
        else mb.face4(a,b,c,d,rgb(col),out);
    }
    function panel(x,y,l,h,d,c) {
        const [x0,lo,z0]=p(x-l/2,y,d),[x1,hi,z1]=p(x+l/2,y+h,d);
        // Sky at the upper edge and a darker sill. This uses the same
        // four vertices as a solid pane and no additional texture.
        if(glass.includes(c)) {
            const base=rgb(c),sky=shadeRgb(base,1.79),foot=shadeRgb(base,.48);
            const a=mb.v(x0,lo,z0,-v,0,u,0,0,foot);
            mb.v(x1,lo,z1,-v,0,u,1,0,base);
            mb.v(x1,hi,z1,-v,0,u,1,1,sky);
            mb.v(x0,hi,z0,-v,0,u,0,1,sky);
            mb.tri(a,a+1,a+2);
            mb.tri(a,a+2,a+3);
            return;
        }
        mb.wall(x0,z0,x1,z1,lo,hi,-v,u,rgb(c));
    }
    function band(x,y,l,h,d,c) { box(x,y,l,h,d,d+.01,c); }
    function line(x,y,X,Y,t,d,c) {
        const k=t/(2*Math.hypot(X-x,Y-y)),s=k*(Y-y),r=k*(x-X);
        quad(p(x-s,y-r,d),p(X-s,Y-r,d),p(X+s,Y+r,d),p(x+s,y+r,d),c);
    }
    const H=top-datum,low=y0-datum;
    function surface(a,b,c,d,col,right,up,front) {
        mb.face4(a,b,c,d,rgb(col),[u*right-v*front,up,v*right+u*front]);
    }
    return {w,H,low,p,box,quad,panel,band,line,surface};
}

function casing(f,x,y,w,h,c,pane,head=.74) {
    f.panel(x,y,w+.14,h+.13,.068,shadow);
    f.panel(x,y+.035,w,h,.079,c);
    f.panel(x,y+.1,w-.12,h-.126,.091,pane);
    f.panel(x,y+.08,.055,h-.055,.106,c);
    f.panel(x,y+h*head,w-.07,.062,.111,c);
    f.band(x,y-.045,w+.23,.079,.183,'#a19686');
}

function downpipe(f,x,base,top) {
    f.box(x,base,.102,top-base,.208,.106,lead);
    for(let y=base+.27;y<top;y+=1.23)f.band(x,y,.143,.054,.223,'#898983');
}

function compressor(f,x,y) {
    f.band(x,y,.77,.59,.395,'#b4afa0');
    f.panel(x-.072,y+.043,.49,.49,.404,'#57554e');
    for(let j=0;j<7;j++)f.panel(x-.072,y+.08+.067*j,.49,.013,.42,'#a7a69f');
    f.panel(x+.283,y+.375,.11,.075,.405,'#476486');
}

// Segmental lintel with an actual curved reveal. Only the panes and painted
// cross sit flush, behind the lip of the arch.
function officeWindow(f,x,w,i) {
    const {panel,box,p,quad,H}=f,y=H*.193,h=H*.467,rise=.24;
    const paint='#deded6',pane=glass[i%glass.length];
    panel(x,y,w,h,.068,pane);
    for(const side of [-1,1]){
        box(x+side*(w/2+.041),y-.035,.095,h+.042,.199,.145,'#a09483');
        panel(x+side*(w/2-.033),y,.07,h,.097,paint);
    }
    const foot=y+h;
    for(let j=0;j<10;j++){
        const t=j/5-1,a=x+t*w/2,b=a+w/10;
        const lo=foot+rise*(1-t*t),hi=foot+rise*(1-(t+.2)**2);
        quad(p(a,foot,.068),p(b,foot,.068),p(b,hi,.068),p(a,lo,.068),pane);
        quad(p(a,lo,.071),p(b,hi,.071),p(b,hi+.075,.195),p(a,lo+.075,.195),'#776a5e');
        f.line(a,lo-.032,b,hi-.032,.07,.11,paint);
    }
    box(x,y,.084,h+rise-.04,.129,.05,paint);
    box(x,y+.688*h,w,.093,.131,.05,paint);
    f.band(x,y-.1,w+.22,.107,.246,'#c7c2b7');
}

function enamelSign(f,x,y) {
    // Two-line painted lettering on the original narrow blue-and-white sign.
    const paths={S:[[2,0,0,0,0,1.5,2,1.5,2,3,0,3]],T:[[0,0,2,0],[1,0,1,3]],
        I:[[1,0,1,3]],Z:[[0,0,2,0,0,3,2,3]],O:[[0,0,2,0,2,3,0,3,0,0]],
        N:[[0,3,0,0,2,3,2,0]],V:[[0,0,1,3,2,0]],E:[[2,0,0,0,0,3,2,3],[0,1.5,1.7,1.5]]};
    for (const [i,label] of ['STIZO','INVEST'].entries()){
        const v=y-.231*i;
        for(const [j,letter] of [...label].entries()) {
            const u=x+(j-(label.length-1)/2)*.184-.057;
            for(const pts of paths[letter])for(let t=2;t<pts.length;t+=2)
                f.line(u+pts[t-2]*.057,v-pts[t-1]*.055,u+pts[t]*.057,v-pts[t+1]*.055,.031,.182,'#304c76');
        }
    }
}

function office(f,k,c) {
    const {band,panel,w,H,low}=f,mid=w/2;
    const stone=shadeRgb(c,.81);
    band(mid,low,w,H-low,.044,c);
    band(mid,low,w,.686-low,.072,k===4?'#945f4c':'#987a6b');
    band(mid,.686,w,.114,.109,stone);
    for(const [h,t,d,col] of [[.59,.115,.155,stone],[.45,.147,.214,'#cfbeaa'],[.31,.085,.26,shadow],[.204,.11,.325,ecru],[.1,.088,.32,lead]])
        band(mid,H-h,w,t,d,col);
    if(k===4){
        officeWindow(f,3.19,1.55,2);
        downpipe(f,.84,.77,H-.19);
        band(.46,.76,.93,.129,.18,lead);
        // The green wicket is on a return, behind the corner.
        band(5.43,low,1.58,2.78-low,.112,'#284437');
        for(let n=0;n<13;n++)panel(4.724+n*.118,.1,.032,2.62,.13,'#172d24');
        band(5.43,2.83,1.82,.7,.17,'#dddcce');
        enamelSign(f,5.43,3.37);
        band(6.93,.54,.76,1.51,.3,'#a9a699');
        band(6.92,1.78,.7,.072,.329,lead);
        return;
    }
    const count=k===3?6:4,step=w/count;
    for(let i=0;i<count;i++)officeWindow(f,(i+.5)*step,step*.607,i+(k===3?0:1));
    if(k===3){
        for (const i of [1,2,4]) compressor(f,i*step,H*(i===1?.514:.701));
        downpipe(f,w-.207,low,H-.18);
    } else downpipe(f,.32,low,H-.18);
}

function peachBay(f,c) {
    const {w,H,low,band,panel}=f,mid=w/2,trim=shadeRgb(c,.85);
    band(mid,low,w,H-low,.044,c);
    band(mid,low,w,.43-low,.102,'#9d826e');
    for(let i=0;i<17;i++)panel(mid,.57+i*(H-1.28)/16,w*.76,.024,.054,'#997361');
    for(const s of [-1,1])band(mid+s*w*.435,.43,w*.124,H-.73,.105,c);
    band(mid,H*.454,w,.086,.161,trim);
    band(mid,H*.454+.086,w,.042,.175,c);
    // Short horizontal ground light and dark upper timber casement, 43745–7.
    const y=H*.282;
    panel(mid,y,1.65,.718,.068,shadow);
    panel(mid,y+.025,1.52,.624,.074,'#a4acae');
    panel(mid,y+.078,1.425,.515,.085,glass[0]);
    const sill=H*.59;
    for(const s of [-1,1])for(let i=0;i<2;i++)
        band(mid+s*(.67+.061*i),sill+.41,.061,H*.29-.32,.138-.027*i,trim);
    band(mid,H*.88,1.52,.077,.142,trim);
    casing(f,mid,sill,1.16,H*.277,timber,glass[0]);
    for(let i=0;i<5;i++)band(w*(i+.5)/5,H-.48,w*.188,.219,.119,c);
    band(mid,H-.205,w,.197,.295,trim);
    band(mid,H-.05,w,.05,.338,c);
    downpipe(f,.15,low,H-.07);
}

function agedWing(f,k,c) {
    const {w,H,low,band,panel}=f,main=k===12;
    const count=main||k===10?2:5;
    const start=main?0:.24, step=(w-2*start)/count;
    band(w/2,low,w,H-low,.043,c);
    band(w/2,low,w,.595-low,.072,'#928170');
    for(let i=0;i<13;i++)panel(w/2,.76+i*(H-1.25)/12,w,.021,.053,'#94826b');
    for(let i=0;i<count;i++){
        const x=start+step*(i+.5);
        casing(f,x,H*.589,1.04,H*.263,timber,glass[(k+i)%5]);
        const door=i===0&&!main;
        casing(f,x,door ? .038:.772,1.09,H*.41-(door ? .038:.772),door?shadow:timber,door?'#52483e':glass[(k+i+1)%5]);
        if(!main && i%2){
            band(x,H*.562,1.42,.065,.393,iron);
            f.box(x,H*.69,1.4,.038,.393,.04,iron);
            for(let n=-4;n<=4;n++)panel(x+.151*n,H*.57,.024,H*.12,.397,iron);
        }
    }
    band(w/2,H-.268,w,.107,.193,shadeRgb(c,.79));
    band(w/2,H-.112,w,.112,.31,'#655849');
    if(k===9)compressor(f,w*.48,H*.487);
    if(main)downpipe(f,.132,low,H-.074);
}

function shopRow(f,c) {
    const {w,H,low,band,box,panel}=f;
    const mid=w/2,split=H*.47,stone=shadeRgb(c,.661);
    band(mid,low,w,H-low,.041,c);
    band(mid,low,w,split-low,.063,'#c2beb5');
    band(mid,low,w,.58-low,.091,'#897865');
    // Fanlights and individually moulded upper surrounds either side of
    // the balcony. Keep the transoms and reveals behind the relief.
    for(const [s,n] of [[-1,9],[1,8]]){
        const pitch=(mid-2.01)/n;
        for(let j=0;j<n;j++){
            const x=mid+s*(2.01+(j+.5)*pitch), door=j===0||j===n-2||s<0&&j===3;
            const y=door ? .018:.599;
            panel(x,y,pitch*.699,split-y-.294,.103,shadow);
            panel(x,y+.023,pitch*.638,split-y-.404,.116,door?'#644c3c':glass[(j+3)%5]);
            panel(x,split-.923,pitch*.654,.068,.128,ecru);
            const base=split+.255,l=pitch*.578,rise=H*.303;
            const frame=j<=2&&s<0?'#bfb7a6':j%4===2?'#653431':'#5c352c';
            casing(f,x,base,l,rise,frame,glass[(j+(s<0?1:0))%5]);
            const top=base+rise+.161;
            for(const side of [-1,1]){
                const t=x+side*(l/2+.133);
                band(t,base-.04,.137,rise+.266,.131,stone);
                for(let m=0;m<6;m++)panel(t,base+.059+.245*m,.073,.139,.146,c);
                band(t,top+.099,.168,.156,.231,stone);
            }
            band(x,top-.074,l+.42,.165,.138,stone);
            band(x,top+.122,l+.53,.072,.213,c);
            for(let i=-2;i<=2;i++)panel(x+.206*i,top-.036,.11,.083,.15,c);
            const at=x+s*pitch*.48;
            band(at,H-.429,.118,.385,.384,shadow);
        }
    }
    for(const [y,h,d,col] of [[split-.164,.102,.16,shadow],[split-.062,.142,.219,stone],[split+.08,.077,.254,c],
        [H-.288,.069,.193,stone],[H-.172,.103,.462,shadow],[H-.069,.069,.51,lead]])band(mid,y,w,h,d,col);
    for(const x of [.22,w*.189,mid-1.935,mid+1.947,w*.79,w-.18])downpipe(f,x,low,H-.176);
    // Photographs show a recessed, shadowed threshold. The OSM way is
    // continuous here, so it stays a closed entrance.
    band(mid,low,3.69,split-low,.123,shadow);
    for(const s of [-1,1])panel(mid+s*.793,0,1.552,split-.22,.138,'#352b26');
    casing(f,mid,split+.201,1.86,H*.309,timber,glass[4]);
    compressor(f,mid+1.36,H*.687);
    band(mid,split,3.95,.15,1.01,'#6d5039');
    box(mid,split+.872,3.98,.056,1.011,.07,iron);
    for(const s of [-1,1])box(mid+s*1.947,split+.866,.058,.057,1,.988,iron);
    for(let i=-10;i<=10;i++){
        const x=mid+.19*i;
        box(x,split+.147,.027,.734,1.001,.032,iron);
        f.line(x-.078,split+.37,x+.078,split+.638,.024,1.015,iron);
        f.line(x+.078,split+.37,x-.078,split+.638,.024,1.016,iron);
    }
}

// The courtyard opening is real. Keep the notch and give the iron leaves
// their own narrow, two-sided collision rather than filling the parcel.
function ironGate(mb,ring,y0,datum,top) {
    const f=streetFrame(mb,ring[9],ring[12],y0,datum,top);
    const {w,low,box,line,p}=f,mid=w/2;
    const arch=i=>2.14+.363*(1-(2*i-1)**2);
    for(let i=0;i<=24;i++) {
        const x=w*i/24;
        box(x,low,.035,arch(i/24)-low,-.097,.082,iron);
        if(i<24)line(x,arch(i/24),x+w/24,arch((i+1)/24),.064,-.074,iron);
    }
    for(const side of [-1,1]){
        const x=mid+side*w*.25;
        box(x,low,w*.495,1.494-low,-.12,.062,iron);
        for(let j=-5;j<=5;j++)box(x+w*j/24,low,.024,1.468-low,-.089,.041,'#35322f');
        box(x,1.48,w*.502,.057,-.083,.126,iron);
        for(let i=0;i<24;i++){
            const a=i*Math.PI/12,b=(i+1)*Math.PI/12,r=i%2 ? .186:.241;
            const s=i%2 ? .241:.186;
            line(x+Math.sin(a)*r,1.071+Math.cos(a)*r,x+Math.sin(b)*s,1.071+Math.cos(b)*s,.035,-.064,brass);
        }
        for(let j=0;j<6;j++){
            const a=Math.PI*j/3, b=a+Math.PI/3;
            const X=x+.094*Math.sin(a), Y=1.071+.094*Math.cos(a);
            line(X,Y,x+.094*Math.sin(b),1.071+.094*Math.cos(b),.03,-.052,brass);
            line(X,Y,x+.178*Math.sin(a),1.071+.178*Math.cos(a),.02,-.05,brass);
        }
        for(let j=1;j<=3;j++){
            const X=mid+side*(.09+.137*j),Y=1.89+.21*(3-j);
            line(mid+side*.047,1.491,X,Y,.023,-.055,brass);
            for(let t=0;t<7;t++){
                const curl=i=>[X+side*.107*(1-Math.cos(i*.76)),Y+.113*Math.sin(i*.76)];
                line(...curl(t),...curl(t+1),.021,-.052,brass);
            }
        }
    }
    return [[0,-.06],[w,-.06],[w,-.21],[0,-.21]].map(([x,d])=>{
        const [a,,b]=p(x,0,d);return [a,b];
    });
}

function arch(f,x,y,r,h,thickness,d,col) {
    const curve=i=>[x+r*Math.cos(i*Math.PI/12),y+h*Math.sin(i*Math.PI/12)];
    for(let i=0;i<12;i++)f.line(...curve(i),...curve(i+1),thickness,d,col);
}

function plaster(f,c) {
    const {w,H,low,band}=f,trim=shadeRgb(c,.77);
    band(w/2,low,w,H-low,.043,c);
    band(w/2,low,w,.656-low,.068,trim);
    band(w/2,.657,w,.083,.132,shadeRgb(c,.94));
    band(w/2,H-.178,w,.096,.243,trim);
    band(w/2,H-.082,w,.082,.318,lead);
}

// Red render, peach surrounds, two differently sized closed shutters. 62698.
function shutters(f,k,c) {
    plaster(f,c);
    const {w,H,band,panel}=f,apricot='#d89771';
    for(const [x,l] of [[w*.256,1.14],[w*.715,1.745]]) {
        panel(x,1.151,l,2.376,.081,'#533631');
        for(let j=1;j<=19;j++)panel(x,1.16+j*.118,l,.018,.098,'#392a2a');
        for(const s of [-1,1]){
            band(x+s*(l+.164)/2,1.084,.184,2.985,.128,apricot);
            band(x+s*(l+.19)/2,3.653,.229,.133,.192,apricot);
        }
        band(x,1.038,l+.616,.116,.218,apricot);
        band(x,3.514,l+.122,.55,.117,apricot);
        band(x,4.023,l+.616,.084,.187,apricot);
        arch(f,x,4.038,.343,.258,.124,.152,apricot);
        arch(f,x,3.773,l*.45,.125,.052,.129,'#ae6a46');
    }
    band(w/2,H-.551,w,.141,.195,shadeRgb(c,.639));
    for(let i=0;i<11;i++)band(w*(i+.5)/11,H-.377,.132,.205,.25,timber);
    downpipe(f,.285,f.low,H-.182);
}

// Three windows in a 1+2 grouping, staggered quoins at the corners, masks
// represented by relief bosses rather than the individual carved faces.
function quoins(f,k,c) {
    plaster(f,c);
    const {w,H,band}=f,trim=shadeRgb(c,1.16);
    for(const u of [.04,.341,.406,.96])for(let j=0;j<16;j++)
        band(w*u,.828+j*.295,j%2 ? .218:.314,.206,.134,trim);
    for(const u of [.185,.556,.804]){
        const x=w*u;
        band(x,1.069,1.245,.452,.071,shadeRgb(c,.674));
        band(x,1.116,1.126,.358,.098,shadeRgb(c,.889));
        band(x,1.171,.243,.235,.157,trim);
        casing(f,x,1.682,1.094,1.972,timber,glass[Math.round(5*u)]);
        arch(f,x,4.409,.367,.246,.082,.107,trim);
        band(x,4.098,.241,.359,.155,shadeRgb(c,.831));
        band(x,4.184,.316,.16,.173,trim);
    }
    downpipe(f,w*.368,f.low,H-.121);
    downpipe(f,w-.104,.74,H-.112);
}

function apartments(f,k,c) {
    plaster(f,c);
    const {w,H,band,panel,box}=f;
    const stone=shadeRgb(c,.79);
    for(let j=0;j<6;j++)panel(w/2,.79+j*.309,w,.026,.054,stone);
    for(let i=0;i<2;i++){
        const x=w*(i ? .741:.257);
        casing(f,x,1.74,1.933,1.3,timber,glass[i],.907);
        arch(f,x,2.97,1.01,.344,.098,.111,timber);
        for(let j=-6;j<=6;j++){
            const y=Math.sqrt(1-(j/6.55)**2)*.316;
            panel(x+.145*j,3.044,.15,y,.076,glass[i]);
            if(i)panel(x+.145*j,1.756,.036,1.244,.127,iron);
        }
    }
    compressor(f,w*.928,2.56);
    band(w/2,3.777,w-.14,.288,.682,stone);
    band(w*.258,4.065,w*.496,.696,.672,c);
    band(w*.737,4.065,w*.464,.648,.675,c);
    for(const base of [4.81,7.57]){
        const x=w*.254;
        box(x,base-.051,w*.479,2.545,.395,.412,c);
        panel(x,base+.162,2.382,1.754,.407,timber);
        panel(x,base+.235,2.23,1.61,.419,base>6?glass[3]:glass[1]);
        panel(x,base+1.44,2.336,.084,.441,timber);
        for(const side of [-1,1])panel(x+.731*side,base+.231,.076,1.639,.444,timber);
        for(let j=-1;j<=1;j++)casing(f,w*.728+j*1.093,base,.893,1.891,timber,glass[3+j]);
        band(w*.73,base+2.107,w*.416,.156,.286,stone);
    }
    band(w*.742,7.411,w*.445,.153,.82,stone);
    for(let j=0;j<6;j++)box(w*.742,7.614+j*.117,w*.444,.035,.826,.05,iron);
    for(let j=-2;j<=2;j++)box(w*(.742+.108*j),7.556,.043,.721,.844,.047,iron);
    band(w/2,H-.326,w,.13,.527,stone);
    downpipe(f,w-.146,f.low,H-.203);
}

// Fetițelor 24. Two runs of horizontal windows at the turn and exposed
// cooling units. The separate low garage beyond the corner isn't a third bay.
function corner(f,k,c) {
    plaster(f,c);
    const {w,band,panel}=f,n=k===0?3:1;
    band(w/2,2.447,w,.072,.128,shadeRgb(c,.79));
    for(let i=0;i<n;i++){
        const x=w*(i+.5)/n,l=w/n*.856,door=k===0&&i===1;
        panel(x,3.198,l,1.323,.068,shadow);
        panel(x,3.206,l-.07,1.193,.084,ecru);
        for(let j=0;j<4;j++)panel(x+(j-1.5)*(l-.09)/4,3.276,(l-.09)/4-.055,1.059,.098,glass[(i+j)%4]);
        casing(f,x,door ? .19:.907,1.543,door?2.04:1.152,ecru,glass[i]);
    }
    if(k===0)compressor(f,w*.214,2.505);
}

export function yardElevation(mb,id,ring,k,y0,datum,top,col) {
    const a=ring[k], b=ring[(k+1)%ring.length];
    const f=east[id]?.reverse ? streetFrame(mb,b,a,y0,datum,top) : streetFrame(mb,a,b,y0,datum,top);
    if(east[id])return east[id].draw(f,k,col);
    if(id===OFFICE) office(f,k,col);
    else if(id===ROW) shopRow(f,col);
    else if(k===8) peachBay(f,col);
    else agedWing(f,k,k===12?rgb('#c6b699'):rgb('#b4a997'));
    if(id===COURT&&k===8)return ironGate(mb,ring,y0,datum,top);
}

export function fullYardWall(bands,bottom,top) {
    if(!bands)return true;
    if(bands.length!==1)return false;
    const band=bands[0];
    const [l,r,a,b]=Array.isArray(band)?band:[band.t0,band.t1,band.y0,band.y1];
    return l===0&&r===1&&Math.abs(a-bottom)<.001&&Math.abs(b-top)<.001;
}

export function yardFitsWalls(site,bands,bottom,top,datum) {
    if(!site||bottom-datum>.19)return false;
    if(site.draw ? Math.abs(top-datum-site.eaves)>.001 : top-datum<5.1||top-datum>6.1)return false;
    for(let j=0;j<site.points.length-1;j++){
        if(bands && !fullYardWall(bands[site.start+j]||[],bottom,top))return false;
    }
    return true;
}

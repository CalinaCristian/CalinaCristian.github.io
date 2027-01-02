// Dacia 23, second building (see research/dacia-court.md).
import {streetFrame} from './mosilor-yard.js';
import {shadeRgb} from './geobuild.js';

const footprint=[[303.2394,134.4142],[302.6831,146.672],[301.8964,146.6387],
    [301.7374,150.0727],[308.6115,150.3949],[309.3347,134.692]];
const iron='#353536', ash='#666864', white='#e3dfd7';

// Blind south fire wall. The two broad repairs cross a horizontal pour
// joint, and there is a narrow dark run below the coping to the right.
function south({low,w,H,p,quad,panel,box},col){
    panel(w/2,low,w,H-low,0,col);
    const cement=shadeRgb(col,.43),patch=shadeRgb(col,.65);
    function repair(y,top,strips,c){
        for(let i=1;i<strips.length;i++){
            const [s,l,r]=strips[i-1],[t,u,v]=strips[i];
            const a=y+(top-y)*s,b=y+(top-y)*t;
            quad(p(l,a,.014),p(r,a,.014),p(v,b,.014),p(u,b,.014),c);
        }
    }
    repair(low,H,[[0,2.63,4.15],[.47,2.58,4.07],[.51,2.4,4.22],
        [.6,2.39,4.12],[.62,2.12,4.11],[.67,2.42,4.12],[.83,2.24,3.91],[1,2.3,4]],cement);
    repair(low,3.44,[[0,.05,1.48],[.37,0,1.44],[.56,.19,1.42],[.68,.25,1.65],[1,.21,1.27]],patch);
    repair(3.81,H,[[0,5.66,5.73],[.26,5.57,5.76],[.83,5.38,5.77],[1,5.36,5.75]],cement);
    panel(w/2,3.404,w,.044,.032,ash);
    for(const [x,y,l] of [[.77,3.84,.55],[1.7,5.19,.12],[2.47,4.45,.2],[4.43,2.98,.64],[4.58,2.61,.59]])
        panel(x,y,l,.067,.029,patch);
    box(w-.125,low,.105,H-low-.116,.112,.12,'#423f3b');
}

// Keep the facade plane open around the inset sashes and service bay.
function inset(f,x,l,y,top,col,panes,d=.17){
    const {p,panel,surface,box,low,H}=f,a=x-l/2,b=x+l/2;
    if(y>low)panel(x,low,l,y-low,0,col);
    panel(x,top,l,H-top,0,col);
    for(const u of [a,b])surface(p(u,y,0),p(u,y,-d),p(u,top,-d),p(u,top,0),col,u===a?1:-1,0,0);
    for(const v of [y,top])surface(p(a,v,0),p(a,v,-d),p(b,v,-d),p(b,v,0),ash,0,v===y?1:-1,0);
    if(!panes)return;
    panel(x,y,l,top-y,-d,white);
    for(let i=0;i<panes;i++)panel(a+(i+.5)*l/panes,y+.064,l/panes-.069,top-y-.128,-d+.024,'#474e53');
    box(x,y-.046,l+.14,.068,.068,d+.078,ash);
}

function west(f,col,k){
    const x=k===0?7.6:2.21,w=k===0?1.42:1.09;
    f.panel((x-w/2)/2,f.low,x-w/2,f.H-f.low,0,col);
    inset(f,x,w,4.04,5.18,col,2);
    f.panel((x+w/2+f.w)/2,f.low,f.w-x-w/2,f.H-f.low,0,col);
    f.panel(f.w/2,3.412,f.w,.085,.022,ash);
    if(k===2)f.box(f.w/2,3.305,f.w,.109,.164,.188,iron);
}

// A cycle resting against the wall beside the workshop door in ARCEN 22336.
// Keep it against the sill line so there is no free-standing road obstacle.
function workshopBike({line,box,low},x) {
    const y=low+.338;
    for(const a of [x-.54,x+.54]){
        for(let i=0;i<16;i++){
            const t=i*Math.PI/8, u=(i+1)*Math.PI/8;
            const b=a+.317*Math.cos(t),c=y+.317*Math.sin(t);
            line(b,c,a+.317*Math.cos(u),y+.317*Math.sin(u),.041,.126,iron);
            if(i%2===0)line(a,y,b,c,.011,.113,ash);
        }
        box(a,y-.031,.062,.062,.139,.059,iron);
    }
    for(const [u,v,r,s] of [[-.54,0,-.06,-.047],[-.54,0,-.18,.391],
        [-.06,-.047,-.22,.545],[-.18,.391,.36,.417],[-.06,-.047,.36,.417],[.54,0,.321,.566]])
        line(x+u,y+v,x+r,y+s,.039,.137,'#286567');
    box(x-.242,y+.534,.21,.05,.16,.114,iron);
    box(x+.34,y+.547,.142,.037,.16,.138,iron);
}

function court(f){
    const {box,panel,w,H,low}=f;
    // Upper window and roll-up opening share the same span. Local y
    // here is the height above grade, including the plinth.
    const x=w-3.48,l=4.46;
    const door=x-l/2-1.18;
    panel((door-.497)/2,low,door-.497,H-low,0,white);
    inset(f,door,.994,low,2.95,white,0,.19);
    panel(door,low,.994,2.95-low,-.19,'#28292a');
    panel(door,.38,.812,2.47,-.16,'#474e53');
    box(door+.32,1.08,.044,.31,-.078,.104,ash);
    panel(x-l/2-.3415,low,.683,H-low,0,white);
    workshopBike(f,door-1.6);
    inset({...f,H:3.49},x,l,low,3.02,white,0,2.55);
    inset({...f,low:3.49},x,l,4.27,5.64,white,6);
    panel((x+l/2+w)/2,low,w-x-l/2,H-low,0,white);
    box(x,2.94,l+.44,.154,.135,.173,iron);
    panel(w-.4,low,.8,3.27,.027,iron);
    for(let y=.5;y<=3.27;y+=.46)f.line(w-.795,y,w-.04,y-.218,.173,.045,white);
    const wood='#99532d';
    panel(x,low,l,3.02-low,-2.55,'#94634a');
    panel(x,1.17,l-.3,1.07,-2.51,'#56382a');
    for(const y of [1.22,1.78]){
        box(x,y,l-.27,.067,-2.3,.24,wood);
        for(let j=-7;j<=7;j++){
            const tone=j%3?'#cca571':'#344039',h=.218+(j%3)*.031;
            panel(x+j*.27,y+.067,.093,h,-2.354,tone);
            panel(x+j*.27,y+.067+h,.045,.104,-2.354,tone);
        }
    }
    box(x+.17,low,3.5,.92,-1.34,.56,'#673d2d');
    box(x+.17,low+.92,3.61,.068,-1.258,.722,'#d29659');
    for(const dx of [-1.37,-.5,.44,1.27]){
        box(x+dx,2.45,.036,.57,-1,.036,iron);
        box(x+dx,2.39,.184,.093,-.933,.177,'#ffdd9b');
    }
    // Tall worktop tucked inside the shutter. Nothing obstructs the
    // path and the original building collider remains on the footprint.
    box(x+.8,low+1.03,1.8,.066,-.08,.55,wood);
    for(const dx of [.02,1.58])for(const d of [-.13,-.52])
        box(x+dx,low,.058,1.03,d,.055,iron);
}

export function daciaCourtWall(mb,b,k,col,y0,h){
    if (b.sourceId!=='w1476650480'||!Number.isInteger(k)||k<0||k>=6||!b.reviewedHeight||
        b.sourceColour||b.assembly||b.passages?.length||b.holes?.length||b.overlapCut||b.minH>0||
        y0!==.18||Math.abs(h-6.6)>.001||b.roofProfile?.shape!=='flat'||b.ring?.length!==6||
        !footprint.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.01))return false;
    const f=streetFrame(mb,b.ring[k],b.ring[(k+1)%6],y0,0,h);
    if(k===3)south(f,col);
    else if(k===4)court(f);
    else if(k===0||k===2)west(f,col,k);
    else f.panel(f.w/2,y0,f.w,h-y0,0,col);
    f.band(f.w/2,h-.124,f.w,.124,.082,iron);
    return true;
}

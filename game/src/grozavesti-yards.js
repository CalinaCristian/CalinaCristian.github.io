// Street elevations tied to the packed rings. See research/grozavesti-yards.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { carolSide } from './grozavesti-carol.js';
import { matchesCarolMain } from './building-review-grozavesti.js';

const forms = {
    w80036986:   [8,111.8271,  3.0117, 7, 9.55, 36.77],
    w256807103:  [5,276.468, -847.3815,0,12.3,  38.2],
    w1558940801: [4,299.6917,-806.196,2,3.65,9.02],
    w553088730:  [7,-76.9755,-440.3272,3, 8.05, 63.88],
    w553088724:  [4,-90.0021,-438.2713,1, 8.15, 13.19],
    w553088722:  [9, -2.0903,-457.2526,5,18.8,   7.92],
    w1331434735: [4,240.9964,-749.3631,0,15,     9.3,12],
    w170952560:  [6,-9.2275,708.8555,0,6.65,22.10],
    w170952566:  [4,-91.2897,710.6336,2,5.9,11.06],
    w170952568:  [4,-144.7155,711.5671,2,5.9,10.63],
};
const chalk=rgb('#eee8d6'), brick=rgb('#984942'), sill=rgb('#8b8175');
const glass=rgb('#465363'), dark=rgb('#272930'), frame=rgb('#454347');
const colours=['#a14657','#b99b45','#345477','#744578'].map(c=>rgb(c));

export function emitYardWall(b,k,mb,detail,face,wall,facade) {
    if (carolSide(b,k,mb,detail,face,wall,facade)) return true;
    if (b.sourceId==='w80036986' && (!matchesCarolMain(b) || b.h!==14.95 || b.roofProfile?.shape!=='mansard')) return false;
    const spec=forms[b.sourceId];
    if (!spec || !b.reviewedHeight || b.overlapCut || b.assembly || b.passages?.length ||
        b.holes?.length || b.sourceColour || b.sourceRoofColour) return false;
    const [count,x,z,front,top,length,base=0]=spec, a=b.ring[front], end=b.ring[(front+1)%count];
    const {ax,az,bx,bz,nx,nz,L,h,y0}=face;
    if (b.ring.length!==count || Math.hypot(a[0]-x,a[1]-z)>.1 ||
        Math.abs(Math.hypot(end[0]-x,end[1]-z)-length)>.1 ||
        Math.abs(h-top)>.01 || (b.minH||0)!==base || Math.abs(y0-(base||.18))>.01) return false;
    const link=b.sourceId==='w1331434735', club=b.sourceId==='w553088730';
    const shed=b.sourceId==='w1558940801';
    if (k!==front && !link && !club && !shed) return false;
    const {panel,box,pane,ribbon}=facade(mb,detail,b,k,face);
    mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall,0,L/5,0,(h-y0)/5,TILE.plain+16*6);
    if (b.sourceId==='w170952566'||b.sourceId==='w170952568') {
        const m=L/2;
        panel(0,L,.18,1.56,.046,shadeRgb(sill,.68));
        panel(m-.52,m+.52,.35,1.37,.093,dark);
        box(0,L,1.55,1.77,.22,sill,mb);
        box(0,L,5.49,5.82,.18,sill,mb);
        panel(m-1.19,m+1.19,2.48,4.83,.055,sill);
        ribbon(m-1,m+1,2.58,4.72,b.sourceId==='w170952568'?2:1,.089);
        box(m-1.23,m+1.23,2.33,2.55,.16,chalk);
        return true;
    }
    if (b.sourceId==='w170952560') {
        // Gate house. The low service wing on the left has a white personnel door.
        box(0,L,2.79,2.99,.2,sill,mb);
        box(0,L,6.22,6.5,.19,brick,mb);
        panel(.89,2.63,.18,2.52,.08,chalk);
        panel(4.51,7.66,.18,2.55,.083,rgb('#3c637b'));
        for (const s of [1.78,4.81,6.9,10.56,15.8,20.14]) {
            panel(s-.98,s+.98,3.59,5.74,.068,brick);
            ribbon(s-.82,s+.82,3.8,5.55,2,.093);
            box(s-1.06,s+1.06,3.48,3.68,.19,chalk);
        }
        for (const s of [9,13.21,18.16,21.73]) {
            for (let j=0;j<5;j++) panel(s-.22,s+.22,3.23+.61*j,3.47+.61*j,.077,brick);
        }
        return true;
    }
    if (shed) {
        box(0,L,.16,.54,.054,sill);
        if (k===1 || k===3) box(0,L,h-.17,h,.24,brick,mb);
        if (k===2) {
            panel(1.94,4.43,.18,2.97,.075,frame);
            panel(2.1,4.29,.18,2.81,.12,rgb('#6c493b'));
            box(1.82,4.55,2.99,3.14,.2,brick);
        }
        return true;
    }

    // A triangle fan for the arched lights on the school, the police arcade and the tower link.
    function fan(s,y,r,d,col,full=false) {
        const count=full?16:8, p=(u,v)=>[ax+(bx-ax)*u/L+nx*d,v,az+(bz-az)*u/L+nz*d];
        const mid=p(s,y);
        let last=p(s+r,y);
        for(let j=1;j<=count;j++) {
            const t=Math.PI*j/8, next=p(s+r*Math.cos(t),y+r*Math.sin(t));
            mb.face3(mid,last,next,col,[nx,0,nz]);
            last=next;
        }
    }
    if (link) {
        // Preserve the open 12 m clearance. The slim collar meets the narrower shaft
        // below the tower's overhanging drum, whose projection defines the OSM ring.
        if (k===3) box(.07,L-.07,y0+.04,h-.04,1.72,wall,mb);
        if (k===0 || k===2) {
            panel(0,L,y0,y0+.24,.055,frame);
            panel(0,L,h-.26,h-.18,.055,frame);
            for(let j=1;j<8;j++) panel(j*L/8-.014,j*L/8+.014,y0+.24,h-.26,.04,shadeRgb(wall,.65));
            for(let j=0;j<4;j++){
                const s=(j+.5)*L/4;
                fan(s,13.65,.52,.085,frame,true);
                fan(s,13.65,.454,.114,colours[k===0?3-j:j],true);
            }
        }
        return true;
    }
    if (club) {
        // Dark screened hall. Blank service returns, continuous rail and open soffit.
        const charcoal=shadeRgb(wall,.53);
        box(0,L,h-.23,h,.27,dark,mb);
        panel(0,L,h-1.12,h-.23,.042,dark);
        if (k!==3 && k!==4) return true;
        const bays=k===3?25:4;
        panel(0,L,.15,4,.05,frame);
        panel(0,L,4.3,h-1.13,.041,charcoal);
        box(0,L,3.98,4.28,.19,dark,mb);
        for(let i=0;i<bays;i++) {
            const l=i*L/bays,r=(i+1)*L/bays;
            panel(l+.023,r-.023,.22,3.96,.078,k===3&&i===15?chalk:shadeRgb(frame,i%2?.81:.72));
            panel(l+.025,r-.025,4.33,h-1.17,.076,shadeRgb(wall,.77));
            if (i%4===0) box(l,l+.16,.16,h-.34,.14,dark);
        }
        return true;
    }
    if (b.sourceId==='w553088722' || b.sourceId==='w553088724') {
        const blue=b.sourceId==='w553088722', low=blue?4.5:.18, bays=blue?10:6;
        const mullion=blue?chalk:wall, tint=blue?rgb('#568baa'):rgb('#63747d');
        panel(0,L,low,h,.08,tint);
        for(let i=0;i<bays;i++) {
            const l=i*L/bays,r=(i+1)*L/bays;
            panel(l+.01,r-.01,low,h,.104,shadeRgb(tint,1-.08*(i%3)));
            box(l,l+.075,low,h,.15,mullion);
        }
        box(L-.075,L,low,h,.15,mullion);
        const rows=blue?9:2;
        for(let j=0;j<=rows;j++) {
            const y=low+.18+(h-low-.18)*j/rows;
            panel(0,L,y-(blue?.065:.18),y,.17,mullion);
        }
        if (blue) {
            panel(0,L,0,low,.04,sill);
            ribbon(0,4.4,.52,4.24,4,.084);
            pane(5.4,6.83,.93,3.64,.082);
            for(let j=0;j<5;j++) box(5,7.22,.18*j,.18*(j+1),1.34-.24*j,chalk,mb);
            box(0,L,4.24,low,.64,chalk,mb);
        }
        return true;
    }
    if (b.sourceId==='w80036986') {
        const m=L/2;
        box(0,m-1.52,0,.78,.11,sill,mb);
        box(m+1.52,L,0,.78,.11,sill,mb);
        box(m-1.55,m+1.55,0,.23,.39,sill,mb);
        box(0,L,4.21,4.48,.21,chalk,mb);
        box(0,L,h-.34,h,.23,chalk,mb);
        for (const side of [1,-1]) {
            const fromEnd=u=>side===1?u:L-u;
            for(const u of [.34,6.57,15.87]){
                const s=fromEnd(u);
                box(s-.22,s+.22,.8,h-.34,.17,chalk,mb);
                if (u>1) box(s-.04,s+.04,.4,h-.34,.29,brick);
            }
            for (const u of [2.16,4.47,8.62,11.2,13.78,17.55]) {
                const s=fromEnd(u),blind=u<6,entry=u>15,r=entry?.47:.75;
                panel(s-r-.18,s+r+.18,5.02,7.26,.058,chalk);
                fan(s,7.26,r+.18,.058,chalk);
                fan(s,7.26,r,.087,blind?wall:glass);
                panel(s-r,s+r,5.22,7.26,.087,blind?wall:glass);
                if(blind) continue;
                panel(s-.045,s+.045,5.22,7.26+r,.126,chalk);
                panel(s-r,s+r,6.8,6.9,.126,chalk);
                if (!entry) panel(s-r-.15,s+r+.15,.85,3.9,.065,chalk);
                const bottom=entry?.29:1.16;
                panel(s-r,s+r,bottom,3.68,.10,glass);
                for (const d of [-r/3,r/3]) panel(s+d-.035,s+d+.035,bottom,3.68,.143,chalk);
                panel(s-r,s+r,3.02,3.1,.143,chalk);
                if (entry) {
                    panel(s-r,s+r,bottom,.92,.123,chalk);
                    box(s+side*.32-.02,s+side*.32+.02,1,1.4,.19,frame);
                }
                if(!entry) box(s-r-.18,s+r+.18,.91,1.13,.17,chalk);
            }
            for (const u of [9.86,12.49]) {
                const s=fromEnd(u);
                box(s-.43,s+.43,6.36,6.94,.48,sill);
                panel(s-.38,s+.38,6.41,6.89,.49,chalk);
                panel(s-.28,s+.28,6.48,6.82,.51,frame);
            }
        }
        panel(m-1.52,m+1.52,.18,3.95,.058,chalk);
        panel(1.19,4.55,1.94,3.96,.044,chalk);
        panel(1.38,4.36,2.12,3.78,.069,wall);
        box(1.91,3.84,2.45,3.5,.105,frame);
        box(m-1.83,m+1.83,4.47,4.57,.52,frame,mb);
        // Folded flags at either side of the doorway in the January view.
        for (const side of [-1,1]) {
            const x=m+side*.81;
            box(x-.02,x+.02,4,4.045,.67,frame);
            const stripes=side>0?[rgb('#304f85')]:[rgb('#254d94'),rgb('#e9be45'),rgb('#af423c')];
            for (const [i,col] of stripes.entries()) {
                const y=4-i*1.15/stripes.length;
                panel(x-.22,x+.22,y-1.15/stripes.length,y,.65,col);
            }
        }
    } else {
        box(0,L,0,.78,.11,sill,mb);
        box(0,L,h-.26,h,.28,brick,mb);
        for(const u of [4.9,14.5,17.6,21.6,24.7,34.2]) box(u,u+.11,.8,h-.3,.14,brick);
        for(const s of [1.7,4,6.85,9.64,12.43,15.95,19.62,23,26.15,28.94,31.73,35,37]) {
            const entry=s===19.62, arcade=s>=6.85&&s<=12.43||s>=26.15&&s<=31.73, r=arcade?1.15:.7;
            if(entry) {
                pane(s-1.13,s+1.13,.08,3.46,.142);
                box(s-1.57,s+1.57,3.46,3.75,.93,brick,mb);
            } else {
                fan(s,3.24,r+.22,.07,brick);
                const inset=arcade?shadeRgb(sill,.5):glass;
                fan(s,3.24,r,.105,inset);
                panel(s-r,s+r,1.59,3.24,.105,inset);
                if(!arcade) panel(s-.043,s+.043,1.59,3.24,.155,chalk);
                else {
                    box(s-r-.13,s-r+.06,1.48,3.32,.24,sill);
                    box(s-r-.23,s-r+.16,3.21,3.48,.29,chalk);
                }
                box(s-r-.09,s+r+.09,1.44,1.58,.2,brick);
                if (!arcade) panel(s-.48,s+.48,.93,1.23,.06,dark);
            }
            for (const y of [5.68,9.03]) {
                panel(s-.81,s+.81,y-.12,y+1.96,.06,brick);
                pane(s-.61,s+.61,y+.06,y+1.77,.11);
                box(s-.8,s+.8,y-.12,y,.15,chalk);
            }
        }
        box(5.25,14.04,4.96,5.22,.48,brick,mb);
        box(24.81,33.46,4.96,5.22,.48,brick,mb);
    }
    return true;
}

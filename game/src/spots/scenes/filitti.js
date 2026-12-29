// Street elevations from ARCEN 15231/15232. Keep the surveyed volumes,
// their roof mesh and all collisions in the shared source builder.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';

const dark='#252931', glass=['#52637a','#70859d','#536378','#87929d'], zinc='#c1cdd6';
const sill='#baa88e', shadow='#594a40', stone='#826e5b';
const hotel='w1456412451', flats='w1456412453';
const lobby='n7613023119', restaurant='n7613023117';

// Reject stale edge numbers when a new footprint, occupant or floor count arrives.
export function prepareFilitti(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const rows=[];
    for(const [id,pin,n,points] of [
        [hotel,15231,14,[[0,-175.2,94.9],[13,-183,93],[12,-183.3,94.1],[11,-189.3,92.5],[10,-189.4,93],[9,-195.4,91.6]]],
        [flats,15232,18,[[17,-159,99.4],[0,-175.2,94.9]]]
    ]) {
        const b=ctx.data.buildings.find(v=>v.id===id);
        if(b?.inventoryPin!==pin || ctx.skipBuildings.has(id) || b.poly.length!==n ||
            b.estimatedHeight!==(id===hotel?25:22) || b.reviewedFloors!==(id===hotel?8:6) ||
            points.some(([i,x,z])=>b.poly[i][0]!==x || b.poly[i][1]!==z))continue;
        if(id===hotel && (!ctx.data.pois.some(p=>p.id===restaurant && p.amenity==='restaurant') ||
            !ctx.data.pois.some(p=>p.id===lobby && p.tourism==='hotel')))continue;
        rows.push(b);
    }
    if(!rows.length)return;
    return { ids:rows.map(b=>b.id), finish(signs) {
        const batch=new GeoBatch();
        for(const b of rows) {
            const {datum,bottom,profile}=sourceRecord(b,0,ctx.ground);
            const face=(a,c)=>streetWall(batch,b.poly[a],b.poly[c],datum,true);
            const colour=spotWallColour(b);
            if(b.id===hotel)hotelFront(ctx,batch,face,profile.eavesM,bottom-datum,colour,signs);
            else apartments(batch,face(17,0),profile.eavesM,bottom-datum,colour);
        }
        ctx.add(batch.build('filitti',{matOverrides:{'pp-shop':shopPaneMaterial()}}));
    }};
}

function windowBay(f,x,y,w,h,n,seed,metal=false) {
    const trim=metal?dark:'#d3c8b0';
    f.panel(x,y,w,h,.118,dark);
    f.panel(x,y+.065,w-.155,h-.19,.13,trim);
    const width=(w-.24)/n;
    for(let i=0;i<n;i++)
        f.panel(x+width*(i-(n-1)/2),y+.113,width-.05,h-.29,.142,glass[(seed+i)&3]);
    f.box(x,y-.051,w+.09,.082,.227,.156,metal?dark:sill);
}

function hotelFront(ctx,batch,face,top,lo,colour,signs) {
    const lobbyH=3.61, row=(top-lobbyH)/7;
    // Flush eastern panels, deep central reveal, ribbed black western wall.
    for(const [i,a,b] of [[0,0,13],[1,13,12],[2,12,11],[3,11,10],[4,10,9]]) {
        const f=face(a,b), w=f.span;
        f.box(w/2,lo,w,top-lo,.096,.143,i===4?dark:i===2?zinc:colour);
        if(i===1||i===3)continue;
        if(i===4) {
            for(let k=0;k<Math.floor(top/.127);k++)
                f.panel(w/2,k*.127,w,.03,.114,'#414854');
            f.box(w/2,-.06,2.3,2.78,.165,.12,'#17181d');
            for(const side of [-1,1]){
                f.panel(w/2+side*.524,.11,.968,2.38,.184,side<0?'#39404b':'#555456');
                f.box(w/2+side*.121,.9,.052,.76,.282,.107,'#c0b899');
            }
            f.box(w/2,.006,2.58,.103,.374,.331,'#76797a');
            const [x,z]=f.point(w/2,.191);
            const existing=signs.findIndex(s=>s.source===lobby);
            if(existing>=0)signs.splice(existing,1);
            signs.unshift({x,z,y:f.base+3.49,yaw:f.yaw,w:3.7,h:1.32,source:lobby,
                text:'filitti',sub:'H O T E L',font:q=>'700 '+q+'px Arial, sans-serif',
                bg:dark,fg:'#eeeef0',border:false});
            continue;
        }
        // The bay to the left of the entrance steps back by a metre.
        // Its broad paired panes sit beside a single alternating slit.
        if(i===0)f.panel(1.31,lobbyH,2.62,top-lobbyH,.104,zinc);
        for(let k=1;k<6;k++)f.panel(w*k/6,lobbyH,.019,top-lobbyH,.108,'#5f6a76');
        for(let k=0;k<7;k++) {
            const y=lobbyH+row*k;
            f.panel(w/2,y,w,.026,.109,'#4e5760');
            if(i===2) {
                if(k===6) {
                    windowBay(f,w/2,y+.21,w-.18,row-.39,7,k,true);
                    f.box(w/2,top-.14,w,.14,.48,.447,dark);
                }else{
                    windowBay(f,1.91,y+.26,3.14,row-.66,2,k+1,true);
                    windowBay(f,4.87,y+.26,k%2?1.27:.66,row-.66,1,k,true);
                }
            }else{
                if(k===6)windowBay(f,1.31,y+.21,2.54,row-.39,3,k,true);
                else for(const x of [.75,1.92])windowBay(f,x,y+.26,.58,row-.66,1,k,true);
                const narrow=k%3===1;
                windowBay(f,narrow?4.04:4.66,y+.26,narrow?.72:1.71,row-.66,1,k,true);
                windowBay(f,narrow?5.97:6.7,y+.26,narrow?1.59:.74,row-.66,1,k+1,true);
            }
        }
        f.box(w/2,-.12,w,.31,.178,.16,'#787b7d');
        // Mapped restaurant at the east end. Install the shared physical
        // interior bays in place of the continuous row of generic shops.
        const count=i===0?3:2, width=(w-.72)/count;
        f.box(w/2,.19,w-.57,3.09,.147,.108,dark);
        for(let j=0;j<count;j++) {
            const u=.36+width*(j+.5),[x,z]=f.point(u,.173);
            shopPane(ctx,batch,x,f.base+.227,z,f.yaw,width-.102,2.39,6);
            f.panel(u,2.709,width-.102,.446,.179,'#484d55');
            f.box(u,.19,.061,2.49,.21,.075,dark);
        }
    }
}

function apartments(batch,f,top,lo,colour) {
    const w=f.span, mid=w*.5, ground=3.94, step=(top-ground)/5;
    f.box(mid,lo,w,top-lo,.095,.148,colour);
    for(let j=0;j<13;j++)f.panel(mid,.12+j*.508,w,.036,.113,stone);
    for(const side of [-1,1]) {
        const u=mid+side*6.01;
        f.box(u,.076,3.24,3.24,.154,.11,side<0?'#986048':shadow);
        for(const dx of [-.74,.74])f.panel(u+dx,.41,1.4,2.22,.18,'#55504a');
        f.panel(u,2.75,2.896,.44,.18,'#3e3934');
        for(let k=-6;k<=6;k++)f.panel(u+k*.218,.41,.033,2.22,.197,dark);
        for(let j=0;j<5;j++){
            const y=ground+j*step;
            windowBay(f,u,y+.64,2.71,step-.99,3,j);
            f.box(u,y-.059,3.97,.118,.205,.152,sill);
        }
        f.box(u,top-.336,4.24,.238,.49,.431,stone);
        f.box(mid+side*7.96,ground,.35,top-ground,.246,.186,sill);
    }
    f.box(mid,.02,2.06,3.47,.166,.1,shadow);
    f.panel(mid,.19,1.81,3.14,.18,'#2e2420');
    f.box(mid-.61,.92,.05,.31,.265,.09,sill);
    f.box(mid,0,2.22,.131,.397,.34,'#afaba2');
    for(const side of [-1,1]){
        const u=mid+side*2.74;
        f.panel(u,.04,2.54,3.31,.15,side<0?'#af684a':shadow);
        f.panel(u,.49,2.29,2.31,.17,'#5c5b55');
        for(let i=-5;i<=5;i++)f.panel(u+.203*i,.49,.028,2.31,.194,dark);
    }
    // The projecting bay wraps the upper storeys only. Close its soffit
    // over the door with the same polygon the three elevations follow.
    const vertices=[[-4.19,.05],[-2.71,1.12],[2.71,1.12],[4.19,.05]].map(([x,d])=>f.point(mid+x,d));
    batch.prism(vertices,f.base+ground-.46,f.base+top,colour,'paint',{bottom:true});
    for(let k=0;k<3;k++){
        const r=streetWall(batch,vertices[k],vertices[k+1],f.base,true);
        const c=r.span/2;
        for(const y of [ground-.41,ground+.05,ground+step,top-step-.12,top-.23])
            r.box(c,y,r.span+.108,.135,.249,.26,sill);
        for(let j=0;j<5;j++){
            const y=ground+step*j;
            if(k!==1)windowBay(r,c,y+.59,r.span-.18,step-.87,2,j+k);
            else if(j===0||j===4)windowBay(r,c,y+.59,r.span-.41,step-1.04,5,j+1);
            else{
                for(const dx of [-2.11,2.11])windowBay(r,c+dx,y+.59,1.05,step-.87,1,j);
                if(j===3)for(const dx of [-.64,0,.64])windowBay(r,c+dx,y+1.08,.415,1.46,1,j);
            }
        }
        if(k===1){
            const base=ground+step;
            r.box(c,base+.19,2.98,step*2.87,.103,.117,stone);
            r.panel(c,base+.44,1.83,step*1.93,.142,'#6c5b4f');
            r.box(c,base+step*2.16,2.18,.16,.314,.33,sill);
            for(const s of [-1,1]){
                r.box(c+s*1.04,base+.21,.19,step*2.92,.331,.36,'#aa9175');
                r.box(c+s*1.39,base+.13,.267,step*2.96,.4,.415,sill);
                for(const x of [.41,1.24])r.box(c+s*x,top-step-.07,.272,step+.36,.336,.36,sill);
            }
        }else{
            const y=top-1.49*step;
            r.box(c,y,.884,.558,.445,.45,'#cbc7bc');
            r.panel(c-.14,y+.062,.444,.43,.456,'#756f62');
            for(let j=0;j<5;j++)r.panel(c-.14,y+.103+j*.074,.446,.021,.469,'#c4c1b5');
        }
    }
}

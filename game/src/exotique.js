// Unirii 32. The complete dining room is shared by all the windows.
// See research/exotique.md for the observed details and fitted layout.
import * as THREE from '../vendor/three.module.min.js';
import { prep, rgb, shadeRgb, ROOM_FILL, ROOM_LAMP } from './geobuild.js';
import { roofFromFaces } from './dinamo-north.js';

const plan=[[-330.9762,364.0573],[-309.7035,365.5798],[-310.1963,372.7923],
    [-311.4523,374.3148],[-313.2092,375.5928],[-315.602,375.9818],[-331.7632,375.0149]];
const bronze=rgb('#a28048'), charcoal=rgb('#242321'), timber=rgb('#755036');
const velvet=rgb('#234632'), stone=rgb('#e2d5c0'), greenTile=rgb('#33674c'), shade=rgb('#152c24');
const down=[0,-1,0];

// Interpolate planks between the boulevard edge and the broken line along
// the river. Split at every change of direction to retain the small bevels.
function flooring(mb,r,tables) {
    const [ax,az]=r[0],[bx,bz]=r[1], length=Math.hypot(bx-ax,bz-az);
    const dx=(bx-ax)/length,dz=(bz-az)/length;
    const contour=r.slice(2).reverse().map(([x,z])=>[(x-ax)*dx+(z-az)*dz,(z-az)*dx-(x-ax)*dz]);
    const cols=32, start=contour[0][0], span=contour[contour.length-1][0]-start;
    let band=0;
    for(let k=1;k<contour.length;k++){
        const [a,b]=contour[k-1], [c,d]=contour[k], steps=Math.ceil((c-a)/.26);
        for(let j=0;j<steps;j++,band++) {
            const col=rgb(['#806654','#765f50','#846755','#795e4d','#826252'][band%5]);
            for(let l=0;l<=cols;l++){
                for(const end of [0,1]){
                    const t=(j+end)/steps, v=(b+(d-b)*t)*l/cols;
                    const back=a+(c-a)*t, front=length*(back-start)/span;
                    const u=front+(back-front)*l/cols;
                    let f=1;
                    for(const [x,z] of tables){
                        const r2=(u-x)**2+(v-z)**2;
                        if(r2<2.25)f=Math.min(f,.19+.81*r2/2.25);
                    }
                    if(u>1 && u<15.55)f*=.53+.47*Math.min(1,Math.max(0,Math.abs(v-5.31)-1.13));
                    mb.v(ax+dx*u-dz*v,.24,az+dz*u+dx*v,0,1,0,0,0,shadeRgb(col,f),ROOM_FILL);
                }
                if(l){
                    const i=mb.vc-4;
                    mb.triUp(i,i+1,i+2);
                    mb.triUp(i+2,i+1,i+3);
                }
            }
        }
    }
}

function diningRoom(mb,detail,ring) {
    const [[x,z],[x1,z1]]=ring;
    const yaw=Math.atan2(z-z1,x1-x), cs=Math.cos(yaw), sn=Math.sin(yaw);
    const px=(u,d)=>x+cs*u+sn*d, pz=(u,d)=>z-sn*u+cs*d;
    function box(u,d,y,w,h,depth,col,angle=0,b=mb) {
        b.box(px(u,d),y,pz(u,d),w,h,depth,yaw+angle,col,ROOM_FILL);
    }
    const bud=prep(new THREE.IcosahedronGeometry(1,0));
    const disc=prep(new THREE.CylinderGeometry(1,1,1,9));
    function shape(g,u,d,y,w,h,depth,col,angle=0) {
        detail.geo(g,px(u,d),y,pz(u,d),yaw+angle,w,h,depth,col,col===light ? ROOM_LAMP : ROOM_FILL);
    }
    // A velvet tub with an open front, curved inside and out.
    const tub=prep(new THREE.CylinderGeometry(.34,.29,.4,9,1,true,-1.49,2.98));
    const lining=prep(new THREE.CylinderGeometry(.29,.246,.4,9,1,true,-1.49,2.98));
    for(let i=0;i<lining.index.length;i+=3) {
        const t=lining.index[i]; lining.index[i]=lining.index[i+1]; lining.index[i+1]=t;
    }
    for(let i=0;i<lining.nor.length;i++) lining.nor[i]*=-1;
    const piping=prep(new THREE.RingGeometry(.29,.34,9,1,.08,2.98).rotateX(-Math.PI/2));
    function chair(u,d,angle,col) {
        shape(disc,u,d,.705,.302,.13,.302,col);
        shape(tub,u,d,.907,1,1,1,col,angle);
        shape(lining,u,d,.907,1,1,1,col,angle);
        shape(piping,u,d,1.107,1,1,1,col,angle+Math.PI);
        for(const dx of [-.155,.155])for(const dz of [-.155,.155])
            box(u+dx,d+dz,.24,.029,.412,.029,bronze,0,detail);
    }
    const light=rgb('#ffdfa0');
    function table(u,d,a,s) {
        const du=Math.sin(a)*.745, dd=Math.cos(a)*.745;
        box(u,d,.246,.51,.027,.51,charcoal,a);
        box(u,d,.271,.095,.672,.095,bronze,a);
        box(u,d,.938,.84,.084,.79,stone,a);
        chair(u+du,d+dd,a,s?shade:velvet);
        chair(u-du,d-dd,a+Math.PI,velvet);
        shape(disc,u,d,1.13,.013,.22,.013,bronze);
        shape(disc,u,d,1.24,.116,.044,.116,light);
        for(const dir of [-1,1])shape(disc,u+du*.327*dir,d+dd*.327*dir,1.032,.132,.02,.132,shade);
    }
    const tables=[[1.8,1.76,1.34,1],[4.65,1.8,1.82,0],[7.5,1.65,1.55,1],
        [13.64,1.86,1.16,0],[16.29,1.75,1.48,1],[19.62,2.25,.03,0],[19.53,5.55,.26,1],
        [17.1,8.17,1.21,0],[13.93,8.68,1.62,0],[10.7,8.85,1.46,1],[7.42,8.7,1.66,0],
        [4.47,8.88,1.32,0],[1.55,8.65,.04,1]];
    flooring(mb,ring,tables);
    for(const r of tables)table(...r);
    // Enclosed service core and the pale top and green tiled counter.
    box(5.16,5.3,.24,8.13,3.49,2.72,shade);
    box(9.79,5.28,.24,1.09,1.037,2.65,greenTile);
    box(9.79,5.28,1.277,1.18,.099,2.75,stone);
    box(12.93,5.36,.24,4.79,1.036,1.2,greenTile);
    box(12.93,5.36,1.277,4.93,.091,1.36,stone);
    box(12.96,5.57,1.368,3.73,.31,.54,charcoal);
    for(const side of [-1,1]) {
        for(let k=0;k<7;k++)box(12.93,5.36+side*.606,.33+k*.133,4.75,.011,.019,shade,0,detail);
        for(let k=0;k<28;k++)box(10.61+k*.172,5.36+side*.61,.27,.009,.954,.018,shade,0,detail);
        for(let k=0;k<29;k++)box(1.22+.277*k,5.3+side*1.385,.24,.085,3.483,.068,timber,0,detail);
    }
    for(let j=0;j<19;j++)box(10.56+.263*j,5.32,3.42,.083,.28,1.71,charcoal);
    for(let j=0;j<4;j++){
        const u=11.09+j*1.27;
        shape(disc,u,5.03,2.988,.014,.972,.014,bronze);
        shape(disc,u,5.03,2.502,.214,.053,.214,light);
    }
    const foliage=[rgb('#395d2a'),rgb('#608041'),rgb('#274629')];
    for(const [u,d] of [[1.1,3.67],[1.1,6.96],[9.11,3.71],[9.08,6.9],[16.91,4.69],[16.91,6.77]]){
        box(u,d,.24,.294,3.501,.294,shade);
        for(let i=0;i<27;i++){
            const a=2.4*i, w=.155+.044*Math.cos(a*3);
            shape(bud,u+.21*Math.sin(a),d+.21*Math.cos(a),.46+i*.111,w,.262,w,foliage[i%3]);
        }
    }
}

export function emitExotique(b,mb,detail,tone) {
    const r=b.ring, h=b.h;
    if(b.sourceId!=='w787816882' || b.name!=='Exotique Lounge' || b.poiSign==null ||
        b.assembly || b.passages?.length || b.holes?.length || b.minH || b.overlapCut || b.sourceColour ||
        b.levels!==1 || !tone || h!==4.2 || b.roofProfile?.shape!=='flat' ||
        b.roofProfile.heightSource!=='OSM building:levels estimate' || r.length!==plan.length ||
        plan.some(([x,z],k)=>Math.hypot(r[k][0]-x,r[k][1]-z)>.02))return null;
    const frame=rgb(tone), outer=rgb('#2a2b28'), base=rgb('#55463a'), plaster=rgb('#c6b597');
    const faces=[];
    for(let i=1;i<r.length-1;i++) {
        const tri=[r[0],r[i],r[i+1]], at=y=>tri.map(([x,z])=>[x,y,z]);
        faces.push(at(h));
        mb.face3(...at(3.738),charcoal,down,ROOM_FILL);
    }
    const roof=roofFromFaces(faces,[],[],3);
    if(!b.sourceRoofColour && !b.roofColour)roof.colours=faces.map(()=>plaster);
    for(let k=0;k<r.length;k++){
        const [x,z]=r[k],[u,v]=r[(k+1)%r.length], len=Math.hypot(u-x,v-z);
        const dx=(u-x)/len,dz=(v-z)/len, yaw=Math.atan2(-dz,dx);
        function box(t,y,d,w,height,depth,col) {
            mb.box(x+t*dx-d*dz,y,z+t*dz+d*dx,w,height,depth,yaw,col);
        }
        box(len/2,-.032,.055,len+.012,.272,.15,base);
        box(len/2,.24,.036,len,.115,.125,outer);
        box(len/2,3.736,.087,len,.464,.194,charcoal);
        box(len/2,4.106,-.031,len+.05,.073,.068,plaster);
        box(len/2,3.705,-.032,len+.06,.04,.095,bronze);
        box(len/2,2.941,.042,len,.076,.125,outer);
        const n=[11,4,1,1,1,9,6][k];
        for(let j=0;j<n;j++) {
            const t=len*j/n;
            box(t,.349,.015,.077,3.385,.093,outer);
            // Interior face of the dark uprights, under the canopy. Keep
            // the observed tone off the roof, glass and exterior fascia.
            box(t,.349,.093,.071,3.39,.065,frame);
        }
        if(k===0){
            const mid=len/2;
            box(mid,.349,.052,.046,2.596,.079,outer);
            box(mid,2.625,.046,len/n,.071,.12,outer);
            for(const sign of [-1,1]){
                box(mid+.126*sign,1.05,-.084,.036,.68,.039,bronze);
                for(const y of [1.083,1.647])box(mid+.126*sign,y,-.018,.031,.031,.124,bronze);
            }
            box(mid,3.17,-.115,4.12,.789,.202,shade);
            for(const y of [3.194,3.909])box(mid,y,-.22,4.07,.02,.019,bronze);
            roof.plaque={x:x+dx*mid+dz*.233,z:z+dz*mid-dx*.233,nx:dz,nz:-dx,
                width:3.85,height:.65,centreY:3.57,lettering:b.name,bg:'#152c24',fg:'#dfbd75'};
        }
    }
    diningRoom(mb,detail,r);
    return roof;
}

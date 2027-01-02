// Construction phase opposite the Mircea Vodă crossing. See research/mircea-site.md.
import { rgb } from './geobuild.js';
import { triangulate } from './triangulate.js';
import { TILE } from './world-shared.js';
import { roofFromFaces } from './dinamo-north.js';
import { mirceaSite } from './mircea-site-plan.js';

const concrete=rgb('#908c85'), board=rgb('#b59976'), dark=rgb('#504638'),
    steel=rgb('#4d4c49'), inside=rgb('#494746'), paper=rgb('#d2cdc1'), red=rgb('#823e31');

export function emitMirceaSite(b,solid,detail,tags) {
    if (!mirceaSite(b,tags) || !b.reviewedHeight || !b.reviewedNoShopfront || b.h!==4.38 ||
        b.levels!==1 || b.roofProfile?.shape!=='flat' || b.roofProfile.totalM!==4.38 ||
        b.sourceSurface?.walls?.some((row,i)=>i>0 && i<5 &&
            (row.length!==1 || row[0].t0!==0 || row[0].t1!==1)))return null;
    const {ring:r}=b, {pts,tris}=triangulate(r,[]);
    if (!tris.length)return null;
    const at=(idx,y)=>[pts[idx][0],y,pts[idx][1]];
    const roof=roofFromFaces(tris.map(t=>t.map(idx=>at(idx,b.h))),[],[],0);
    roof.colours=tris.map(()=>concrete);
    for(const t of tris)solid.face3(...t.map(idx=>at(idx,4.036)),inside,[0,-1,0]);

    // The first concrete floor is unenclosed. Keep continuous hoarding on
    // the public sides and keep both party lines off the street treatment.
    for(let i=0;i<r.length;i++){
        const [x,z]=r[i],[a,c]=r[(i+1)%r.length],L=Math.hypot(a-x,c-z);
        const dx=(a-x)/L,dz=(c-z)/L,nx=-dz,nz=dx, yaw=Math.atan2(-dz,dx);
        const pos=(s,d)=>[x+s*dx+d*nx,z+s*dz+d*nz];
        const box=(mesh,s,y,w,h,depth,d,col)=>{
            const [cx,cz]=pos(s,d);
            mesh.box(cx,y,cz,w,h,depth,yaw,col);
        };
        const strip=(s,y,w,h,d,tone)=>{
            const p=pos(s-w/2,d),q=pos(s+w/2,d);
            for(const k of [-1,1])detail.wall(...p,...q,y,y+h,k*nx,k*nz,tone);
        };
        if(i===0 || i===5) {
            // Only the internal face. The adjacent buildings own the exterior.
            solid.wall(x,z,a,c,0,b.h,-nx,-nz,inside);
            continue;
        }
        solid.wall(x,z,a,c,0,2.01,nx,nz,paper,0,L/3,0,.7,TILE.plain+16*6);
        solid.wall(x,z,a,c,4.036,b.h,nx,nz,concrete,0,L/3,0,.12,TILE.plain+16*6);
        const bays=Math.max(1,Math.round(L/3.25));
        for(let j=0;j<bays;j++){
            const s=(j+.5)*L/bays, end=(j+1)*L/bays, w=L/bays;
            box(solid,end-.238,.12,.431,3.934,.496,-.396,concrete);
            // Muted bands and emblems stand in for contractor graphics.
            strip(s,1.223,w*.71,.094,.019,red);
            for(let k=0;k<3;k++)strip(s,.718+k*.131,w*(.49-.061*k),.061,.019,steel);
            box(detail,end-.053,.044,.068,1.982,.104,.008,steel);
            for(const k of [-1,0,1]){
                const u=s+.58*k;
                strip(u,2.028,.053,2.008,-.672,steel);
                for(let m=0;m<3;m++)strip(u+.086*m,4.38,.025,1.29+.097*(m%2),-.26,steel);
            }
        }
        box(solid,L/2,1.948,L,.071,.073,.013,dark);
        box(solid,L/2,4.033,L,.188,.852,.12,dark);
        for(let j=0;j<Math.ceil(L/.53);j++)
            box(detail,(j+.5)*L/Math.ceil(L/.53),4.001,.078,.123,1.083,.125,board);
        box(solid,L/2,4.228,L,.146,1.014,.123,board);
        for(const y of [4.61,5.169])box(detail,L/2,y,L,.117,.057,.492,board);
        const count=Math.ceil(L/1.13);
        for(let j=0;j<=count;j++)box(detail,j*L/count,4.359,.074,.988,.086,.434,board);
    }
    for(const x of [170,174,178,181])boxRow(x);
    function boxRow(x) {
        solid.box(x,.063,-133.07,.489,3.978,.54,0,inside);
        detail.box(x+.373,.064,-133.07,.096,3.974,.108,0,dark);
    }
    return roof;
}

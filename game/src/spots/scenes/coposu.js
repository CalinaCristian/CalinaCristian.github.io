// Bloc 101, Bd. Corneliu Coposu 3. See research/coposu.md for source
// photographs, edge numbering and estimates. The Visit renderer owns the
// solid, its ground-floor shops, entrances, roof and collision.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { signatureMatches } from '../../district-pack.js';
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { air, bay, face, plaster, poianaFinish, windowBay } from './poiana-finish.js';

const id='w658582909', ids=Array.from({length:7},(_,i)=>'w'+(658582909+i));
const shop=4.3, pitch=2.8, crown=26.7;
const stone='#d7ccb6', edge='#b7aa97', recess='#736b60', putty='#e3e1d8', iron='#4a4541';
const atFloor=j=>shop+pitch*j;

export function prepareCoposu(ctx) {
    if (ctx.data.id!=='buc-old-town') return;
    const family=ctx.data.buildings.filter(b=>ids.includes(b.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
    const parent=family[0];
    if (family.length!==7 || family.some((b,i)=>b.id!==ids[i] || !b.backdrop || !b.poly ||
        ctx.skipBuildings.has(b.id) || b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null ||
        b.roof || b.roofTags || b.roofH!=null || b.holes?.length || b.c || b.mat ||
        (i ? !b.part || b.k!=='part' || b.estimatedHeight!=null || b.estimatedRoof || b.reviewedFloors :
            b.part || !b.hasParts || b.k!=='yes' || b.estimatedHeight!==28 ||
            b.reviewedFloors!==9 || b.estimatedRoof!=='flat')) ||
        !signatureMatches('h1:190b669274e6ff',JSON.stringify(family.map(b=>b.poly)))) return;

    return {id,finish(){
        // A measured part or changed neighbour can expose a new wall. Make
        // sure the active build still has the whole upper frontage.
        const volumes=ctx.extras.buildings?.geometryCache?.volumes?.filter(v=>ids.includes(v.source));
        if (volumes?.length!==7 || volumes.some(v=>v.residual)) return;
        const main=volumes.find(v=>v.source===id);
        if (!main || !Number.isFinite(main.datum) || Math.abs(main.roofTop-main.datum-28)>.001 ||
            main.h!==main.roofTop || main.surface.walls.length!==67 ||
            main.surface.walls.slice(7,49).some(w=>w.length!==1 || w[0][0]!==0 || w[0][1]!==1 ||
                w[0][2]>main.datum+shop || Math.abs(w[0][3]-main.h)>.001)) return;
        for (const b of family.slice(1)) {
            const child=volumes.find(v=>v.source===b.id);
            if (!child || child.surface.walls.some(w=>w.length) || child.visibleRoof.faces.length) return;
        }
        const B=new GeoBatch();
        facade(B,parent.poly,main.datum,family.map(spotWallColour));
        const finish=ctx.scene.getObjectByName('elisabeta-south:finish')?.material ??
            ctx.scene.getObjectByName('bratianu-44:finish')?.material ?? poianaFinish('coposu-masonry');
        const group=B.build('coposu',{castShadow:false,matOverrides:{finish}});
        group.userData.noFloor=true;
        group.userData.ids=[id];
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((_,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x-530)**2+(eye.z-146)**2<185**2;
        });
        return group;
    }};
}

// Each horizontal reveal follows the actual OSM chords. Meet neighbouring
// chords at their offset intersection so the rounded corners stay closed.
function facade(B,p,base,tones) {
    const normals=p.map(([x,z],i)=>{
        const [u,v]=p[(i+1)%p.length], len=Math.hypot(u-x,v-z);
        return [(v-z)/len,(x-u)/len];
    });
    const joints=normals.map(([x,z],i)=>{
        const [u,v]=normals[(i+p.length-1)%p.length], den=1+x*u+z*v;
        return [(x+u)/den,(z+v)/den];
    });
    // Edge 34 turns back on the short reveal at 33. Projecting both
    // equally would invert the first chord of the deepest balcony. Once
    // past the reveal, continue along it to meet the new outside line.
    const reveal=.213, [tx,tz]=[normals[33][1],-normals[33][0]];
    const along=tx*normals[34][0]+tz*normals[34][1];
    function point(i,d) {
        const r=i===34?Math.min(d,reveal):d, t=(d-r)/along;
        return [p[i][0]+joints[i][0]*r+tx*t,p[i][1]+joints[i][1]*r+tz*t];
    }
    const at=(i,d,h)=>{const [x,z]=point(i,d);return [x,base+h,z];};
    const colour=k=>tones[k>=44?6:k>=34?5:k>=19?4:3] || tones[0];
    const mount=.057;
    const wall=(i,d=mount)=>Object.assign(streetWall(B,point(i+1,d),point(i,d),base,true),
        {batch:B,colour:colour(i)});
    // Outer fascia, soffit, coping and two end faces. The backs are already
    // closed by the source wall. Heights here are relative to its datum.
    function returns(a,b,y,h,d) {
        for (const [i,s,t] of [[a,d,mount],[b+1,mount,d]])
            B.quad(at(i,s,y),at(i,t,y),at(i,t,y+h),at(i,s,y+h),edge,'paint');
    }
    function band(a,b,y,h,d,c) {
        for(let i=a;i<=b;i++) {
            const l=i+1, r=i;
            B.quad(at(l,d,y),at(r,d,y),at(r,d,y+h),at(l,d,y+h),c,'paint');
            B.quad(at(l,mount,y),at(r,mount,y),at(r,d,y),at(l,d,y),recess,'paint');
            B.quad(at(l,d,y+h),at(r,d,y+h),at(r,mount,y+h),at(l,mount,y+h),stone,'paint');
        }
        returns(a,b,y,h,d);
    }
    for (let k=7;k<=48;k++) {
        const f=wall(k);
        plaster(f,f.span/2,shop,f.span,28-shop,0);
    }
    // Set the finer piers apart from the broad outer stone uprights.
    function pier(f,x,w,y,to,d) {
        bay(f,x,y,w,to-y,d,tones[0]);
        const n=Math.round((to-y)/.81);
        for(let i=1;i<n;i++) f.panel(x,y+i*(to-y)/n,w,.019,d+.007,edge);
    }
    function ribbon(a,b,y,d,balusters,tint) {
        band(a,b,y,.16,d+.046,edge);
        const high=y+(balusters?1.03:.98);
        for(let k=a;k<=b;k++) {
            const f=wall(k,d), n=Math.max(1,Math.round(f.span/.86));
            if (balusters) {
                f.panel(f.span/2,y+.16,f.span,.87,-.018,recess);
                const count=Math.round(f.span/.238);
                for(let j=0;j<count;j++) f.panel((j+.5)*f.span/count,y+.16,.104,.87,0,stone);
            } else plaster(f,f.span/2,y+.16,f.span,.82,0);
            panes(f,high+.054,y+pitch-high-.16,n,k,tint);
        }
        returns(a,b,y+.16,pitch-.266,d);
        band(a,b,high,.054,d+.048,stone);
        band(a,b,y+pitch-.106,.106,d+.018,edge);
    }
    function panes(f,y,h,n,seed,tint='#ffffff',x=f.span/2,w=f.span,d=0,frame=putty) {
        f.panel(x,y,w,h,d,frame);
        const step=w/n;
        for(let j=0;j<n;j++) {
            const u=(seed+j)%6*128+6;
            face(f,x+(j+.5-n/2)*step,y+.052,step-.068,h-.106,d+.015,tint,u,563,u+116,814);
        }
    }
    // Small openings along the arcs share a single sill strip. Reserve the
    // deeper projecting sills for the long faces on either side of the bow.
    function casement(f,x,y,w,h,n,seed,frame=putty) {
        panes(f,y,h,n,seed,'#efede5',x,w,.028,frame);
        f.panel(x,y-.06,w+.035,.062,.062,edge);
    }
    // Five curved balconies above the continuous lower loggias. The
    // elevations have independent open halves, mirrored every few levels.
    for(let j=0;j<3;j++) ribbon(22,29,atFloor(j),.244,true);
    for(let j=3;j<8;j++) {
        const y=atFloor(j), closed=[2,1,2,3,2][j-3];
        for(const k of [22,29]) {
            const f=wall(k);
            windowBay(f,f.span/2,y+.84,1.78,1.28,0,2,j+k,j===7?iron:putty);
            if ((k===29 && [3,5,6].includes(j)) || (k===22 && j===3)) air(f,f.span*.57,y+.214,0);
        }
        for(let k=23;k<=28;k++) {
            const f=wall(k);
            if(k===23 || k===28) {
                casement(f,f.span/2,y+.895,.73,1.214,1,j);
                continue;
            }
            if(closed & (k<=25?1:2)) panes(wall(k,.55),y+1.04,1.74,2,k+j);
            else {
                casement(f,f.span/2,y+.48,f.span-.12,1.78,2,j+k,iron);
                f.box(f.span/2,y+1.127,f.span,.042,.572,.048,iron);
                f.panel(.055,y+1,.034,.14,.555,iron);
            }
        }
        returns(closed===2?26:24,closed===1?25:27,y+1.04,1.74,.55);
        band(24,27,y,.968,.584,colour(26));
        band(24,27,y+.94,.098,.635,edge);
        if(j===6 || j===4) {
            const f=wall(j===6?25:27,.584);
            air(f,f.span/2,y+.746,.06);
        }
    }
    band(23,28,crown,1.04,.7,stone);
    for(const k of [22,29]) {
        const f=wall(k);
        f.panel(f.span/2,26.86,f.span,.416,.015,recess);
    }
    band(22,29,27.37,.63,.146,tones[0]);
    for(const k of [21,30]) {
        const f=wall(k);
        f.panel(f.span/2,shop,f.span,28-shop,.017,edge);
    }

    // Large framed three-bay panels either side of the central bow.
    for(const k of [20,32]) {
        const f=wall(k), outside=1.28, step=(f.span-2*outside)/3;
        for (const x of [outside/2,f.span-outside/2]) pier(f,x,outside,shop,crown,.286);
        for(let j=0;j<8;j++) {
            if (j===1) continue;
            const y=atFloor(j);
            for(let i=0;i<3;i++) {
                const x=outside+(i+.5)*step;
                const tall=i!==1 || j===0;
                windowBay(f,x,y+(tall ? .45 : .99),step-.588,tall?1.895:1.32,0,
                    tall?2:3,3*j+i+k,(i+j)%3?putty:iron);
                if(tall && j>1) {
                    f.panel(x,y+1.011,step-.46,.054,.103,iron);
                    for(let s=-3;s<=3;s++) f.panel(x+s*(step-.62)/6,y+.49,.025,.521,.094,iron);
                }
                if(j>1 && (k===20 ? [7,9,10,12,14,15,18,21] : [7,8,10,14,16,17,18,21]).includes(3*j+i))
                    air(f,x+.22,y+.115,.01);
            }
        }
        for (const x of [outside+step,outside+step*2]) bay(f,x,atFloor(2),.501,crown-atFloor(2),.191);
        ribbon(k,k,atFloor(1),.322,k===32);
        band(k,k,crown,1.3,.381,tones[0]);
    }
    // Narrow returns to the circular ends.
    for(const k of [19,31,33]) {
        const f=wall(k);
        for(let j=0;j<8;j++) {
            if(j===1) continue;
            const y=atFloor(j);
            casement(f,f.span/2,y+.946,Math.min(f.span-.16,2.62),1.433,
                k===19?3:2,k+j,putty);
        }
        ribbon(k,k,atFloor(1),.34,false);
        band(k,k,crown,1.3,reveal,stone);
    }

    // The pharmacy and bank corners have a continuous second-floor band,
    // narrow vertical piers through the middle and a projecting upper rim.
    function end(a,b,west) {
        const side=west?[34,35]:[17,18];
        for(let k=a;k<=b;k++) {
            const f=wall(k);
            for(let j=0;j<8;j++) {
                if(j===1 || j===2 || j===6 || (side.includes(k) && j>=3)) continue;
                const y=atFloor(j);
                if(f.span<1) continue;
                casement(f,f.span/2,y+.698,f.span-.39,1.714,2,j+k,(j+k)%3?putty:iron);
                if(j===5 && k%4===1) air(f,f.span/2,y+.084,.012);
            }
            if(!side.includes(k) && k%2===1) pier(f,.121,.222,atFloor(3),atFloor(6),.162);
        }
        ribbon(a,b,atFloor(1),.454,west,west?'#a997be':'#ffffff');
        ribbon(a,b,atFloor(2),.305,false);
        for(let j=3;j<8;j++) {
            const y=atFloor(j);
            if(j===6) ribbon(a,b,y,.669,false);
            else if(j===4 || j===7) ribbon(...side,y,.386,false);
            else {
                for(let k=side[0];k<=side[1];k++) {
                    const f=wall(k);
                    casement(f,f.span/2,y+.43,f.span-.18,1.827,2,k+j);
                }
                band(...side,y,.93,.437,colour(a));
                band(...side,y+1.067,.052,.425,iron);
            }
        }
        band(a,b,crown,1.3,.554,stone);
    }
    end(7,18,false);
    end(34,43,true);

    // Bărăției has two blind vertical piers with paired windows and a
    // shorter run of projecting balconies, separate from the curved end.
    for (const k of [44,45,47]) {
        const f=wall(k), n=k===44?3:1;
        for (let j=0;j<8;j++) {
            const y=atFloor(j);
            if (k===45 && j>1) {
                ribbon(k,k,y,.384,false);
                continue;
            }
            for(let i=0;i<n;i++) casement(f,(i+.5)*f.span/n,y+.915,1.814,1.352,2,j+i);
        }
        if(k===44)for(const x of [f.span/3,f.span*2/3]) pier(f,x,1.13,shop,crown,.24);
    }
    band(44,48,crown,1.3,.234,tones[0]);
}

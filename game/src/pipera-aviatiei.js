// Photographic references and limits of the measurements in research/pipera-aviatiei.md.
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { distPointSeg } from './util.js';

const church = 'w542333646', clinic = 'w1284446116', hall = 'w176791387';
const plans = {
    [church]: { height:10, shape:'hipped', levels:2,
        line:[[-1145.12,125.08],[-1146.15,136.76],[-1133.73,137.85],[-1132.71,126.21],
            [-1134.95,126.01],[-1134.66,122.83],[-1142.51,122.13],[-1142.79,125.28]] },
    [clinic]: { height:3, shape:'flat', levels:1,
        line:[[-1080.8,101.4],[-1081.17,106.28],[-1072.45,106.95],[-1072.35,105.72],[-1068.06,106.04],[-1067.43,97.92]] },
    [hall]: { height:16.5, shape:'hipped', levels:0, line:[
        [-1144.2,-66.8],[-1162.82,-66.36],[-1161.97,-30.93],[-1139.7,-31.47],[-1139.89,-38.95],[-1127.71,-39.25],
        [-1127.54,-32.41],[-1116.78,-32.67],[-1117.15,-47.64],[-1122.2,-47.51],[-1122.27,-50.59],[-1124.79,-50.53],
        [-1125.07,-61.79],[-1132.94,-61.59],[-1132.98,-63.58],[-1141.24,-63.38],[-1141.02,-54.43],[-1143.9,-54.37]] },
};
const chalk=rgb('#f1ede5'), glass=rgb('#465663'), arch=rgb('#bc7364');
const blue='#547bac';

// Three shallow hips share valleys at the two notches. Coordinates 0..17
// are the source perimeter. 18..23 are the estimated ridge ends.
function hallRoof({ring,h,roofProfile:p}) {
    const points=ring.map(([x,z])=>[x,p.eavesM,z]);
    points.push([-1153,h,-58],[-1152,h,-40.4],[-1134,h,-53.3],[-1133,h,-45.6],
        [-1123.4,h,-42.3],[-1122.5,h,-37.7]);
    const faces=[
        [17,0,18],[0,1,18],[1,2,18],[2,18,19],[2,3,19],[3,4,19],[4,17,19],[17,19,18],
        [16,17,20],[17,20,21],[17,4,21],[4,5,21],[5,11,21],[11,21,20],[11,12,20],[12,13,20],[13,14,20],[14,15,20],[15,16,20],
        [11,5,22],[5,22,23],[5,6,23],[6,7,23],[7,23,22],[7,8,22],[8,9,22],[9,10,22],[10,11,22],
    ].map(tri=>tri.map(i=>points[i]));
    return {faces,walls:[],heightAt(x,z,radius=0) {
        for (const [a,b,c] of faces) {
            const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
            const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det;
            const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det;
            if (u>=-1e-8 && v>=-1e-8 && u+v<=1+1e-8) return u*a[1]+v*b[1]+(1-u-v)*c[1];
        }
        if (radius>0 && ring.some((a,i)=>distPointSeg(x,z,...a,...ring[(i+1)%ring.length]).d<=radius)) return p.eavesM;
        return null;
    }};
}

export function emitAviatieiFront(b,mb,trim,colour,lettering) {
    const ref=plans[b.sourceId], p=b.roofProfile;
    if (!ref || b.sourceColour || b.minH || b.flags&1 || b.holes?.length || b.passages?.length ||
        b.assembly || b.overlapCut || b.sourceSurface || b.passageSolids || b.levels!==ref.levels ||
        b.h!==ref.height || p?.shape!==ref.shape || p.totalM!==b.h ||
        p.raw?.['roof:shape'] || p.originalOSM?.['roof:shape'] ||
        b.ring.length!==ref.line.length || b.ring.some(([x,z],i)=>Math.hypot(x-ref.line[i][0],z-ref.line[i][1])>.08)) return null;

    // In both footprints the generated axis already spans the photographed
    // pitch. The clinic rises towards the north frontage, not the rear.
    const chapel=b.sourceId===church, ribbed=b.sourceId===hall;
    if (ribbed && (!b.reviewedHeight || p.heightSource!=='oblique image review estimate' || p.riseM!==1.4)) return null;
    const riseM=chapel ? 2.24 : .46;
    const profile=ribbed?p:{...p,shape:chapel?'gabled':'skillion',riseM,eavesM:b.h-riseM};
    const {eavesM}=profile;
    if (b.sourceId===clinic) {
        profile.axis=p.axis.map(t=>-t);
        profile.high=-p.low; profile.low=-p.high;
    }
    const roof=ribbed ? hallRoof(b) : roofMesh(b.ring,[],profile,triangulate);
    if (!b.sourceRoofColour && !ribbed) roof.colours=roof.faces.map(()=>rgb(chapel?'#914334':'#615951'));
    // These rings run left to right as seen from outside.
    for (let i=0;i<b.ring.length;i++) {
        const [x,z]=b.ring[i], [u,v]=b.ring[(i+1)%b.ring.length];
        const L=Math.hypot(u-x,v-z), dx=(u-x)/L,dz=(v-z)/L,nx=-dz,nz=dx;
        mb.wall(x,z,u,v,0,eavesM,nx,nz,colour,0,L/3,0,eavesM/3,TILE.plain);
        function pt(s,y,t) { return [x+dx*s+nx*t,y,z+dz*s+nz*t]; }
        function panel(s,y,w,h,col,t=.04) {
            const a=pt(s-w/2,y,t), c=pt(s+w/2,y,t);
            mb.wall(a[0],a[2],c[0],c[2],y,y+h,nx,nz,col);
        }
        function box(s,y,w,h,d,col,t=0) {
            const a=pt(s,y,t+d/2);
            trim.box(a[0],y,a[2],d,h,w,Math.atan2(nz,-nx),col);
        }
        function window(s,y,w,h,split=false) {
            panel(s,y,w,h,chalk);
            panel(s,y+.085,w-.17,h-.17,glass,.075);
            box(s,y-.045,w+.11,.075,.18,chalk);
            if (split) {
                for (const sign of [-1,1]) box(s+sign*w*.21,y,.058,h,.125,chalk);
                box(s,y+h*.57,w,.065,.131,chalk);
            }
        }
        if (ribbed) {
            // The large south end is blind behind the apartments. On the east
            // side only the lower two ribbons of the projecting bay are open.
            const rib=rgb('#e6d6bc');
            if (L<5.5) continue;
            const bays=Math.max(1,Math.round(L/7.2));
            for (let k=0;k<=bays;k++) panel(.19+(L-.38)*k/bays,0,.36,eavesM,rib);
            for (const y of [4.85,9.7,14.55]) {
                box(L/2,y,L,.43,.18,rib);
                if (i===7 || i===6 || i===11) {
                    const band=i===7 && y===14.55 ? .48 : 1.06;
                    panel(L/2,y-band-.13,L-.8,band,glass,.074);
                    const count=Math.round(L/1.42);
                    for (let k=1;k<count;k++) panel(.4+(L-.8)*k/count,y-band-.13,.14,band,rib,.104);
                }
            }
            if (i===7) box(.74*L,10.28,.46*L,4.15,.44,rib);
        } else if (chapel) {
            if (i===5) {
                const mid=L/2, y=7.1, r=1.08;
                const eave=rgb('#623b31');
                const left=roof.heightAt(x,z), right=roof.heightAt(u,v);
                for (const [s,t] of [[0,left],[L,right]]) {
                    mb.face4(pt(s,t,.095),pt(mid,b.h,.095),pt(mid,b.h-.13,.095),pt(s,t-.13,.095),eave,[nx,0,nz]);
                }
                // Continuous rose-coloured surround over the relief cross.
                for (let j=0;j<16;j++) {
                    function arc(k,radius) {
                        const a=k*Math.PI/16;
                        return pt(mid+radius*Math.cos(a),y+radius*Math.sin(a),.085);
                    }
                    mb.face4(arc(j,r),arc(j+1,r),arc(j+1,r-.2),arc(j,r-.2),arch,[nx,0,nz]);
                }
                panel(mid,2.92,2*r,.2,arch,.085);
                for (const sign of [-1,1]) {
                    panel(mid+sign*(r-.1),3.12,.2,y-3.12,arch,.085);
                    window(mid+sign*2.48,1.93,.77,.64);
                }
                window(mid,1.37,.79,1.2);
                panel(mid,4.2,.21,3.38,arch,.085);
                panel(mid,6.72,1.42,.21,arch,.097);
            }
            if (i===2) {
                // The street entrance is at the north end of the east face.
                for (const s of [1.48,4.27,7.06]) {
                    panel(s,1.41,1.68,6.19,arch,.022);
                    window(s,1.53,1.65,2.39,true);
                    window(s,5.12,1.65,2.4,true);
                    window(s,.37,.86,.59);
                }
                window(9.96,1.19,2.07,2.91,true);
                for (let j=0;j<7;j++) box(9.96,.15+j*.15,2.73,.15,(7-j)*.17,rgb('#bda39a'));
                box(8.49,.19,.09,7.52,.13,rgb('#723e38'));
            }
            if (i===0 || i===2) box(L/2,eavesM-.16,L,.16,.22,rgb('#603f38'));
        } else if (i===5) {
            const edge=L*.677;
            panel(L/2,2.17,L,.825,rgb(blue),.22);
            box(L/2,2.09,L,.08,.43,chalk);
            for (const s of [.145,.425,.882]) window(s*L,.98,L*(s===.882 ? .161 : .219),1.05,true);
            window(L*.72,.17,1.09,1.89);
            box(L*.72,1.69,1,.06,.11,chalk);
            panel(edge,2.28,.17,.57,chalk,.256);
            panel(edge,2.48,.57,.17,chalk,.26);
            if (lettering) {
                function label(name,s,w) {
                    const a=pt(s,2.58,.26);
                    lettering(name,a[0],a[2],Math.atan2(nx,nz),w,a[1],.69,blue);
                }
                label('CLINICA VETERINARĂ AVIAȚIEI',L*.32,L*.614);
                label('PET-SHOP',L*.852,L*.259);
            }
        } else if (i===0) {
            box(L/2,2.09,L,.08,.43,chalk);
            window(L*.44,.88,.56,1.13);
        }
    }
    return roof;
}

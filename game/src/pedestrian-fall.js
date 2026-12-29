// A small position-based solver for the existing instanced pedestrian skeleton.
// World-space points and velocities in metres. Allocated only on an impact.
import { Vector3, Quaternion, Matrix4 } from '../vendor/three.module.min.js';

const H = 1 / 90, UP = new Vector3(0,1,0), DOWN = new Vector3(0,-1,0);
const rest = [
    [-.09,.90,0],[.09,.90,0],[-.185,1.43,0],[.185,1.43,0],[0,1.635,0],
    [-.09,.5,0],[-.09,.075,0],[.09,.5,0],[.09,.075,0],
    [-.19,1.13,0],[-.19,.872,0],[.19,1.13,0],[.19,.872,0],
];
const radius = [.127,.127,.135,.135,.146,.075,.075,.075,.075,.061,.078,.061,.078];
const invMass = [.5,.5,.65,.65,1.2,1.4,2,1.4,2,2.6,3,2.6,3];
const links = [];
function rod(a,b,min,max) {
    const d = new Vector3(...rest[a]).distanceTo(new Vector3(...rest[b]));
    links.push([a,b,min??d,max??d,invMass[a]/(invMass[a]+invMass[b])]);
}
// A triangulated torso. Cross braces resist twisting, two neck limits prevent
// the head folding through the chest. Limbs hinge at the knee and elbow.
rod(0,1); rod(2,3); rod(0,2); rod(1,3); rod(0,3); rod(1,2);
rod(2,4); rod(3,4); rod(0,4,.696,.744); rod(1,4,.696,.744);
for (let j=0;j<2;j++) {
    const k=5+2*j, e=9+2*j;
    rod(j,k); rod(k,k+1); rod(j,k+1,.34,.825);
    rod(j+2,e); rod(e,e+1); rod(j+2,e+1,.21,.559);
    rod(1-j,k,.39,.535); rod(1-j,e,.33,.85);
    rod(j,e,.218,.84); rod(j,e+1,.153,1.1);
    rod(j+2,k,.55,.94);
}
rod(5,7,.154,.66); rod(6,8,.12,1.08); rod(9,11,.31,.96);

const dx = new Vector3(), dy = new Vector3(), dz = new Vector3(), tmp = new Vector3();
const basis = new Matrix4(), swing = new Quaternion(), q = new Quaternion(), anchor = new Vector3();
function torso(nodes) {
    dx.subVectors(nodes[3],nodes[2]).normalize();
    dy.addVectors(nodes[2],nodes[3]).sub(nodes[0]).sub(nodes[1]).normalize();
    dz.crossVectors(dx,dy).normalize();
    dx.crossVectors(dy,dz);
}
function solveLinks(nodes, scale) {
    for (const [a,b,min,max,w] of links) {
        const delta = tmp.subVectors(nodes[b],nodes[a]), d = delta.length();
        if (d<1e-8 || (d>=min*scale && d<=max*scale)) continue;
        delta.multiplyScalar(1-(d < min*scale ? min : max)*scale/d);
        nodes[a].addScaledVector(delta,w);
        nodes[b].addScaledVector(delta,w-1);
    }
    torso(nodes);
    // Prevent inverted knees, elbows and legs folding behind the back.
    for (let side=0;side<2;side++) {
        const k=5+2*side, e=k+4;
        for (let id=k;id<=e;id+=4) {
            const start=nodes[side+(id===e?2:0)], joint=nodes[id], end=nodes[id+1];
            const bend=tmp.lerpVectors(start,end,id===k ? .485 : .538).sub(joint).dot(dz);
            const excess = id===k ? Math.min(0,bend) : Math.max(0,bend);
            joint.addScaledVector(dz,excess*.5);
            end.addScaledVector(dz,-excess*.5);
            // Keep the elbow to its own side of the ribcage.
            if (id===e) {
                const s=side?1:-1, dist=tmp.subVectors(joint,start).dot(dx)*s;
                if (dist<.024*scale) joint.addScaledVector(dx,s*(.024*scale-dist));
            }
        }
        const back = tmp.subVectors(nodes[k],nodes[side]).dot(dz);
        if (back>.20*scale) nodes[k].addScaledVector(dz,.20*scale-back);
    }
}

// The feet stay in contact as the knees fold under the trunk. Switch back to
// normal walking only once the body has eased into its upright rest pose.
function getUp(r, remaining, floor) {
    const u = Math.min(1,Math.max(0,1-remaining/1.25)), s=r.scale;
    if (!r.rise) {
        r.rise = r.nodes.map(n=>n.clone());
        r.base = floor(r.x,r.z);
        r.atX=r.x; r.atZ=r.z;
    }
    const t=u*u*(3-2*u), bend=.93*Math.sin(t*Math.PI);
    const f=Math.sin(bend), drop=1-Math.cos(bend);
    for (let i=0;i<rest.length;i++) {
        let [x,y,z]=rest[i];
        if (i===5 || i===7) { z-=.425*f; y-=.425*drop; }
        else if (i!==6 && i!==8) {
            y-=.825*drop;
            z-=Math.max(0,y-.9)*f*.46;
            if (i>=9) { z-=.29*f; y+=.12*drop; }
        }
        tmp.set(x*s,y*s,z*s).applyAxisAngle(UP,r.yaw);
        tmp.x+=r.atX; tmp.z+=r.atZ; tmp.y+=r.base;
        const n=r.nodes[i].lerpVectors(r.rise[i],tmp,t);
        n.y=Math.max(n.y,floor(n.x,n.z)+radius[i]*s);
    }
    for(let j=0;j<6;j++) {
        solveLinks(r.nodes,s);
        for(let i=0;i<r.nodes.length;i++) {
            const n=r.nodes[i];
            n.y=Math.max(n.y,floor(n.x,n.z)+radius[i]*s);
        }
    }
}

export function startFall(p, floor, fx, fz, speed, offset=0) {
    const scale=p.scale??1, yaw=p.drawHeading??p.heading??0;
    const x=p.drawX??p.x, z=p.drawZ??p.z;
    const origin=new Vector3(x,floor(x,z),z);
    const stride = Math.min(1,Math.hypot(p.animVX||0,p.animVZ||0)/(p.speed||1.3));
    const nodes=rest.map(([u,h,v],i)=>{
        const local=new Vector3(u,h,v);
        if (stride && i>=5) {
            const arm=i>=9, right=i===7 || i===8 || i>=11;
            const angle=.36*stride*Math.sin(p.phase || 0)*(right ? 1 : -1)*(arm ? -1 : 1);
            const lever=(arm ? 1.43 : .9)-h;
            local.z-=lever*Math.sin(angle);
            local.y+=lever*(1-Math.cos(angle));
        }
        return local.multiplyScalar(scale).applyAxisAngle(UP,yaw).add(origin);
    });
    const dir=new Vector3(fx,0,fz).normalize(), side=new Vector3(-dir.z,0,dir.x);
    const power=Math.min(12,Math.max(2.8,speed*.81));
    const velocity=nodes.map((n,i)=>{
        // Leading hip/thigh receives the bumper impulse. Free extremities lag
        // the trunk, and an off-centre strike transfers angular momentum.
        const across=tmp.subVectors(n,origin).dot(side)/scale;
        const weight = i<2 ? 1 : i<4 ? .67 : i===4 ? .36 : i<9 ? (i%2 ? .96 : .23) : .42;
        const v=dir.clone().multiplyScalar(power*weight*(1-across*offset*1.8));
        v.x+=Math.max(-1.6,Math.min(1.6,p.animVX||0));
        v.z+=Math.max(-1.6,Math.min(1.6,p.animVZ||0));
        v.y=power*(i<2 ? .29 : i<5 ? .18 : i<9 ? .045 : .16);
        const hand=i>=9;
        return v.addScaledVector(side,power*(hand ? (i<11?-.16:.16) : (i===6?-.052:i===8?.052:0)));
    });
    return {x,z,yaw,scale,nodes,velocity,prev:nodes.map(n=>n.clone()),bottom:new Float64Array(nodes.length),
        age:0,carry:0,asleep:false,restTime:0, bones:new Float32Array(80)};
}

function integrate(r, floor, obstacle) {
    const {nodes,velocity,prev,bottom,scale:s}=r;
    let maxV=0;
    for (let i=0;i<nodes.length;i++) {
        const n=nodes[i], v=velocity[i];
        prev[i].copy(n);
        v.y-=9.81*H;
        n.addScaledVector(v,H);
        bottom[i]=floor(n.x,n.z)+radius[i]*s;
    }
    for (let j=0;j<7;j++) {
        solveLinks(nodes,s);
        for (let i=0;i<nodes.length;i++) {
            const n=nodes[i];
            if (j===6) {
                obstacle?.(n,radius[i]*s);
                bottom[i]=floor(n.x,n.z)+radius[i]*s;
            }
            if(n.y<bottom[i]) n.y=bottom[i];
        }
    }
    for (let i=0;i<nodes.length;i++) {
        const n=nodes[i], v=velocity[i], incoming=v.y;
        v.subVectors(n,prev[i]).multiplyScalar(.995/H);
        if(n.y<=bottom[i]+.0001) {
            const drag=Math.max(0,1-.68*Math.max(9.81*H,-incoming)/Math.max(.001,Math.hypot(v.x,v.z)));
            v.x*=drag; v.z*=drag; v.y=incoming< -1.1 ? -.13*incoming : 0;
        }
        // A projection out of a rapidly advancing bonnet is a position
        // correction. Don't convert it into unlimited vertical velocity.
        v.y=Math.min(v.y,5.6);
        v.clampLength(0,16);
        maxV=Math.max(maxV,v.lengthSq());
    }
    r.age+=H;
    r.restTime=maxV<.025 ? r.restTime+H : 0;
    if (r.restTime>.18) r.asleep=true;
}

export function advanceFall(r,dt,remaining,floor,obstacle) {
    if (remaining<=1.25) getUp(r,remaining,floor);
    else if (!r.asleep) {
        r.carry+=Math.min(dt,.25);
        while (r.carry+1e-9>=H) {
            integrate(r,floor,obstacle);
            r.carry-=H;
            if (r.asleep) break;
        }
    }
    r.x=(r.nodes[0].x+r.nodes[1].x)*.5;
    r.z=(r.nodes[0].z+r.nodes[1].z)*.5;
}

export function translateFall(r,x,z) {
    const a=x-r.x, b=z-r.z;
    if (!a && !b) return;
    for (const n of r.nodes) { n.x+=a; n.z+=b; }
    if (r.rise) {
        r.atX+=a; r.atZ+=b;
        for (const n of r.rise) { n.x+=a; n.z+=b; }
    }
    r.x=x; r.z=z; r.asleep=false; r.restTime=0;
}

// Ten dual records (rotation + translation) in crowd mesh coordinates. The
// same bone palette drives the colour, normal and shadow passes.
export function fallBones(r) {
    const {nodes:n,scale:s,bones}=r;
    torso(n);
    const body=q.setFromRotationMatrix(basis.makeBasis(dx,dy,dz));
    const ox=r.x, oy=(n[0].y+n[1].y)*.5-.9*s, oz=r.z;
    r.y=oy;
    function write(id,rot,pos,x,y) {
        rot.toArray(bones,id*8);
        tmp.set(x,y,0).applyQuaternion(rot);
        const i=id*8+4;
        bones[i]=(pos.x-ox)/s-tmp.x;
        bones[i+1]=(pos.y-oy)/s-tmp.y;
        bones[i+2]=(pos.z-oz)/s-tmp.z;
    }
    write(0,body,anchor.lerpVectors(n[0],n[1],.5),0,.9);
    const neck=anchor.lerpVectors(n[2],n[3],.5).addScaledVector(dy,.062*s);
    swing.setFromUnitVectors(dy,tmp.subVectors(n[4],neck).normalize()).multiply(body);
    write(1,swing,neck,0,1.492);
    const down=anchor.copy(DOWN).applyQuaternion(body);
    for (let i=0;i<4;i++) {
        const j=5+i*2;
        for (let l=0;l<2;l++) {
            const start=l===0?i:j, end=j+l;
            swing.setFromUnitVectors(down,tmp.subVectors(n[end],n[start]).normalize()).multiply(body);
            write(2+i*2+l,swing,n[start],rest[start][0],rest[start][1]);
        }
    }
    return bones;
}

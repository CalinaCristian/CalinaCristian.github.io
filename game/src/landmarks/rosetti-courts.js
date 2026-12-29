// Rosetti's school grounds (w253216276). The project record describes a
// concrete basketball court and grass pitch, no survey of the line markings.
// https://www.antena3.ro/economic/regio/p-liceul-teoretic-c-a-rosetti-bucuresti-infrastructura-moderna-pentru-invatamant-de-performanta-249229.html
// Retain the game's later aerial measurements, red/blue finish and playable
// hoop coordinates. Key markings, painted aggregate and wear are estimates.
import * as THREE from '../../vendor/three.module.min.js';

const TURF = [[28.8,-127.7], [50.9,-122.6], [43.3,-84.8], [21.2,-89.9]];
const NORTH = [[30.8,-143.6], [55.3,-137.2], TURF[1], TURF[0]];
const WEST = [[.8,-119], [19.8,-115.6], [19.4,-91], [.4,-94.6]];
const Y = .09;
const mid = (a,b) => [(a[0]+b[0])*.5, (a[1]+b[1])*.5];

// Signed distance to each oriented edge in the same model metres as the
// hoops and goals. A single opaque surface avoids z fighting and thin
// geometry breaking into dots at a shallow viewing angle.
function distances(q) {
    const num = x => x.toFixed(8);
    const edges = q.map(([x,z],i) => {
        const [a,c] = q[(i+1)%4], l = Math.hypot(a-x,c-z);
        return `dot(vec2(${num((z-c)/l)},${num((a-x)/l)}), vCourt - vec2(${num(x)},${num(z)}))`;
    });
    return 'vec4(' + edges.join(',') + ')';
}

export function courtMaterial() {
    const m = new THREE.MeshLambertMaterial();
    m.name = 'rosetti-courts';
    m.userData.shared = true;
    let grain;
    m.onBeforeCompile = sh => {
        if (!grain) {
            const bytes = new Uint8Array(128*128);
            let seed = 33;
            for (let i=0; i<bytes.length; i++) bytes[i] = (seed = Math.imul(seed,1664525)+1013904223) >>> 24;
            grain = new THREE.DataTexture(bytes,128,128,THREE.RedFormat);
            grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
            grain.generateMipmaps = true;
            grain.minFilter = THREE.LinearMipmapLinearFilter;
            grain.magFilter = THREE.LinearFilter;
            grain.anisotropy = 4;
            grain.needsUpdate = true;
        }
        sh.uniforms.uCourtGrain = { value:grain };
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vCourt;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCourt = position.xz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
            varying vec2 vCourt;
            uniform sampler2D uCourtGrain;
            float nearestCourtEdge(vec4 d) { return min(min(d.x,d.z),min(d.y,d.w)); }
            float sportsPaint(float d, float w) {
                float aa = max(.001, fwidth(d));
                return clamp((.5*(w+aa)-abs(d))/aa,0.,min(1.,w/aa));
            }
            vec2 courtLines(vec4 d) {
                float x = .5*(d.w-d.y), y = .5*(d.x-d.z), end = min(d.x,d.z)-1.2;
                float line = min(abs(nearestCourtEdge(d)-1.2),min(abs(y),abs(length(vec2(x,y))-1.68)));
                vec2 key = vec2(abs(x)-2.1,end-5.1);
                float arc = length(vec2(x,key.y))-1.68;
                line = min(line,min(abs(max(key.x,key.y)),abs(arc)));
                float ink = sportsPaint(max(1.2-nearestCourtEdge(d),line),.074);
                return vec2(ink,step(max(max(key.x,key.y),-end),0.));
            }`).replace('#include <color_fragment>', `#include <color_fragment>
            {
                vec4 turf = ${distances(TURF)};
                vec4 north = ${distances(NORTH)};
                vec4 west = ${distances(WEST)};
                float field = nearestCourtEdge(turf), edge = max(nearestCourtEdge(north),nearestCourtEdge(west));
                vec2 lines = max(courtLines(north.yzwx),courtLines(west));
                float x = .5*(turf.w-turf.y), y = .5*(turf.x-turf.z);
                float pen = max(abs(x)-6.,min(turf.x,turf.z)-6.9);
                float fieldLine = min(abs(field-.9),min(abs(y),min(abs(pen),abs(length(vec2(x,y))-3.))));
                float ink = max(lines.x,sportsPaint(max(.9-field,fieldLine),.10));
                float coarse = texture2D(uCourtGrain,vCourt*.0043).r-.5;
                float speck = texture2D(uCourtGrain,vCourt*.052).r-.5;
                float grit = texture2D(uCourtGrain,vCourt*.66).r-.5;
                float grass = smoothstep(-.025,.025,field);
                vec3 ground = mix(vec3(.047,.153,.341),vec3(.481,.099,.061)*(1.0-.22*lines.y),smoothstep(-.025,.025,edge));
                float pile = .94+.075*sin(y*2.3)+.16*speck+.17*coarse;
                ground = mix(ground,vec3(.061,.226,.052)*pile,grass);
                diffuseColor.rgb *= mix(ground,vec3(.862,.855,.764),ink*.94) *
                    (1.0+.13*coarse+.12*speck+(.31+.28*grass)*grit);
            }`);
    };
    m.customProgramCacheKey = () => 'rosetti-court-1';
    return m;
}

function hoopNet(b, hoop) {
    const { rim:[x,y,z], radius, wire } = hoop;
    const tau = Math.PI*2;
    const pt = (a, r, drop) => [x + r*Math.cos(a), y-drop, z + r*Math.sin(a)];
    const ring = new THREE.TorusGeometry(radius,wire,6,24).rotateX(Math.PI/2);
    b.geo(ring,'#ed640d',new THREE.Matrix4().makeTranslation(x,y,z));
    // Crossing cords taper to an open outlet. Shade the inside of the
    // weave so that it still reads against the white board in shadow.
    const radii = [radius,.211,.178,.155,.153];
    for (let i=0; i<12; i++) for (const side of [-1,1]) {
        const p = (row,k) => pt((i+row*.5*side)*tau/12 + k*.045, radii[row], row*.105);
        for (let j=0; j<4; j++) {
            const a=p(j,-1), c=p(j,1), d=p(j+1,1), e=p(j+1,-1);
            b.quad(a,c,d,e,'#fffcf3','m');
            b.quad(e,d,c,a,'#97918a','m');
        }
    }
}

function basketball(b, q, ends) {
    const [cx,cz] = mid(...ends);
    const court = { polygon:q, center:[cx,Y,cz], hoops:[] };
    for (const [x,z] of ends) {
        const len=Math.hypot(cx-x,cz-z), ux=(cx-x)/len, uz=(cz-z)/len, ry=Math.atan2(ux,uz);
        const P=(d,y,u=0) => [x+ux*d+uz*u,y,z+uz*d-ux*u];
        const hoop = { rim:P(2.65,3.045), radius:.23, wire:.015, board:P(2.4,3.125),
            normal:[ux,uz], width:1.8, height:1.05, thickness:.05 };
        court.hoops.push(hoop);
        const steel='#393f43';
        b.cyl(x,Y,z,.07,.085,3.35,steel,8);
        b.cyl(x,Y,z,.15,.17,.08,'#777a78',8);
        b.box(...P(1.2,3.2),.1,.1,2.4,steel,{ry});
        b.strut(P(.02,2.4),P(1.34,3.24),.061,.061,steel);
        b.box(...P(2.4,hoop.board[1]-hoop.height/2),hoop.width,hoop.height,hoop.thickness,'#f1f1e9',{ry});
        for (const [w,h,y,u] of [[.59,.04,3.035,0],[.59,.04,3.445,0],[.04,.45,3.035,-.275],[.04,.45,3.035,.275]])
            b.box(...P(2.43,y,u),w,h,.02,'#b6471d',{ry});
        b.box(...P(2.46,2.995),.13,.065,.085,'#e8590c',{ry});
        hoopNet(b, hoop);
    }
    return court;
}

export function rosettiCourts(b, offset) {
    const track = offset([NORTH[0],NORTH[1],TURF[2],TURF[3]],3.2);
    const [a,,,d] = track, z = WEST[1][1];
    // Follow the original outer track until it reaches the west playing
    // area. One outline seals the diagonal gap between the two surfaces.
    const outline = [...track,WEST[3],WEST[0],WEST[1],[a[0]+(d[0]-a[0])*(z-a[1])/(d[1]-a[1]),z]];
    b.cap(outline,Y,'#ffffff',[],1,'court');
    b.grounds.push(outline);
    const tin = offset(TURF,-.9);
    for (const [a,c] of [[tin[0],tin[1]],[tin[2],tin[3]]]) {
        const [x,z] = mid(a,c), len=Math.hypot(c[0]-a[0],c[1]-a[1]), ux=(c[0]-a[0])/len, uz=(c[1]-a[1])/len;
        const goal=(u,y,d) => [x+ux*u+uz*d,y,z+uz*u-ux*d];
        for (const s of [-1,1]) {
            b.cyl(...goal(s*1.5,Y,0),.043,.043,2,'#f1f2ed',8);
            b.strut(goal(s*1.5,Y+.03,.7),goal(s*1.5,Y+1.99,0),.037,.037,'#dadcd7');
            b.strut(goal(s*1.5,Y+.03,.7),goal(s*1.5,Y+.03,0),.046,.046,'#dadcd7');
        }
        b.strut(goal(-1.54,Y+2,0),goal(1.54,Y+2,0),.08,.08,'#f1f2ed');
    }
    b.basketballCourt = { courts:[
        basketball(b,NORTH,[mid(NORTH[1],NORTH[2]),mid(NORTH[3],NORTH[0])]),
        basketball(b,WEST,[mid(WEST[0],WEST[1]),mid(WEST[2],WEST[3])]),
    ] };
}

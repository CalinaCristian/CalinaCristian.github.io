// Pike Place side of the Triangle Building. See research/pike-triangle.md.
// The long restaurant deck and the sidewalk roof are one structure.
import { lerp, smooth, polyBox } from '../kit.js';
import { profile, SURVEY } from './pike-place-streets.js';

const ROSE = '#af6c62', FASCIA = '#793d39', IRON = '#372f32', BLUE = '#284879';

export function trianglePlan(data) {
    if (data.id !== 'pike-place') return;
    const get = id => data.buildings.find(b => b.id === id);
    const parent = get('w1190291980'), wing = get('w421508941'), roof = get('w1275882973');
    if (!parent?.hasParts || !wing?.part || wing.lv !== 2 || wing.h !== 7.6 || wing.minH ||
        roof?.k !== 'roof' || roof.layer !== 1 || roof.minH || roof.h || roof.lv) return;
    const same = (a,b) => a[0] === b[0] && a[1] === b[1];
    const p = roof.poly;
    if (p.length !== 10 || wing.poly.length !== 7 || !same(p[0],wing.poly[5]) || !same(p[9],wing.poly[6]) ||
        !wing.poly.every(v => parent.poly.some(a => same(v,a))) ||
        !same(p[5],[-93.4,-14]) || !same(p[6],[-118.3,-35.8])) return;
    return { wing, roof };
}

// The Post Alley band clips the narrow end of the Triangle and used to
// lift the paved walk by up to a metre. Carry the Pike Place grade to this
// shop wall only. Feather back into the building and stop short of the alley.
export function gradeTriangle(g, plan) {
    const p = plan.roof.poly, bounds = polyBox(p), [ax,az] = p[0];
    const dx = p[9][0]-ax, dz = p[9][1]-az, L = Math.hypot(dx,dz);
    const street = profile(SURVEY.pikePlace), alley = profile(SURVEY.postAlleyN);
    g.mod((x,z,h) => {
        if (x < bounds.x0-3 || x > bounds.x1+3 || z < bounds.z0-3 || z > bounds.z1+3) return h;
        const s = ((x-ax)*dx+(z-az)*dz)/L, n = ((x-ax)*dz-(z-az)*dx)/L;
        if (s < -4 || s > L+2 || n < -2.5 || n > 4.5) return h;
        const weight = smooth(-4,0,s) * (1-smooth(L,L+2,s)) * smooth(-2.5,-.7,n) *
            (1-smooth(3.3,4.5,n)) * smooth(3,4,alley.at(x,z).d);
        return lerp(h,street.at(x,z).y,weight);
    });
}

// The upper awning is continuous over the restaurant windows. Looking from
// Pike Place, both this wall and the outer beam run from right to left.
export function dressTriangle(ctx, b, sh, plan, f, at, box, y) {
    const p = plan.roof.poly, L = Math.hypot(p[6][0]-p[5][0],p[6][1]-p[5][1]);
    const ux = (p[6][0]-p[5][0])/L, uz = (p[6][1]-p[5][1])/L, yaw = Math.atan2(uz,-ux);
    const pos = (s,h,out=0) => [p[5][0]+ux*s+uz*out, y+h, p[5][1]+uz*s-ux*out];
    const trim = (s,h,out,w,t,d,col) => b.box(...pos(s,h,out),w,t,d,col,'paint',yaw);
    b.prism(p,y-.18,y,'#caa997','paint',{bottom:true});
    sh.prism(p,y-.18,y,'#888888','concrete',{bottom:true});
    trim(L/2,-.32,-.085,L,.35,.18,FASCIA);
    trim(L/2,-.16,.016,L,.10,.065,ROSE);
    trim(L/2,-.33,.013,L,.045,.055,ROSE);
    const awning = [at(f.L,y+3.48,.03),at(0,y+3.48,.03),at(0,y+2.98,.97),at(f.L,y+2.98,.97)];
    b.quad(...awning,BLUE,'paint');
    b.quad(...awning.slice().reverse(),BLUE,'paint');
    sh.quad(...awning,'#888888','concrete');
    box(f.L/2,y+2.8,.95,f.L,.19,.055,BLUE);
    box(f.L/2,y+2.8,.985,f.L,.035,.025,'#caa579');

    // One row of posts set inside the street edge, with clear space beneath
    // the deck. Sample each base separately on the sloping paving.
    const posts = 8;
    for (let i=0; i<posts; ++i) {
        const s = .42+i*(L-.84)/(posts-1), [x,,z] = pos(s,0,-.17), base = ctx.ground.heightAt(x,z);
        b.box(x,base-.06,z,.155,y-.14-base,.155,ROSE,'paint',yaw);
        sh.box(x,base,z,.155,y-.15-base,.155,'#888888','concrete',yaw);
        trim(s,-.46,-.17,.28,.13,.27,ROSE);
        trim(s,base-y-.03,-.17,.21,.26,.21,FASCIA);
        ctx.circle(x,z,.12,y-base,{y:base});
        for (const side of [-1,1]) if (i+side>=0 && i+side<posts) {
            b.rod(pos(s,-.80,-.165),pos(s+.54*side,-.21,-.165),.043,ROSE,'paint',5);
        }
    }
    // Thin iron rails round both exposed ends, including the projecting
    // southeast tip beyond the chamfer of the brick wing.
    for (let i=1; i<9; ++i) {
        const [x,z] = p[i], dx = p[i+1][0]-x, dz = p[i+1][1]-z, len = Math.hypot(dx,dz);
        const a = Math.atan2(dz,-dx), n = Math.ceil(len/.20);
        for (const h of [.09,.98]) b.box(x+dx/2,y+h,z+dz/2,len,.055,.055,IRON,'paint',a);
        for (let j=0; j<n; j++) b.box(x+dx*j/n,y,z+dz*j/n,.026,1,.026,IRON,'paint',a);
    }
    for (let i=0; i<12; ++i) {
        const s = (i+.5)*L/12, [x,,z] = pos(s,0,-1.26);
        // Cafe tables and paired red seats behind the railing.
        b.cyl(x,y,z,.052,.73,IRON,'paint',6);
        b.cyl(x,y+.72,z,.44,.055,'#a06849','paint',10);
        for (const side of [-1,1]) {
            trim(s+side*.64,.44,-1.26,.43,.05,.46,'#a43237');
            trim(s+side*.84,.45,-1.26,.045,.45,.46,'#ad3737');
            for (const d of [-1.43,-1.09]) trim(s+side*.66,0,d,.22,.44,.03,IRON);
        }
        const folded = i===3 || i===6 || i===10;
        b.cyl(x,y+.76,z,.022,1.95,'#705343','paint',6);
        if (folded) {
            b.cyl(x,y+1.24,z,.18,.52,'#c53c40','paint',8,.52);
            b.cyl(x,y+1.75,z,.105,.96,'#bd4844','paint',8,.34);
            b.cyl(x,y+1.69,z,.115,.085,'#ecd5b3','paint',8);
        } else {
            // Two-sided pitched fabric, seams and an overhanging valance.
            const peak = [x,y+2.67,z], edge = j => pos(s+1.14*Math.cos(j*Math.PI/4),2.19,-1.26+1.14*Math.sin(j*Math.PI/4));
            for (let j=0; j<8; ++j) {
                const a=edge(j), c=edge(j+1), lo=v=>[v[0],v[1]-.093,v[2]];
                b.quad(a,peak,c,c,j%2 ? '#c72e3c' : '#b3232c','paint');
                b.quad(c,peak,a,a,'#d72f37','paint');
                b.quad(c,a,lo(a),lo(c),'#a72029','paint');
                sh.quad(c,peak,a,a,'#888888','concrete');
            }
        }
        // Flower boxes hanging on the outside, with clustered blooms and
        // trailing foliage. Keep them in the same static material batch.
        const center = s+.29*Math.sin(i*3.7);
        trim(center,.52,.125,1.18,.28,.27,'#9e5937');
        trim(center,.76,.13,1.24,.07,.32,'#c07b55');
        for (let j=0; j<5; j++) {
            const u = center+(j-2)*.235, drop = .15*Math.sin(i*5+j*1.9);
            b.sphere(...pos(u,.82+drop*.3,.19),.18,.14,.15,j%2?'#55702c':'#354f29','paint',5,3);
            const col = ['#e95670','#f3c46b','#c03964','#faf0ce'][(i+j)%4];
            b.sphere(...pos(u,.95+drop*.4,.22),.096,.09,.08,col,'paint',5,3);
            b.sphere(...pos(u+.064,.89-drop*.5,.31),.069,.07,.06,col,'paint',4,3);
            if (j%2) {
                for (let k=0; k<4; k++) {
                    const r = .086-k*.012;
                    b.sphere(...pos(u+.053*Math.sin(3*k+i),.78-k*(.098-drop*.39),.32),r,.099,r,k%2?'#466728':'#739346','paint',4,3);
                }
            }
        }
    }
    const [x,,z] = pos(L/2,0,-1.3), gy = ctx.ground.heightAt(x,z);
    ctx.lampPoints.push({x,z,y:gy,h:y-gy-.34,noPost:true});
    return { posts, deckY:y, roof:plan.roof.id };
}

// The mapped entrance for 1520½ is at street level but its restaurant
// overlooks Mr. D's. Keep each OSM name in the shared sign atlas once.
export function triangleSign(terrace, host, biz) {
    if (!terrace || host !== 'w1190291980') return;
    if (biz.id==='n2397497100' && biz.name==="Mr. D's Greek Delicacies") {
        return { w:10.65, h:.78, out:.21, y:terrace.deckY-.64, level:0, bg:'#632d29', fg:'#f9e1b9' };
    }
    if (biz.id==='n2397497102' && biz.name==='Copacabana') {
        return { w:4.15, h:.54, out:.21, y:terrace.deckY+2.39, level:1, bg:'#852828', fg:'#fff0d4' };
    }
}

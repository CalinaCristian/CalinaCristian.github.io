// Terasa Start on Aleea Michael Jackson. See research/arcul-kiosk.md for
// the two street views and which details of the counter are estimates.
import { GeoBatch, inPoly } from '../kit.js';
import { signAtlas } from '../buc.js';
import { sourceRecord } from '../source-buildings.js';

export function prepareStartKiosk(ctx) {
    const b = ctx.data.buildings.find(r => r.id === 'w809899143');
    const shop = ctx.data.pois.find(r => r.id === 'n559591213');
    if (!b || b.poly.length !== 4 || b.part || b.hasParts || b.lv != null || b.h != null ||
        shop?.amenity !== 'fast_food' || !inPoly(shop.x, shop.z, b.poly)) return;
    ctx.skipBuildings.add(b.id);
    ctx.exclude.push(b.poly);
    return () => {
        const { datum:y, bottom } = sourceRecord(b, 0, ctx.ground);
        const batch = new GeoBatch(), signs = [];
        const red = '#b91d30', trim = '#e4e1d6';
        const apron = [];
        // Recess both serving bays into the actual footprint. The two rear
        // faces remain closed. Pick the street corner by position in case
        // the survey ring starts on another vertex.
        const corner = b.poly.reduce((a,p) => p[0] > a[0] ? p : a);
        const index = b.poly.indexOf(corner);
        const left = b.poly[(index+3)%4], right = b.poly[(index+1)%4];
        const front = left[1] > right[1] ? left : right;
        const side = left === front ? right : left;
        const back = b.poly[(index+2)%4];
        const inset = p => [p[0]+(back[0]-p[0])*.21,p[1]+(back[1]-p[1])*.21];
        batch.prism(b.poly,bottom,y+.16,'#706860');
        batch.prism(b.poly,y+.16,y+1.03,red,'paint');
        batch.prism([inset(front),inset(corner),inset(side),back],y+1.03,y+2.62,'#635142','paint');
        for (const p of [front,side]) {
            batch.prism([p,inset(p),back],y+1.03,y+2.62,trim,'paint');
        }
        batch.prism(b.poly,y+2.62,y+2.96,trim,'paint',{bottom:true});
        batch.prism(b.poly,y+2.96,y+3.48,red,'paint');
        batch.prism(b.poly,y+3.48,y+3.55,'#bcbebd','metal');
        batch.box(corner[0],y+1.03,corner[1],.15,1.59,.15,trim,'paint');
        batch.box(corner[0],y+2.95,corner[1],.38,.54,.38,red,'paint');
        for (const start of [front,side]) {
            const main = start === front;
            const [a,c] = main ? [front,corner] : [corner,side];
            const L = Math.hypot(c[0]-a[0],c[1]-a[1]), dx = (c[0]-a[0])/L, dz = (c[1]-a[1])/L;
            const yaw = Math.atan2(-dz,dx);
            const point = (u,v) => [a[0]+u*dx-v*dz,a[1]+u*dz+v*dx];
            const box = (u,v,h,w,d,t,col,key='paint') => {
                const [x,z] = point(u,v);
                batch.box(x,y+h,z,w,t,d,col,key,yaw);
            };
            // Sill, folded metal ledge, kick plate and slim canopy lip.
            box(L/2,0,.16,L,.085,.09,'#403c3d');
            box(L/2,0,.91,L,.085,.055,trim);
            box(L/2,-.07,1.03,L,.6,.07,'#c0c6c6','metal');
            box(L/2,.095,2.61,L,.24,.07,'#aeac9f');
            box(L/2,.12,2.95,L,.28,.54,red);
            box(L/2,.12,3.48,L,.31,.05,trim);
            const end = main ? .54 : L-.54;
            box(end,-.43,1.03,1.08,.86,1.59,trim);
            box(L/2,-.66,2.43,L-1.4,.08,.06,'#ffe5ae','glow');
            for (const u of [L*.3,L*.7]) box(u,-.05,1.1,.07,.1,1.52,trim);
            // Glass-front refrigerator, shelves and coloured bottle rows.
            const cooler = main ? 1.73 : L-1.73;
            box(cooler,-.42,1.1,1.14,.77,1.5,'#d0d4cc');
            box(cooler,-.02,1.16,1,.04,1.25,'#283739','glass');
            box(cooler,.025,2.42,1.03,.07,.12,'#b0d3cc');
            for (let row=0; row<4; row++) {
                box(cooler,.025,1.18+row*.3,.97,.075,.03,trim);
                for (let j=0; j<6; j++) {
                    const [x,z] = point(cooler+(j-2.5)*.15,.05);
                    batch.cyl(x,y+1.21+row*.3,z,.053,.2,['#828d57','#eda545','#804432','#97c1cb'][row],'paint',6,.8);
                }
            }
            // The shelving is set well behind the sill, leaving a clear
            // opening for the till on the left and the freezer on the right.
            const rack = main ? L*.62 : L*.38;
            box(rack,-1.39,1.04,2.58,.36,1.42,'#362d26');
            for (let i=0; i<3; i++) {
                const shelf = 1.16 + .405*i;
                box(rack,-1.19,shelf,2.6,.32,.05,'#ccc5ae','metal');
                for (let j=0; j<9; j++) {
                    const [x,z] = point(rack+(j-4)*.27,-1.16);
                    const colour = ['#829d6d','#eea339','#723e31','#81a9b9'][(i+j)%4];
                    batch.cyl(x,y+shelf+.05,z,.083,.22,colour,'paint',8);
                    batch.cyl(x,y+shelf+.27,z,.083,.065,colour,'paint',8,.42);
                    batch.cyl(x,y+shelf+.335,z,.035,.042,trim,'paint',8);
                    batch.cyl(x,y+shelf+.10,z,.085,.096,'#ebdfc3','paint',8);
                }
            }
            if (main) {
                box(3.2,-.04,1.1,.57,.38,.12,'#4d5356');
                box(3.2,-.13,1.22,.46,.15,.24,'#414144');
                box(3.2,-.04,1.28,.36,.035,.11,'#839683','glass');
                // Seasonal standing table on the service apron, away from
                // the mapped walks. The customer side faces the park path.
                const [tx,tz] = point(1.66,1.54);
                const floor = ctx.ground.heightAt(tx,tz);
                batch.cyl(tx,floor-.04,tz,.37,.11,red,'paint',16,.74);
                batch.cyl(tx,floor+.07,tz,.205,1,red,'paint',16,.85);
                batch.cyl(tx,floor+1.07,tz,.51,.08,red,'paint',24);
                batch.cyl(tx,floor+1.15,tz,.49,.012,trim,'paint',24);
                batch.cyl(tx,floor+1.16,tz,.028,1.42,trim,'metal',8);
                batch.cyl(tx,floor+2.51,tz,1.11,.14,red,'fabric',12);
                batch.cyl(tx,floor+2.65,tz,1.11,.46,red,'fabric',12,.045);
                for (let j=0; j<12; j++) {
                    const angle = j*Math.PI/6;
                    batch.rod([tx,floor+3.125,tz],[tx+1.112*Math.sin(angle),floor+2.65,tz+1.112*Math.cos(angle)],.012,trim,'fabric',4);
                }
                ctx.circle(tx,tz,.48,1.17,{source:shop.id});
            } else {
                box(4.4,.37,.08,1.48,.72,.91,trim);
                box(4.4,.38,.96,1.51,.74,.065,'#506065','glass');
                box(4.4,.742,.16,1.32,.046,.71,red);
                box(4.4,.743,.82,1.27,.055,.04,trim);
                const [fx,fz] = point(4.4,.37);
                ctx.box(fx,fz,.75,.37,yaw,{source:shop.id,h:1.03});
            }
            const [x,z] = point(L/2,.275);
            if (main) {
                signs.push({x,z,y:y+3.22,yaw,w:3.38,h:.45,text:shop.name,bg:red,fg:'#fff9e9',border:false});
                apron.push(point(-.75,0),point(L+.75,0),point(L+.75,3),point(-.75,3));
            }
        }
        ctx.painter.poly(apron,'#b8afa3','slab');
        const group = batch.build('terasa-start');
        group.userData.sourceId = b.id;
        ctx.add(group);
        const label = signAtlas(signs,{name:'terasa-start-sign',night:.45});
        if (label) ctx.add(label);
        ctx.poly(b.poly, {y0:bottom,y1:y+3.55,source:b.id});
        const x = (front[0]+corner[0])/2, z = (front[1]+corner[1])/2;
        return { id:'w29701978_b',x,z,half:5.2 };
    };
}

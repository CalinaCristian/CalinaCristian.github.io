// The three Pike Place wall segments share one inscription. The short
// sidewalk roof covers only the southeast end. See research/pike-returns.md.
import { distSeg, lerp } from '../kit.js';

const MARKET = 'w206858888', TEAL = '#216376', RED = '#af5244', CREAM = '#e5dcc6', WOOD = '#975829';
const SHOPS = [
    ['n2397497097', 2, 'bakery', '#faf1dc', '#9a3128'],
    ['n4331174951', 3, 'fish', '#f3e2bb', '#331c1a'],
    ['n2397497106', 4, 'produce', '#fff4df', '#316027'],
    ['n4287062122', 4, 'grocery', '#ffefd4', '#277668'],
];

export function sanitaryPlan(data) {
    if (data.id !== 'pike-place') return;
    const host = data.buildings.find(b => b.id === MARKET), roof = data.buildings.find(b => b.id === 'w1275882971');
    if (host?.lv !== 3 || host.h !== 10.9 || host.poly.length !== 8 || roof?.k !== 'roof' ||
        roof.layer !== 1 || roof.poly.length !== 7 || roof.h || roof.minH) return;
    const p = host.poly;
    if ([2,3,4].some(i => Math.hypot(p[i][0]-roof.poly[7-i][0],p[i][1]-roof.poly[7-i][1]) > .01) ||
        Math.hypot(p[5][0]+95.2,p[5][1]+29.9) > .01) return;
    const shops = {};
    for (const [id,edge,type,bg,fg] of SHOPS) {
        const poi = data.pois.find(v => v.id === id);
        if (!poi) return;
        const a = p[edge], c = p[edge+1], pos = distSeg(poi.x,poi.z,...a,...c);
        if (pos.d > 3 || pos.t < .1 || pos.t > .9) return;
        shops[type] = { id, edge, u: Math.hypot(pos.cx-a[0],pos.cz-a[1]), bg, fg };
    }
    return { host, roof, shops };
}

export function sanitarySign(detail, wall, item) {
    if (!detail || wall.host.id !== MARKET || wall.lv || wall.i < 2 || wall.i > 4) return;
    const shop = Object.values(detail.shops).find(s => s.id === item.biz.id && s.edge === wall.i);
    // Smaller plaques for tenants behind the counters.
    if (!shop) return { w:1.6, h:.26, above:2.48, out:-.43 };
    return { u:shop.u, w:wall.i===2 ? 3 : 3.5, h:.46, above:2.98, out:.24, bg:shop.bg, fg:shop.fg };
}

// +u runs to the left as seen from Pike Place. The room behind the openings
// sits inside the original solid collision polygon.
export function dressSanitary({ctx,b,sh,at,box,f,edge,roofY:y,low,wall,detail,tables,stats,letters}) {
    const L = f.L, count = edge-1, bay = L/count, screen = y-8.92;
    const floor = u => lerp(f.gA,f.gB,u/L);
    const solid = (u,h,w,t) => box(u,h,-.65,w,t,1.30,wall,'pp-stucco');
    const cloth = (u,w,h,drop,d) => {
        const p = [at(u+w/2,h,.015),at(u-w/2,h,.015),at(u-w/2,h-drop,d),at(u+w/2,h-drop,d)];
        b.quad(...p,RED,'fabric'); b.quad(...p.reverse(),RED,'fabric');
        sh.quad(...p,'#888888','concrete');
        box(u,h-drop-.11,d,w,.12,.044,'#8b3932');
    };
    box(L/2,low,-1.32,L,y-low,.05,'#5a4738');
    solid(L/2,y-.52,L,.52);
    solid(L/2,y-4.60,L,1.07);
    solid(L/2,screen,L,1.60);
    for (let i=0; i<count; i++) {
        const u=(i+.5)*bay, w=bay-1.09;
        for (const s of [-1,1]) {
            const c=u+s*(bay-.545)/2;
            solid(c,y-3.53,.545,3.01);
            solid(c,y-7.32,.545,2.72);
        }
        // Recessed balconies with two rails and a blind behind the opening.
        box(u,y-3.53,-1.23,w,2.47,.09,'#36444a');
        for (let j=1;j<4;j++) box(u+(j/4-.5)*w,y-3.53,-1.16,.062,2.47,.08,TEAL);
        for (const h of [.49,1.02]) box(u,y-3.53+h,-.09,w,.052,.065,TEAL);
        box(u,y-3.53,-.09,.048,1.06,.064,TEAL);
        box(u,y-1.32,-.88,w,.10,.44,RED);
        if ((i+edge)%2) {
            box(u+.32,y-3.53,-.42,1.47,.33,.36,'#9b4d36');
            for (let j=0;j<6;j++) b.sphere(...at(u-.27+j*.24,y-3.14,-.42),.20,.17,.20,j%2?'#426e47':'#719657','paint',5,3);
        }
        // Three casements, each with a clear top light over smaller panes.
        box(u,y-7.32,-.095,w,2.72,.08,'#ffffff','pp-win');
        for (let j=0;j<=9;j++) box(u+(j/9-.5)*w,y-7.32,.005,j%3 ? .031 : .102,j%3 ? 2.08 : 2.72,.10,TEAL);
        for (const h of [0,.69,1.38,2.07]) box(u,y-7.32+h,.012,w,h===2.07 ? .10 : .043,.11,TEAL);
        cloth(u,w+.10,y-4.53,edge===2 ? .81 : .20,edge===2 ? 1.42 : .44);
        stats.windows += 2;
        detail.balconies++;
    }
    if (edge === 3) {
        // One title spanning two nearly parallel edges.
        const lettering={text:'SANITARY PUBLIC MARKET',color:'#a13930',h:.93,fromTop:4.05,out:.13,width:21.7};
        letters.push({S:{lettering},f,roofY:y,u:11.3});
    }
    box(L/2,low,-.64,L,Math.min(f.gA,f.gB)-low,1.29,'#7a5341');
    detail.ceiling = screen;
    const lanes = edge===2 ? 1 : edge===3 ? 2 : 4;
    for (let i=0;i<=lanes;i++) {
        const u=i*L/lanes;
        box(u,low,-.55,.19,screen-low,1.32,CREAM);
        if (i===lanes) continue;
        const c=u+L/lanes/2, w=L/lanes-.19;
        box(c,screen-.24,-.08,w,.24,.34,edge===2?WOOD:'#827d77');
        box(c,screen-.10,-.69,w,.08,1.05,'#ffdd9a','glow');
        box(c,low,-1.22,w,screen-low,.07,edge===3?'#ae8860':'#704532');
        for (let j=0; j<4; j++) box(c,screen-.16-j*.31,-1.14,w,.08,.09,'#a67e56');
    }
    if (edge===2) {
        const h=floor(L/2);
        // Two oak cases, each with a narrow transom and four pastry trays.
        box(L/2,h+2.54,-.035,L-.22,.85,.16,CREAM);
        for (const u of [1.48,3.72]) {
            box(u,h-.12,-.4,2.21,.56,1.11,CREAM);
            box(u,h+.40,-.78,2.21,2.18,.06,'#dda965');
            for (const s of [-1,0,1]) box(u+s*1.06,h+.43,.09,.082,2.16,.14,WOOD);
            box(u,h+2.51,-.12,2.22,.15,.58,WOOD);
            for (let j=0;j<4;j++) {
                const v=h+.45+j*.49;
                box(u,v,-.43,2.09,.045,1.04,'#c6955b');
                box(u,v+.36,-.67,2.04,.023,.04,'#ffcb83','glow');
                for(let k=0;k<7;k++){
                    const p=u+(k-3)*.28;
                    const dark=(j+(u>2?2:0))%4;
                    if (dark===3) {
                        box(p,v+.048,-.20,.241,.152,.34,'#8b4928');
                        box(p,v+.20,-.20,.243,.025,.34,'#f4dba3');
                    } else {
                        const col=['#efae52','#a96035','#d88638'][dark], r=dark===0 ? .088 : .133;
                        b.sphere(...at(p,v+.05+r,-.23),.128,r,.21,col,'paint',7,4);
                        if (dark===1) for (const dz of [-.13,-.02,.09]) box(p,v+.287,dz-.21,.136,.015,.024,'#e7b476');
                    }
                    if (k%3===0) box(p,v+.045,.09,.18,.097,.018,'#fff0cc');
                }
            }
        }
    } else if (edge===3) {
        const u=detail.shops.fish.u+1.82, [x,,z]=at(u,0,.41), base=ctx.ground.heightAt(x,z);
        detail.tray={x,y:base,z,yaw:f.yaw,pendants:true};
        box(u,base-.12,.41,3.24,.84,1.07,'#798788','steel');
        ctx.box(x,z,1.63,.55,f.yaw,{prop:true,h:1.07});
        for (let i=0;i<5;i++) {
            const c=1.1+i*1.84;
            b.rod(at(c,screen,-.51),at(c,screen-.54,-.51),.016,'#49372c','metal',4);
            b.cyl(...at(c,screen-.68,-.51),.21,.16,'#e7d7bc','paint',9,.26);
            b.cyl(...at(c,screen-.69,-.51),.18,.03,'#ffe4a3','glow',9);
        }
        for (const [c,w] of [[2.3,3.88],[8.08,3.1]]) {
            const h=floor(c);
            box(c,h-.1,-.62,w,1.14,.95,'#7f8785','steel');
            box(c,h+1.04,-.62,w,.11,1.0,'#d4d2c6');
            // Chilled steel case, pale fish cuts, dividers and card clips.
            box(c,h+1.15,-.57,w,.10,.79,'#e9eeee');
            for (let j=0; j<5; ++j) {
                const q=c+(j-2)*w/5;
                box(q,h+1.25,-.55,w/5-.1,.12,.52,j%2?'#f19866':'#f3dec7');
                box(q,h+1.19,-.25,.12,.25,.018,'#4a4142');
                box(q,h+1.38,-.234,.31,.15,.023,'#fff3d9');
            }
            for (const s of [-1,1]) box(c+s*(w/2-.03),h+1.15,-.18,.06,.57,.06,'#c8c9c8');
            box(c,h+1.70,-.18,w,.07,.07,'#d6d3c5');
            box(c,h+1.65,-.25,w,.035,.04,'#ffebcb','glow');
            for (const s of [-1,1]) {
                const q=c+s*.78;
                box(q,h+1.88,-1.1,1.4,.91,.07,'#fff1cb');
                box(q,h+2.62,-1.04,.93,.065,.06,'#9e2e2c');
                for (let j=0;j<5;j++) box(q-.11+.05*(j%2),h+2.02+j*.113,-1.04,.86+.10*(j%2),.038,.038,'#42322a');
            }
        }
        stats.stalls++;
    } else {
        const {produce,grocery}=detail.shops;
        for (const sign of [produce,grocery]) {
            const c=sign.u,w=sign===produce?8.9:7.7;
            cloth(c,w,screen+.55,.84,2.27);
            for (const side of [-1,1]) b.rod(at(c+side*w*.46,screen+1.22,.04),at(c+side*w*.46,screen-.29,2.24),.019,'#625e58','metal',5);
        }
        for (const c of [produce.u-2.06,produce.u+2.06]) {
            const [x,,z]=at(c,0,.53), h=ctx.ground.heightAt(x,z);
            // Stock crates behind the stands and suspended strings of peppers.
            for (let i=0;i<4;i++) {
                const q=c+(i-1.5)*.95;
                for (let j=0;j<=i%3;j++) {
                    box(q,h+1.15+j*.34,-.67,.92,.25,.69,'#94663b');
                    box(q,h+1.29+j*.34,-.31,.44,.045,.033,'#442f1b');
                    box(q,h+1.39+j*.34,-.66,.83,.09,.52,i%2?'#b6a235':'#a14b28');
                }
                const s=q-.09;
                b.rod(at(s,screen,-.6),at(s,h+2.37,-.6),.018,'#594826','wood',4);
                for(let j=0;j<6;j++) b.cyl(...at(s+.063*(j%2),h+2.31+j*.12,-.6),.036,.16,
                    ['#9b3623','#dc7429','#a62320','#698333'][(i+j)%4],'paint',6,2.7);
            }
            tables.add(b,{x,y:h,z,yaw:f.yaw,w:3.66,kind:'produce',seed:c<produce.u?52:53});
            ctx.box(x,z,1.86,.60,f.yaw,{prop:true,h:1.05});
            sh.box(x,h,z,3.66,.88,1.1,'#888888','concrete',f.yaw);
            stats.stalls++;
        }
        for (const c of [grocery.u-2.2,grocery.u+2.3]) {
            const h=floor(c);
            box(c,h-.21,-.44,3.23,.72,.95,'#63513a');
            for(let j=0;j<5;j++) {
                const v=h+.5+j*.35;
                box(c,v,-.41,3.22,.055,.91,WOOD);
                for(let k=0;k<12;k++) {
                    const q=c+(k-5.5)*.253, tint=['#b85b35','#dfb03e','#56714c','#a93627'][(Math.floor(k/3)+j)%4];
                    b.cyl(...at(q,v+.055,-.14),.11,.262,tint,'paint',7);
                    box(q,v+.14,-.032,.14,.10,.02,'#eed8a2');
                }
            }
        }
    }
}

// White trim, blue-green coping and a suspended striped valance on the
// outer edge of the existing roof. Keep the sidewalk clear.
export function sanitaryCover(ctx,b,sh,roof) {
    const [p,q]=roof.poly, dx=q[0]-p[0], dz=q[1]-p[1], L=Math.hypot(dx,dz);
    const yaw=Math.atan2(-dz,dx), ux=dx/L, uz=dz/L;
    const y=ctx.ground.heightAt(...p)+3.59;
    const at=(u,h,v=0)=>[p[0]+ux*u+uz*v,y+h,p[1]+uz*u-ux*v];
    const trim=(u,h,v,w,t,d,col)=>b.box(...at(u,h,v),w,t,d,col,'paint',yaw);
    b.prism(roof.poly,y-.22,y,CREAM,'paint',{bottom:true});
    sh.prism(roof.poly,y-.22,y,'#888888','concrete',{bottom:true});
    trim(L/2,-.33,0,L,.33,.15,CREAM);
    trim(L/2,-.04,0,L,.10,.17,'#185563');
    trim(L/2,-.20,0,L,.035,.185,'#998679');
    for (let i=0;i<4;i++) {
        const s=.26+i*(L-.52)/3,[x,,z]=at(s,0,-.13), base=ctx.ground.heightAt(x,z);
        trim(s,base-y-.04,-.13,.15,y-base-.20,.15,CREAM);
        ctx.circle(x,z,.10,y-base,{y:base});
        if (i<2) for (let k=0;k<10;k++) {
            const w=(L-.52)/30;
            trim(s+(k+.5)*w,-.88,-.095,w,.55,.038,k%2?'#325e57':'#f2debf');
        }
    }
    // Planters and the blue pig on the roof, distinct from Rachel at the clock.
    for (const u of [1.95,5.63]) {
        trim(u,.025,-.36,3.1,.24,.53,'#456e69');
        for(let k=0;k<13;k++) {
            const s=u+(k-6)*.228;
            b.sphere(...at(s,.32,-.36),.19,.19,.23,k%2?'#405b39':'#6c8340','paint',6,4);
            b.sphere(...at(s,.46+.06*Math.sin(k*2),-.27),.128,.119,.12,k%3?'#cd436a':'#ead0a3','paint',6,4);
        }
    }
    const blue='#739eac';
    trim(9.32,.01,-.52,2.6,.09,.84,'#3c5052');
    for(const side of [-1,1]) for(const d of [-.33,-.70]) trim(9.35+.57*side,.10,d,.123,.50,.13,blue);
    b.rod(at(8.88,.77,-.52),at(9.83,.77,-.52),.48,blue,'paint',12,.43);
    for(const s of [8.88,9.83]) b.sphere(...at(s,.77,-.52),.43,.46,.43,blue,'paint',10,7);
    b.sphere(...at(10.24,.69,-.52),.34,.34,.34,'#558b9c','paint',9,6);
    b.rod(at(10.38,.60,-.52),at(10.74,.58,-.52),.176,blue,'paint',8,.12);
    for(const d of [-.32,-.72]) {
        b.cyl(...at(10.2,.95,d),.10,.23,blue,'paint',5,.04);
        b.sphere(...at(10.41,.76,d===-.32?-.248:-.792),.038,.04,.04,'#1d3439','paint',5,3);
    }
}

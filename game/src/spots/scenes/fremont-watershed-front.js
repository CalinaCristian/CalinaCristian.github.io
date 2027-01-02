// South elevation of Watershed at 900 N 34th. See research/fremont-watershed.md.
import { GeoBatch, mat } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const black='#272b31', graphite='#373e46', stone='#d1cdc4', white='#e3e1dc', amber='#ad7547';
const wood=['#bf8855','#ac7545','#b47c4e','#c5915c','#af7a4a'];

// Faces run left to right when viewed from the street. Openings use a
// single pane and projecting frames, without any new texture or lights.
function face(batch,a,b,base) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]), u=(b[0]-a[0])/L, v=(b[1]-a[1])/L;
    const yaw=Math.atan2(-v,u);
    const p=(x,y,d)=>[a[0]+x*u-d*v,base+y,a[1]+x*v+d*u];
    const panel=(x,y,w,h,col,d=.06,key='paint')=>batch.quad(
        p(x,y,d),p(x+w,y,d),p(x+w,y+h,d),p(x,y+h,d),col,key);
    const box=(x,y,w,h,col,d,s=d/2)=>batch.box(...p(x+w/2,y,s),w,h,d,col,'paint',yaw);
    function soffit(start,end,y,depth,inner=0) {
        // Timber boards below the thin metal lip.
        const n=Math.ceil((end-start)/.42), w=(end-start)/n;
        for(let i=0;i<n;i++) {
            const s=start+w*i;
            batch.quad(p(s,y,inner),p(s+w,y,inner),p(s+w,y,depth),p(s,y,depth),wood[i%5],'paint');
        }
        box(start,y+.016,end-start,.21,black,depth-inner,(inner+depth)/2);
        box(start,y-.03,end-start,.13,graphite,.078,depth+.015);
    }
    return {L,panel,box,soffit,p};
}

function curtain(f,rows,modules,tint,left,right) {
    const n=modules*3, width=(right-left)/n;
    for(let j=0;j<rows.length-1;j++) {
        const y=rows[j], h=rows[j+1]-y;
        for(let i=0;i<n;i++) {
            const x=left+i*width;
            f.panel(x,y,width,h,(i+3*j)%7 ? tint : '#788894',.10,'glass');
            if(i%3===0) {
                // Narrow opening lights within the wider fixed bays.
                f.panel(x+.12,y+.55,width*.58,h-1.30,black,.128);
                f.panel(x+.18,y+.63,width*.58-.12,h-1.46,'#75898f',.146,'glass');
            }
        }
        f.panel(left,y,right-left,.52,graphite,.166);
        f.box(left,y+.48,right-left,.076,black,.22);
        f.panel(left,y+h-.70,right-left,.064,black,.17);
    }
    for(let i=0;i<=n;i++) f.box(left+i*width-.038,rows[0],.076,rows.at(-1)-rows[0],black,.216);
    f.box(left,rows.at(-1)-.14,right-left,.14,black,.24);
}

export function watershedFront(ctx,host,support) {
    // Called only after the complete equipment/deck match and source bake.
    const tint=spotWallColour(host);
    if (!tint || host.c || host.mat!=='glass' || !support || support.source!==host.id ||
        !Number.isFinite(support.top) || !Number.isFinite(support.minHeight)) return;
    const batch=new GeoBatch(), r=host.poly, top=support.top, low=support.minHeight-top;
    const front=face(batch,r[1],r[0],top), entry=face(batch,r[10],r[9],top);
    const cheek=face(batch,r[0],r[10],top), ret=face(batch,r[2],r[1],top);
    const beam=-18.30, crown=-1.75, split=-22.82;
    // Primary curtain and the stepped-back eastern bay. The return is
    // the actual short OSM edge between the two parallel south walls.
    curtain(front,[beam,-14.18,-10.05,-5.92,crown],6,tint,0,front.L);
    curtain(cheek,[beam,-14.18,-10.05,-5.92,crown],1,tint,0,cheek.L);
    curtain(ret,[beam,-14.18,-10.05,-5.92,crown],2,tint,0,ret.L);
    front.panel(0,crown,front.L,-crown,graphite,.08);
    cheek.panel(0,crown,cheek.L,-crown,graphite,.08);
    ret.panel(0,crown,ret.L,-crown,graphite,.08);
    front.soffit(-.48,front.L+.02,-.24,1.42);
    front.soffit(0,front.L,beam-.21,.77);
    ret.soffit(0,ret.L,-.24,.48);
    entry.soffit(-.06,entry.L+.16,-.24,1.42+cheek.L);
    entry.panel(0,beam,entry.L,-beam,white,.045);
    curtain(entry,[beam+.83,-13.86,-10.25,-6.65,-3.06],2,tint,.32,entry.L-1.10);
    for(let j=0;j<8;j++) entry.panel(entry.L-1.08,beam+.84+j*1.80,1.08,.028,stone,.08);
    entry.box(.01,beam,.28,-beam,stone,.23);
    entry.box(entry.L-.13,beam,.13,-beam,stone,.21);

    // Five concrete piers divide two levels into four glazed bays.
    const width=front.L/4;
    front.panel(0,low,front.L,beam-low,black);
    for(let i=0;i<4;i++) {
        const x=i*width+.66, w=width-1.32;
        front.panel(x,low,w,split-low-.26,'#666e6c',.103,'glass');
        front.panel(x,split+.34,w,beam-split-.62,'#647886',.103,'glass');
        for(let j=1;j<4;j++) front.box(x+w*j/4-.052,low,.104,beam-low,black,.175);
        front.box(x,split-.31,w,.26,black,.88);
        front.box(x,split-.32,w,.037,amber,.82);
        front.box(x+w/2-.22,split-.356,.44,.05,'#ffdeb2',.30,.43);
        front.box(x,split-1.21,w,.088,black,.19);
        for (const dir of [-1,1]) front.box(x+w/2+dir*.18-.025,split-3.1,.05,.75,stone,.075,.19);
        for(let j=0;j<=2;j++) front.box(x+w*j/2-.023,split-.08,.046,.6,graphite,.073,.80);
    }
    for(let i=0;i<=4;i++) {
        const x=i===0 ? 0 : i*width-.56, w=i===0 || i===4 ? .56 : 1.12;
        front.box(x,low,w,beam-low,stone,.35);
        for(let j=1;j<6;j++) front.panel(x,beam-1.48*j,w,.022,'#b7b1a7',.37);
        front.box(x+w/2-.08,split-1.2,.16,.48,black,.11,.393);
    }
    ret.panel(0,low,ret.L,beam-low,black);
    for(let i=0;i<5;i++) {
        const w=ret.L/5;
        ret.panel(i*w+.09,low,w-.18,beam-low-.2,'#657584',.08,'glass');
    }
    ret.box(0,split,ret.L,.25,stone,.18);
    ret.box(ret.L-.4,low,.4,beam-low,stone,.17);
    // The two halves of the folding copper screen carry a radial motif.
    // Individual wedges sit behind the black vertical channels.
    const L=entry.L;
    entry.panel(0,low,L,beam-low,black,.056);
    const screen=L-1.48, mid=screen/2+.22, y=beam-4.92, half=3.13;
    entry.panel(.22,low,screen,y+half-low,'#865138',.099);
    for (let j=0;j<24;j++) {
        const pt=(i,k)=>{
            const a=i*Math.PI/12, dx=Math.cos(a),dy=Math.sin(a), len=k/Math.max(Math.abs(dx),Math.abs(dy));
            return entry.p(mid+len*dx*screen/2,y+len*dy*half,.123);
        };
        batch.quad(pt(j,.10),pt(j,1),pt(j+.45,1),pt(j+.45,.10),'#663c2c','paint');
    }
    entry.box(.22,y-.044,screen,.088,graphite,.17);
    for(let i=0;i<=4;i++) entry.box(.22+screen*i/4-.052,low,.104,beam-low,black,.16);
    entry.box(L-1.1,low,1.10,beam-low,stone,.28);
    entry.soffit(0,L,beam-.23,1.27);
    // The visit road extract stops at the bridge. Only paint the sidewalk
    // immediately under the documented street elevation and recessed entry.
    const plan=(s,d)=>{const [x,,z]=front.p(s,0,d);return [x,z];};
    ctx.painter.poly([plan(-1.7,-.2),r[0],r[10],r[9],plan(28.7,4.45),plan(-1.7,4.45)],'#b9b6ac','slab');
    const group=batch.build('watershed-front',{matOverrides:{glass:mat('glass',{roughness:.28,metalness:.46,envMapIntensity:.85})}});
    group.userData.source=host.id;
    ctx.add(group);
}

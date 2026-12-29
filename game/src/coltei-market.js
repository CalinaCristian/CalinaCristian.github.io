import { rgb } from './geobuild.js';
import { GROCERY } from './shop-furniture.js';

// ARCEN record 12849, Strada Colței 22. Metres from the shop centre,
// +X to the viewer's right, +Z out towards the street.
export function marketUpperFloor(w,h,box,disc) {
    const plaster = '#d4cfc2', frame = '#f0eae0', trim = '#a29b90', metal = '#635e58';
    box(0,h-.06,.025,w-.02,3.19,.055,plaster);
    box(0,h+2.97,.085,w-.01,.12,.16,trim);
    box(0,h+3.03,.113,w,.08,.18,frame);
    for (const s of [-1,1]) {
        const x=s*.83, y=h+.96;
        box(x,y-.05,.069,1.38,1.95,.05,trim);
        box(x,y,.096,1.25,1.84,.042,frame);
        const post=x+s*.15;
        box(x,y+.07,.123,1.10,1.69,.02,'#516266');
        box(x,y+1.26,.15,1.13,.065,.05,frame);
        box(post,y+.07,.15,.055,1.19,.05,frame);
        box(x,y-.065,.139,1.4,.075,.23,frame);
        const u=x+s*.04;
        for (const d of [-.22,.22]) box(u+d,h+.28,.214,.047,.058,.39,metal);
        box(u,h+.34,.243,.73,.51,.35,s<0?'#aca597':'#cbc8bb');
        disc(u-.05,h+.598,.427,.202);
        for (let j=-3;j<=3;j++) box(u-.05,h+.58+j*.05,.44,2*Math.sqrt(.04-j*j*.0025),.012,.012,trim);
        box(u+.226,h+.716,.43,.09,.036,.02,'#87817e');
    }
    box(0,h+.19,.075,w,.038,.046,metal);
    box(-1.37,h+.195,.082,.036,.39,.042,metal);
    box(0,h+.02,.10,w,.082,.12,trim);
}

// The drive uses cell batches and a separate text atlas. Retain a solid
// wall behind the display and use its outward normal for every fitting.
export function districtMarket(mb,bays,{ax,az,bx,bz,nx,nz,L,y0,h},wall) {
    if (nz>-.97 || L<3.55 || L>3.75 || Math.abs(h-6.4)>.01) return null;
    const x=(ax+bx)/2, z=(az+bz)/2, yaw=Math.atan2(nx,nz);
    const point=(u,y,d)=>[x+u*nz+d*nx,y,z-u*nx+d*nz];
    const box=(u,y,d,w,r,depth,col)=>mb.box(...point(u,y,d),w,r,depth,yaw,rgb(col));
    mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall);
    marketUpperFloor(L,3.2,box,(u,y,d,r)=>{
        const edge=i=>point(u+r*Math.sin(i*Math.PI/8),y+r*Math.cos(i*Math.PI/8),d);
        for(let i=0;i<16;i++) mb.face3(point(u,y,d),edge(i),edge(i+1),rgb('#41403d'),[nx,0,nz]);
    });
    box(0,.18,.05,3.29,2.22,.11,'#342e29');
    box(0,2.4,.292,3.36,.058,.55,'#615c56');
    box(0,2.46,.064,3.31,.54,.13,'#f7f5ed');
    box(1.12,.19,.114,.92,2.14,.04,'#252526');
    box(.84,1.03,.157,.035,.36,.064,'#a58a54');
    box(-.493,.32,.116,2.15,1.93,.026,'#3b4242');
    const [px,py,pz]=point(-.493,.32,.139);
    bays.push({x:px,y:py,z:pz,yaw,width:2.15,height:1.93,slot:GROCERY,framed:true,fixedLayout:true});
    return {x:x+nx*.14,z:z+nz*.14,nx,nz,width:3.26,height:.50,centreY:2.73};
}

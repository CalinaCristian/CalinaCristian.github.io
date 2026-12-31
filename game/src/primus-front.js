// Strada Crișului entrance, ARCEN 6184. Only the silver-clad west
// elevation is visible in the survey. Keep other walls on the district path.
import { rgb, shadeRgb } from './geobuild.js';
import { SHOWROOM, SIDE_DISPLAY } from './shop-furniture.js';

export function primusFront(mb,detail,bays,{ax,az,bx,bz,nx,nz,L,y0,h},wall,tenants) {
    const x=(ax+bx)/2, z=(az+bz)/2;
    if (nx>-.999 || Math.abs(L-10.824)>.035 || Math.hypot(x+346.259,z-566.729)>.06 ||
        Math.abs(h-7)>.01 || y0>.2 || tenants?.length!==1 || tenants[0].id!==SHOWROOM+1) return null;
    const yaw = Math.atan2(nx,nz);
    // Distances from the left end as seen from the pavement.
    const p = (u,y,d)=>[x+(u-L/2)*nz+d*nx, y, z-(u-L/2)*nx+d*nz];
    const panel=(u,y,w,r,d,c,builder=mb)=>{
        const [a,,b]=p(u,0,d), [e,,f]=p(u+w,0,d);
        builder.wall(a,b,e,f,y,y+r,nx,nz,c);
    };
    const box=(u,y,w,r,front,depth,c)=>detail.box(...p(u+w/2,y,front-depth/2),w,r,depth,yaw,c);
    const joint=shadeRgb(wall,.69), trim=shadeRgb(wall,1.12), frame=rgb('#66717b');
    const blue = '#203e8a', left=2.52, width=7.22;
    mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall);
    panel(0,y0,L,.74-y0,.013,frame);
    for (const y of [.74,1.64,2.54,3.44,4.5,5.94]) panel(0,y,L,.019,.015,joint,detail);
    for (const u of [.18,left,6.13,left+width,L-.19]) panel(u,.74,.018,6.22,.019,joint,detail);
    box(0,h-.077,L,.077,.143,.146,trim);
    panel(.192,3.44,left-.192,h-3.52,.031,rgb(blue));
    panel(.192,4.134,left-.192,.027,.048,rgb('#102867'),detail);
    // Six upper lights with blinds partway down the glass.
    panel(left,4.49,width,1.47,.042,frame);
    const pitch=(width-.06)/6;
    for(let i=0;i<6;i++){
        const u=left+.065+i*pitch, w=pitch-.07;
        panel(u,4.56,w,1.31,.058,rgb(i===5?'#8c9da4':'#394650'));
        const drop=[.09,.27,.36,.24,.33,.07][i];
        panel(u,5.87-drop,w,drop,.074,rgb('#77848c'),detail);
    }
    box(left-.033,4.449,width+.066,.064,.161,.166,trim);
    // One continuous room behind the glazing. The metal bars are in
    // front of the reveal and stay aligned while looking along the glass.
    panel(left,.74,width,2.70,.041,rgb('#23313d'));
    const [px,py,pz]=p(left+width/2,.785,.075);
    bays.push({x:px,y:py,z:pz,yaw,width,height:2.59,slot:SHOWROOM,mappedLayout:SIDE_DISPLAY,framed:true});
    for(let j=0;j<=4;j++) box(left+width*j/4-.032,.74,.064,2.70,.135,.095,frame);
    for(const y of [.74,3.368]) box(left,y,width,.072,.146,.104,trim);
    box(left+.19,1.58,.037,.55,.209,.082,trim);
    // Four step nosings below the entrance, confined to its left end.
    for(let j=0;j<4;j++){
        const y=y0+j*(.74-y0)/4, rise=(.74-y0)/4, depth=1.11-.27*j;
        box(1.48,y,4.16,rise-.03,depth,depth+.005,joint);
        box(1.46,y+rise-.03,4.2,.03,depth+.028,depth+.025,wall);
    }
    const [sx,centreY,sz]=p((.192+left)/2,6.04,.067);
    return {x:sx,z:sz,nx,nz,width:1.96,height:.43,centreY,blue};
}

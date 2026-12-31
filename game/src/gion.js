// Str. George-Ionescu Gion 13, ARCEN 20768. See research/gion.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE, TILE_GRID } from './world-shared.js';

const timber=rgb('#4f3029'), shadow=rgb('#271f22'), metal=rgb('#637167');
const glass=[rgb('#485059'),rgb('#576267'),rgb('#404950')];
const slate=rgb('#373738'), fascia=rgb('#564944');

// Match the packed endpoints in either winding, including the corner common
// to the two photographed faces. Never wrap the trim around an adjacent bay.
const corner=[343.1469,-266.4723];
const street=[338.7906,-272.9958], court=[351.5654,-268.7283];

export function emitGion(wall,detail,id,{ax,az,bx,bz,L,nx,nz,y0,h,tile},colour){
    if(id!=='w242107755' || Math.abs(y0)>.2 || Math.abs(h-5.48)>.01)return false;
    // u increases to the right from the street. d is depth towards the viewer.
    const forward=(bx-ax)*nz-(bz-az)*nx>0;
    const [x,z,X,Z]=forward?[ax,az,bx,bz]:[bx,bz,ax,az];
    const matches=(a,b)=>Math.hypot(x-a[0],z-a[1])<.025 && Math.hypot(X-b[0],Z-b[1])<.025;
    const front=matches(street,corner);
    if((!front && !matches(corner,court)) || Math.hypot(x+L*nz-X,z-L*nx-Z)>.01)return false;
    const p=(u,y,d)=>[x+nz*u+nx*d,y,z-nx*u+nz*d];
    const yaw=Math.atan2(nz,-nx), normal=[nx,0,nz];
    function panel(u,y,width,height,d,col,mb=detail){
        const [a,,b]=p(u-width/2,y,d), [c,,e]=p(u+width/2,y,d);
        mb.wall(a,b,c,e,y,y+height,nx,nz,col);
    }
    function box(u,y,w,rise,d,col,back=-.003,mb=detail){
        const [a,,b]=p(u,y,(d+back)/2);
        mb.box(a,y,b,d-back,rise,w,yaw,col);
    }
    const pale=rgb('#e5ded0'), stone=shadeRgb(colour,.82), base=rgb('#908e89');
    // Match the visible blank strip on the courtyard return. The scaffolding
    // hides the remainder, which keeps the district's ordinary window atlas.
    const width=front?L:1.92;
    const [endX,,endZ]=p(width,0,0);
    wall.wall(x,z,endX,endZ,y0,h,nx,nz,colour,0,width/3,0,(h-y0)/3,TILE.plain);
    if(!front){
        const [cols,rows]=TILE_GRID[tile%16] || [1,1];
        wall.wall(endX,endZ,X,Z,y0,h,nx,nz,colour,0,2/cols,0,2/rows,tile);
    }
    // Let the two cornices meet at the outside arris. The mitre projects
    // tan(half the angle between the two wall normals) times the depth.
    function cornice(y,rise,d,col){
        const extra=.716*d;
        box((L+(front?extra:-extra))/2,y,L+extra,rise,d,col);
    }
    for(let j=0;j<5;j++)cornice(h-.347+j*.063,.048,.051+j*.024,j===4?pale:stone);
    cornice(h-.104,.104,.208,metal);
    // One dark timber gable on each roof plane. The cheek walls intersect
    // the existing hip and the ridge stays below the 7 m inventory total.
    const u=L*(front?.62:.365),side=.568;
    box(u,h,1.136,.912,-.548,slate,-1.99,wall);
    for(const d of [-.548,-1.99])
        wall.face3(p(u-side,h+.912,d),p(u+side,h+.912,d),p(u,h+1.294,d),slate,
            d===-.548?normal:[-nx,0,-nz]);
    for(const s of [-1,1]){
        const q=(i,drop=0)=>p(u+s*.728,h+.854-drop,i),r=(i,drop=0)=>p(u,h+1.35-drop,i);
        wall.face4(q(-.381),q(-2.073),r(-2.073),r(-.381),fascia,[0,1,0]);
        wall.face4(q(-.381,.068),q(-2.073,.068),r(-2.073,.068),r(-.381,.068),slate,[0,-1,0]);
        wall.face4(q(-.381),q(-2.073),q(-2.073,.068),q(-.381,.068),slate,[s*nz,0,-s*nx]);
        wall.face4(q(-.381),r(-.381),r(-.381,.068),q(-.381,.068),slate,normal);
        wall.face4(q(-2.073),r(-2.073),r(-2.073,.068),q(-2.073,.068),slate,[-nx,0,-nz]);
    }
    panel(u,h+.329,.82,.526,-.531,fascia,wall);
    panel(u,h+.381,.699,.421,-.518,glass[2],wall);
    for(let j=-3;j<=3;j++)panel(u+j*.114,h+.865,.019,.301-Math.abs(j)*.073,-.531,shadow);
    if(!front)return true;

    // The raised basement has a ribbed base east of the low double door.
    const door=L*.255,main=L*.679,start=door+1.319;
    const baseTop=1.01;
    panel((L+start)/2,y0,L-start,baseTop-y0,.014,base,wall);
    panel(.355,y0,.71,baseTop-y0,.014,base,wall);
    for(let a=start+.05;a<L-.038;a+=.092)panel(a,y0,.031,baseTop-y0,.026,stone);
    for(const [a,b] of [[0,.701],[start,L]])box((a+b)/2,baseTop,b-a,.112,.172,pale);
    panel(door,y0,2.208,1.613-y0,.019,shadow,wall);
    for(const s of [-1,1]){
        const a=door+s*.524;
        panel(a,y0+.022,1.011,1.341,.031,timber);
        panel(a,y0+.142,.836,.843,.043,shadow);
        panel(a,y0+.171,.764,.78,.055,timber);
        panel(a,1.211,.869,.283,.045,shadow);
        for(let i=-4;i<=4;i++)panel(a+i*.094,1.211,.021,.283,.056,metal);
        box(door+s*1.207,y0,.206,1.44,.091,base);
        box(door+s*1.207,y0,.236,.721,.123,stone);
    }
    box(door,1.611,2.772,.137,.205,pale);
    box(door,1.581,2.604,.042,.151,stone);

    function window(u,y,w,tall,n){
        panel(u,y,w,tall,.024,shadow,wall);
        panel(u,y+.035,w-.071,tall-.069,.039,timber);
        const pitch=(w-.095)/n;
        for(let j=0;j<n;j++){
            const a=u+(j-(n-1)/2)*pitch;
            panel(a,y+.061,pitch-.062,tall-.123,.052,glass[j]);
            panel(a-pitch*.5+.059,y+.069,.024,tall-.142,.06,base);
        }
        for(const s of [-1,1])box(u+s*(w+.056)/2,y,.056,tall,.071,stone);
        box(u,y+tall,w+.118,.052,.083,stone);
    }
    window(door,2.222,1.404,.527,2);
    window(door+.097,3.681,.661,1.072,1);
    // The louvred panel, sill and short return are below the narrow light.
    panel(door+.097,3.061,.74,.611,.024,base,wall);
    for(let j=0;j<10;j++)panel(door+.097,3.079+j*.058,.734,.027,.049,pale);
    box(door+.097,2.982,1.669,.078,.157,pale);
    box(door-.729,3.058,.075,.613,.111,stone);
    box((door-.718)/2,3.653,door-.718,.081,.145,pale);
    box(door+.922,3.033,.051,2.077,.085,stone);

    // Three straight sashes under a solid white segmental arch.
    window(main,1.752,1.854,1.26,3);
    box(main,1.642,2.239,.11,.183,pale);
    for(const s of [-1,1])box(main+s*1.017,1.752,.119,1.271,.092,pale);
    const arc=(i,r,d)=>p(main-r*Math.cos(i*Math.PI/18),3.026+.524*r*Math.sin(i*Math.PI/18),d);
    for(let j=0;j<18;j++){
        wall.face3(p(main,3.026,.028),arc(j,1.044,.028),arc(j+1,1.044,.028),pale,normal);
        detail.face4(arc(j,1.036,.097),arc(j+1,1.036,.097),arc(j+1,1.107,.097),arc(j,1.107,.097),stone,normal);
    }
    window(main,3.865,1.178,1.014,2);
    box(main,3.768,1.481,.097,.168,pale);
    for(const a of [.119,L-.248]){
        box(a,1.752,.083,3.634,.163,metal,.057);
        for(const y of [1.812,3.631,5.051])box(a,y,.119,.048,.178,slate);
    }
    // Unlettered enamel street and house-number plates.
    box(L-.626,2.353,.137,.124,.059,timber);
    box(L-.999,1.487,.579,.124,.058,pale);
    panel(L-.999,1.501,.551,.094,.066,rgb('#24487d'));
    return true;
}

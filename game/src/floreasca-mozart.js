// Mozart gardens and the two ends on Georges Bizet. The street photos
// identify particular sides only. Unseen walls use the district renderer.
// See research/floreasca-mozart.md for the sight lines and estimates.
import { rgb, shadeRgb } from './geobuild.js';

const profiles = {
    // Eaves, plinth top, plinth paint, surveyed east/north/south edge lengths.
    // The paired east edges are split at entrance nodes in the OSM way.
    w39348396: [6.4,1.56,'#776e5e',[13.12,9.41],16.89],
    w39348397: [6.4,1.37,'#d4b963',[16.79,17.10],0,11.33],
    w39348914: [6.4,1.51,'#dbc16d',[12.04,10.19],17.68,17.68],
    w39348398: [5.8,1.26,'#887965',[11.32]],
    w39348401: [5.8,1.25,'#756154',[12.01]],
    w39348913: [6.4,.87,'#80644e',[9.00]],
    w39348912: [6.6,1.43,'#bfa579',[35.04]]
};

export function emitMozartWall(mb,detail,b,face,wall) {
    const id=b.sourceId, p=profiles[id];
    if (!p || b.levels!==2 || b.minH>0 || b.overlapCut || b.holes?.length ||
        b.ring.length!==p[3].length+3 || b.roofProfile?.shape!==(id==='w39348913'?'hipped':'gabled')) return false;
    const {ax,az,bx,bz,nx,nz,L,h,y0}=face;
    const [top,base,plinth,east,north,south]=p;
    const near=w=>Math.abs(w-L)<.08;
    if (Math.abs(h-top)>.02 || y0>=base ||
        !(nx>.96 && east.some(near) || nz<-.96 && near(north) || nz>.96 && near(south))) return false;

    // Work in metres along the original directed edge. Keep the plaster,
    // glazing and balcony volumes in the main mesh so they survive LOD.
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    const panel=(x,y,w,r,col,d=0)=>mb.wall(
        ax+(x-w/2)*ux+d*nx,az+(x-w/2)*uz+d*nz,
        ax+(x+w/2)*ux+d*nx,az+(x+w/2)*uz+d*nz,y,y+r,nx,nz,col);
    const box=(x,y,w,r,d,col,z=d*.49,m=detail)=>
        m.box(ax+x*ux+z*nx,y,az+x*uz+z*nz,d,r,w,yaw,col);
    const step=(h-base-.16)/2, upper=base+step;
    const recess=rgb('#393a3a'), trim=rgb('#e1dcd1'), rail=rgb('#3f3831');
    const wine=rgb('#703b32'), green=rgb('#445951'), steel=rgb('#8daba5');
    const glass=rgb('#78868c'), glass2=rgb('#5d6668'), sill=shadeRgb(wall,.81);
    panel(L/2,y0,L,base-y0,rgb(plinth));
    panel(L/2,base,L,h-base,wall);
    box(L/2,h-.135,L,.135,.115,sill);

    function window(x,y,w,r,colour=trim,depth=0,panes=2) {
        panel(x,y,w,r,recess,depth+.019);
        panel(x,y+.046,w-.084,r-.091,colour,depth+.036);
        const step=(w-.12)/panes;
        for (let i=0;i<panes;i++)
            panel(x+(i-(panes-1)/2)*step,y+.12,step-.048,r-.22,i%2?glass2:glass,depth+.053);
        box(x,y-.06,w+.11,.074,.155,sill,depth+.065);
    }
    // Stacks range from open iron balconies to painted, glazed enclosures.
    function balcony(x,y,w,frame,apron,panes=3) {
        const closed=!!apron, d=closed ? .67 : .49;
        box(x,y,w+.135,.105,d+.13,sill,d*.5,mb);
        if (closed) {
            box(x,y+.105,w,.65,d,apron,d*.5,mb);
            box(x,y+.755,w,step-.78,d,frame,d*.5,mb);
            window(x,y+.755,w,step-.78,frame,d,panes);
            for(const side of [-1,1])box(x+side*(w/2-.026),y+.105,.052,step-.13,d+.038,frame,d/2);
            box(x,y+step-.41,w,.056,.042,frame,d+.067);
            box(x,y+step-.058,w+.065,.056,d+.115,frame,d/2);
        } else {
            window(x,y+.119,w*.81,step-.31,frame);
            box(x,y+.96,w,.045,.046,rail,d,mb);
            for(let i=0;i<=9;i++)box(x-w/2+i*w/9,y+.105,.031,.855,.031,rail,d);
            for(const side of [-1,1])box(x+side*w/2,y+.96,.041,.045,d,rail,d/2);
        }
    }
    const pair=(x,w=1.46)=>{
        for(const y of [base,upper])window(x,y+.63,w,step-.96);
    };
    const cellar=x=>window(x,.46,1.27,base-.55,recess);
    function entrance(x,w,frame) {
        panel(x,y0,w,2.01,recess,.02);
        window(x,y0+.07,w*.84,1.89,frame,.022);
        for(const side of [-1,1])box(x+side*(w/2+.09),y0,.19,2.12,.71,frame);
        box(x,y0+2.12,w+.62,.145,.94,frame,.45,mb);
        box(x,y0+2.265,w+.68,.043,.99,trim,.45);
    }

    if (id==='w39348398' || id==='w39348401') {
        const bizet1=id==='w39348398';
        for(const x of [L*.27,L*.73]) {
            balcony(x,base,bizet1?2.29:3.28,bizet1?wine:trim,bizet1?steel:trim,4);
            balcony(x,upper,1.94,bizet1?wine:trim);
        }
        const rise=b.roofProfile.riseM;
        if (Math.abs(rise-2.6)<.02) {
            // Follow the existing gable. A trim board across the eaves
            // would run straight through the photographed attic opening.
            for(const side of [-1,1]) {
                const point=(s,d,r)=>[ax+ux*s+nx*d,h+rise*(1-Math.abs(2*s/L-1))-r,az+uz*s+nz*d];
                const s=side<0 ? 0 : L, mid=L/2, wood=rgb('#755441');
                mb.face4(point(s,.22,0),point(mid,.22,0),point(mid,.22,.17),point(s,.22,.17),wood,[nx,0,nz]);
                mb.face4(point(s,0,0),point(mid,0,0),point(mid,.22,0),point(s,.22,0),wood,[0,1,0]);
                mb.face4(point(s,0,.17),point(mid,0,.17),point(mid,.22,.17),point(s,.22,.17),rail,[0,-1,0]);
            }
            window(L/2,h+.81,.77,.77,rail,0,1);
        }
        if (bizet1) {
            box(L/2,base+.11,.87,.56,.31,trim,.15,mb);
            panel(L/2-.09,base+.17,.44,.41,recess,.328);
            for(let i=0;i<5;i++)box(L/2-.09,base+.21+i*.071,.46,.025,.048,sill,.35);
        }
    } else if (id==='w39348397' && nx>.96) {
        // A three-by-four grid of square vents over each brick porch.
        // South entry is on the left of the street view, north on the right.
        const southHalf=near(east[1]), x=southHalf?L-5:5;
        const u=s=>southHalf?L-s:s;
        entrance(x,3.83,rgb('#925c48'));
        for(let row=0;row<4;row++)for(let col=-1;col<=1;col++)
            panel(x+col*.45,2.91+row*.423,.224,.224,recess,.022);
        for(const y of [2.69,5.1])for(const side of [-1,1])
            window(x+side*1.925,y,.56,.76,recess,0,1);
        pair(u(1.44)); cellar(u(1.44));
        for(const s of [9.65,13.61]) {
            balcony(u(s),base,1.94,rail);
            balcony(u(s),upper,1.94,s===9.65?rail:green);
            cellar(u(s));
        }
    } else if (id==='w39348913') {
        pair(L*.245,1.87);
        balcony(L*.68,base,2.85,trim,sill);
        balcony(L*.68,upper,2.85,trim,sill);
    } else if (id==='w39348912') {
        for(const s of [.05,.155,.365,.48,.695,.8,.95])pair(L*s);
        for(const y of [base,upper]) {
            balcony(L*.26,y,2.93,trim,sill);
            balcony(L*.59,y,3.12,green,steel);
        }
    } else if (nx>.96) {
        if (near(east[0])) {
            pair(1.78); cellar(1.78);
            for(const y of [base,upper])balcony(L*.45,y,2.36,rail);
            pair(L*.83,1.12);
            cellar(L*.83);
        } else {
            entrance(L*.4,2.62,wine);
            window(L*.4,upper+.36,1.57,1.57);
            pair(L-1.76);
            cellar(L-1.76);
        }
    } else {
        const red=id==='w39348396';
        for(const x of [.139*L,.86*L]) { pair(x); cellar(x); }
        const w=L*.29;
        balcony(L*.5,base,w,red?trim:green,red?sill:steel,5);
        balcony(L*.5,upper,w,red?wine:green,red?rgb('#a48073'):steel,5);
        if (id==='w39348914')cellar(L*.5);
    }
    return true;
}

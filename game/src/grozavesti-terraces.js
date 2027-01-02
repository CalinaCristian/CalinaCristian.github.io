// Primary elevations and stepped roofs, described in grozavesti-nursery.md.
import { rgb, shadeRgb } from './geobuild.js';
import { signedArea, TILE } from './world-shared.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { wallTools } from './grozavesti-entrances.js';
import { emitComana } from './grozavesti-comana.js';

// Wall geometry and the terrace split depend on both the positions and order
// of corners. Match at the decimetre precision of the driving geometry.
const plans = {
    w1552985772: ['nursery',8,2,'flat',8,'-8596,7790 -8367,7821 -8410,8148 -8481,8231 -8589,8221 -8582,8147 -8624,7998'],
    w678756208: ['corner',6.94,2,'hipped',5.91,'-1198,-354 -1092,-304 -1153,-201 -1207,-191 -1160,-271 -1219,-297'],
    w678756219: ['awning',4.48,1,'gabled',3.43,'-1027,-406 -1016,-294 -961,-300 -972,-412'],
    w1453379644: ['shutters',4.68,1,'hipped',3.76,'7273,-6172 7236,-6062 7255,-6050 7251,-6024 7295,-6007 7342,-6150'],
    w678815523: ['bay',6.67,2,'hipped',5.92,'7227,-6141 7185,-6158 7153,-6141 7134,-6095 7178,-6077 7174,-6067 7193,-6059']
};
const pale=rgb('#eee8db'), glass=rgb('#a0b7c1'), steel=rgb('#34383d'), red=rgb('#813337');
const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function edges(ring,mb,detail,draw) {
    const sign=Math.sign(signedArea(ring));
    ring.forEach(([ax,az],k)=>{
        const [bx,bz]=ring[(k+1)%ring.length], L=Math.hypot(bx-ax,bz-az);
        const nx=(bz-az)*sign/L,nz=(ax-bx)*sign/L;
        const p=(u,y,d)=>[ax+(bx-ax)*u/L+nx*d,y,az+(bz-az)*u/L+nz*d];
        draw(k,{...wallTools(mb,detail,{ax,az,bx,bz,L,nx,nz}),L,p,nx,nz});
    });
}

// Partition the original footprint into an upper volume and one or more
// lower sections. Roof collision follows exactly the triangles drawn.
function splitRoof(b,upper,...low) {
    const parts=[roofMesh(upper,[],b.roofProfile,triangulate)];
    for (const [ring,y,rise=0] of low) {
        const p={...b.roofProfile,shape:rise ? 'hipped' : 'flat',totalM:y+rise,eavesM:y,riseM:rise};
        parts.push(roofMesh(ring,[],p,triangulate));
    }
    const roof={faces:[],walls:[],wallNormals:[],colours:[]};
    for (const [i,part] of parts.entries()) {
        roof.faces.push(...part.faces);
        roof.walls.push(...part.walls);
        roof.wallNormals.push(...part.wallNormals);
        const tint=i===0 || low[i-1][2] ? null : rgb('#837870');
        roof.colours.push(...part.faces.map(()=>tint));
    }
    roof.heightAt=(x,z,r=0)=>{
        for (const part of parts) {
            const y=part.heightAt(x,z);
            if (y!=null) return y;
        }
        if (!(r>0)) return null;
        let y=null;
        for (const part of parts) y=Math.max(y??0,part.heightAt(x,z,r)??0);
        return y || null;
    };
    return roof;
}

function windowFrame({panel,box},u,width,sill,height,col) {
    const left=u-width/2, right=u+width/2;
    panel(left,right,sill,sill+height,steel,.054);
    panel(left+.085,right-.085,sill+.085,sill+height-.085,glass,.084,TILE.glass);
    for (const x of [left,right]) box(x,sill,.142,height,.25,col);
    for (const y of [sill-.12,sill+height]) box(u,y,width+.142,.12,.25,col);
}

function nursery(b,mb,detail,col,y0) {
    const [a,c,d,e,f,g,j]=b.ring;
    // Western terrace stops at the entrance. Its side return lies across
    // the north wall. The ground level follows the full seven-sided outline.
    const t=.28, cut=mid(j,a,t), end=mid(a,c,.166);
    const inner=[cut[0]+end[0]-a[0],cut[1]+end[1]-a[1]];
    const upper=[end,c,d,e,f,g,j,cut,inner], terrace=[a,end,inner,cut];
    const deck=4.36, wood=rgb('#a66746'), base=rgb('#605652');
    const frames=['#2097c8','#c92e48','#7eb646','#f4bf35'].map(rgb);
    edges(b.ring,mb,detail,(k,w)=>{
        const {L,panel,box,panes}=w;
        const clad=k===6 || k===5;
        panel(0,L,y0,.76,base);
        panel(0,L,.76,deck,clad ? wood : col);
        if (clad) {
            for (let y=.94;y<deck-.13;y+=.22) panel(0,L,y,y+.018,shadeRgb(wood,.75),.018);
            box(L/2,deck-.094,L,.094,.104,steel);
        }
        if (k===6) {
            // The four raised surrounds run blue to yellow from the
            // entrance towards the north end of the playground.
            for (let n=0;n<4;n++) windowFrame(w,L*(t+.094+.17*n),2.36,1.23,2.15,frames[n]);
            panes(.18,L*t-.19,.53,deck,4,1,glass,.054);
            box(L*t/2,y0,L*t-.11,.19,.46,base);
            box(L*t/2,y0+.19,L*t-.11,.16,.24,base);
            box(L*t/2,2.87,L*t-.38,.12,.155,steel);
            for (const x of [L*t/2-.13,L*t/2+.13]) box(x,1.37,.04,.53,.071,pale,.16);
        } else if (k===5) {
            for (let n=0;n<3;n++) windowFrame(w,2.65+n*3.24,2.15,1.23,2.15,frames[3-n]);
            panes(L-4.4,L-.75,.45,deck,3,1,glass,.054);
        } else if (k===1 || k===3) {
            const count=k===1 ? 6 : 2;
            for (let n=0;n<count;n++) {
                const x=(n+.5)*L/count;
                panes(x-1.4,x+1.4,1.06,3.45,2,1,glass,.026);
            }
        }
    });
    edges(upper,mb,detail,(k,{panel,box,L,panes})=>{
        panel(0,L,deck,b.h,col);
        box(L/2,b.h-.076,L,.076,.088,steel);
        if (k===6) panes(.18,L-.19,deck,6.82,4,1,glass,.054);
        if (k===8 || k===1 || k===3 || k===5) {
            const n=k===8 || k===5 ? 3 : k===1 ? 6 : 2;
            for (let i=0;i<n;i++) {
                const x=(i+.5)*L/n;
                panes(x-1.23,x+1.23,deck+.47,6.84,2,1,glass,.028);
            }
        }
    });
    // Steel pergola on just the entrance half of the terrace. No light
    // emitters or separate draw objects for the battens.
    edges(terrace,mb,detail,(k,{L,box})=>{
        if (k!==3) return;
        const length=L*.51, depth=Math.hypot(a[0]-end[0],a[1]-end[1])-.27;
        for (const u of [.24,length/2,length-.18]) box(u,deck,.111,7.87-deck,.11,steel,-.21);
        for (const offset of [.21,depth]) box(length/2,7.82,length,.121,.108,steel,-offset);
        for (let i=0;i<=13;i++) box(.1+(length-.2)*i/13,7.84,.094,.125,depth,steel,-depth/2-.1);
        box(L/2,deck,L,.12,.21,wood,-.11);
    });
    return splitRoof(b,upper,[terrace,deck]);
}

function corner(b,mb,detail,col,y0) {
    const [a,c,d,e,f,g]=b.ring, h=b.roofProfile.eavesM, deck=3.08;
    const p=mid(c,d,.62), q=mid(e,f,.52);
    const cut=mid(a,c,.54), upper=[cut,c,p,q,f], terrace=[p,d,e,q];
    edges(b.ring,mb,detail,(k,{panel,box,L})=>{
        panel(0,L,y0,deck,col);
        panel(0,L,y0,.52,shadeRgb(col,.65),.024);
        if (k===2 || k===3) {
            const width=Math.min(1.5,L*.31), u=L*.51;
            panel(u-width/2,u+width/2,.34,2.59,steel,.038);
            box(u,.33,width+.27,.094,.15,red);
        }
        if (k===5) {
            panel(.75,2.20,.94,2.52,pale,.015);
            panel(.83,2.13,1.03,2.43,glass,.034,TILE.glass);
        }
    });
    edges(upper,mb,detail,(k,{panel,L,box})=>{
        panel(0,L,deck,h,col);
        box(L/2,h-.139,L,.139,.19,red);
        if (k===2 || k===3) {
            const sill=k===2 ? deck+.053 : deck+.8;
            panel(L*.38,L*.64,sill,h-.31,steel,.034);
            panel(L*.38+.065,L*.64-.065,sill+.087,h-.39,glass,.061,TILE.glass);
        }
    });
    edges(terrace,mb,detail,(k,{L,p,box,nx,nz})=>{
        if (k===3) return;
        box(L/2,deck-.115,L,.115,.16,red);
        box(L/2,deck+.95,L,.061,.066,steel,-.076);
        const count=Math.ceil(L/.22), curve=[[0,-.085],[.30,.048],[.54,.034],[.76,-.079],[.96,-.079]];
        for (let j=0;j<count;j++) {
            const u=(.5+j)*L/count;
            for (let n=1;n<curve.length;n++) {
                const [h0,x]=curve[n-1], [h1,y]=curve[n];
                const l=p(u-.015,deck+h0,x),r=p(u+.015,deck+h0,x);
                const v=p(u+.015,deck+h1,y), w=p(u-.015,deck+h1,y);
                detail.face4(l,r,v,w,steel,[nx,0,nz]);
                detail.face4(l,r,v,w,steel,[-nx,0,-nz]);
            }
        }
    });
    return splitRoof(b,upper,[terrace,deck],[[a,cut,f,g],deck,1.27]);
}

function streetHouse(b,kind,mb,detail,col,y0) {
    const h=kind==='bay' ? 3.41 : b.roofProfile.eavesM;
    edges(b.ring,mb,detail,(k,{L,panel,box,panes,p})=>{
        panel(0,L,y0,h,col);
        panel(0,L,y0,.54,kind==='bay' ? red : shadeRgb(col,.72),.026);
        box(L/2,h-.09,L,.09,.15,kind==='shutters' ? red : steel);
        if (kind==='awning' && k===1) {
            panel(.14,L-.14,.25,2.72,pale,.044);
            for (const x of [.14,L*.5,L-.14]) box(x,.25,.07,2.46,.094,steel);
            panel(.15,L-.15,2.33,2.69,steel,.066);
            for (let u=.36;u<L-.15;u+=.24) panel(u,u+.019,2.33,2.69,pale,.092);
            const green=rgb('#437d64'), lo=2.76, high=3.18, reach=1.35;
            mb.face4(p(0,high,0),p(L,high,0),p(L,lo+.13,reach),p(0,lo+.13,reach),green,[0,1,0]);
            mb.face4(p(0,high,0),p(L,high,0),p(L,lo+.13,reach),p(0,lo+.13,reach),steel,[0,-1,0]);
            box(L/2,lo,L,.15,.087,green,reach);
            for (const u of [.068,L-.068]) box(u,lo,.094,.089,reach,steel,reach/2);
        }
        if (kind==='shutters' && k===5) {
            for (const u of [L*.271,L*.727]) {
                panel(u-.62,u+.62,.86,2.74,pale,.041);
                panel(u-.56,u+.56,.91,1.29,glass,.065,TILE.glass);
                panel(u-.56,u+.56,1.29,2.73,rgb('#bcc0ba'),.074);
                for (let y=1.34;y<2.73;y+=.086) panel(u-.56,u+.56,y,y+.012,rgb('#93948f'),.09);
                box(u,.797,1.5,.109,.19,rgb('#ad8d70'));
            }
            for (const u of [.11,L-.11]) box(u,y0,.081,h-y0,.091,red);
        }
        if (kind==='bay') {
            if (k===0 || k===2) {
                panel(L*.17,L*.83,1.03,2.47,pale,.04);
                panel(L*.17+.08,L*.83-.08,1.13,2.37,glass,.069,TILE.glass);
                panel(L/2-.035,L/2+.035,1.09,2.4,pale,.096);
            }
            if (k===1) {
                panel(.28,L-.28,.24,2.71,pale,.043);
                panel(.38,L-.38,.59,2.61,glass,.068,TILE.glass);
                panel(L/2-.037,L/2+.037,.24,2.13,pale,.081);
                panel(.28,L-.28,2.03,2.12,pale,.084);
                box(L/2,y0,L-.22,.11,.21,red);
            }
        }
    });
    if (kind==='bay') {
        const [a,c,d,e,f,g,j]=b.ring, cut=mid(a,c,.83);
        const upper=[a,cut,f,g,j];
        edges(upper,mb,detail,(k,{panel,L,box,panes})=>{
            panel(0,L,h,b.roofProfile.eavesM,col);
            if (k!==0) return;
            box(L/2,2.97,L-.14,2.64,.42,col);
            panes(.16,L-.16,3.57,5.46,4,2,glass,.441);
            box(L/2,5.58,L-.038,.118,.57,red);
        });
        return splitRoof(b,upper,[[cut,c,d,e,f],h,.57]);
    }
    return roofMesh(b.ring,[],b.roofProfile,triangulate);
}

export function emitGrozavestiTerraces(b,mb,detail,col,y0) {
    if (b.sourceId==='w1465185449' || b.sourceId==='w1465185448') return emitComana(b,mb,detail,col,y0);
    const plan=plans[b.sourceId], profile=b.roofProfile;
    if (!plan || !profile || b.skip || b.sourceColour || b.overlapCut || b.assembly || b.minH ||
        b.passages?.length || b.holes?.length || b.sourceSurface || (b.flags&1)) return null;
    const [kind,h,levels,roof,eaves,key]=plan;
    if (b.h!==h || b.levels!==levels || profile.totalM!==h || profile.shape!==roof || profile.eavesM!==eaves ||
        profile.heightSource!==(kind==='nursery' ? 'OSM height' : 'street-level review estimate') ||
        [profile.originalOSM,profile.raw].some(t=>t?.['roof:shape'] || t?.['roof:height']) ||
        b.ring.map(([x,z])=>Math.round(x*10)+','+Math.round(z*10)).join(' ')!==key) return null;
    if (kind==='nursery') return nursery(b,mb,detail,col,y0);
    if (kind==='corner') return corner(b,mb,detail,col,y0);
    return streetHouse(b,kind,mb,detail,col,y0);
}

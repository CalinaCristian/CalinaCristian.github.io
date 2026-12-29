// East elevations on Bd. I.C. Brătianu. See research/old-town-inventory.md.
// All three backs remain the original OSM solids. The storefront signs use
// today's tenant data independently of the older architecture photographs.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { OLD_TOWN_PROFILES } from '../old-town-profiles.js';
import { shopPaneMaterial } from '../shop-pane.js';
import { signAtlas } from '../buc.js';
import { air, at, bay, paving, plaster, poianaFinish, windowBay } from './poiana-finish.js';
import { storefront } from './elisabeta-south.js';
import { screenRooms } from './bratianu-screen.js';

const limestone='#c9c0ad', iron='#474542', putty='#e4e1d9', soot='#695f53';

function rail(f,x,w,y,d) {
    f.box(x,y-.143,w+.12,.157,d+.08,d+.1,limestone);
    f.box(x,y+.842,w,.063,d,.056,iron);
    const n=Math.ceil(w/.164);
    for(let j=0;j<=n;j++) f.panel(x+w*(j/n-.5),y,.033,.845,d-.018,iron);
    for (const side of [-1,1]) f.box(x+side*w/2,y,.048,.85,d-.05,d-.105,iron);
}

// No. 12 has eight axes. The four central projecting bays retain their
// angled glazed sides. A recessed entrance interrupts the strip of shops.
function stoneFront(f) {
    const pitch=(f.span-1.22)/8;
    const mid=f.span/2;
    plaster(f,mid,f.bottom,f.span,5.05-f.bottom,.075,'#e5e0d8');
    storefront(f,3.04,5.76,3,'#bdb5a7','n13618974836');
    storefront(f,10.11,8.08,4,'#605853','n13618974838');
    storefront(f,f.span-4.755,9.08,4,'#d7d4cc');
    const door=mid+2.365;
    f.box(door,.012,3.57,3.57,.19,.2,'#554e46');
    windowBay(f,door,.125,2.58,2.973,.224,3,4,iron);
    f.box(door,3.59,4.32,.183,.79,.83,limestone);
    for(const s of [-1,1]) f.box(door+s*1.462,.032,.184,3.569,.321,.34,putty);
    for(let j=0;j<8;j++) {
        const x=.61+(j+.5)*pitch, angled=j>=2 && j<6;
        if(j!==4) {
            f.panel(x,3.842,2.4,.871,.116,soot);
            for (const side of [-1,1]) f.panel(x+side*.58,3.911,1.072,.714,.141,'#829193');
        }
        if (angled) {
            plaster(f,x,5.18,1.84,9.664,.493);
            for (const s of [-1,1]) {
                const edge=(y,t,q=0)=>at(f,x+s*(.918+t*.43+q),y,.498-t*.438+q);
                const [a,b]=s>0?[0,1]:[1,0];
                f.quad(edge(5.18,a),edge(5.18,b),edge(14.84,b),edge(14.84,a),limestone);
                for(let row=0;row<3;row++) {
                    const y=5.677+row*3.21;
                    const glass=(h,t)=>edge(h,.034+t*.84,.017);
                    f.quad(glass(y,a),glass(y,b),glass(y+2.016,b),glass(y+2.016,a),iron);
                }
            }
        }
        for(let row=0;row<3;row++) {
            const y=5.61+row*3.21, d=angled?.511:.073;
            const section=j*5+row*7;
            windowBay(f,x,y,angled?1.81:1.978,2.171,d,2,section,row===2?putty:'#645950',
                section%7===2?.44:0);
            if(angled) {
                f.panel(x,y-.438,1.632,.318,d+.021,soot);
                f.panel(x,y-.401,1.56,.28,d+.04,'#ac9f90');
            }
            if(!angled) {
                f.box(x,y+2.184,2.242,.135,.277,.297,limestone);
                if(row)f.panel(x,y-.638,1.84,.472,.088,soot);
            }
        }
        for(const s of [-1,1]) f.box(x+s*1.173,14.139,.318,.297,.243,.259,limestone);
        windowBay(f,x,15.516,2.047,1.741,.078,3,j,soot);
    }
    f.box(mid,14.532,f.span-.016,.29,.614,.634,limestone);
    f.box(mid,14.819,f.span-.015,.189,.726,.747,'#a79e8c');
    rail(f,mid,f.span-.51,5.17,1.071);
    f.box(mid,4.934,f.span-.106,.117,1.19,1.21,soot);
    for(let j=0;j<10;j++) f.box(.26+j*(f.span-.52)/9,5.097,.223,.998,1.163,.295,limestone);
    f.box(mid,18.817,f.span-.02,.183,.286,.296,soot);
    air(f,.61+2*pitch,3.921,.102);
}

function smallFront(f) {
    const x=f.span/2;
    storefront(f,x,f.span-.086,2,'#753b31','n13618974835');
    windowBay(f,x,4.04,2.89,1.73,.078,3,4,soot);
    windowBay(f,x,7.069,2.866,1.606,.078,3,1,putty);
    f.box(x,6.375,3.14,.129,.953,1.02,soot);
    bay(f,x,6.487,3.14,.822,.922,'#a8a399');
    for(const s of [-1,1]) f.box(x+s*1.42,6.074,.176,.304,.603,.621,soot);
    f.box(x,7.298,3.176,.07,.971,.131,limestone);
    f.box(x,f.top-.135,f.span-.015,.13,.257,.28,iron);
}

// No. 44. Three stair sections alternate ribbed light wells, flat paired
// windows and enclosed balconies. The rooftop gallery is set behind its lip.
function apartmentFront(f) {
    const pitch=f.span/18, mid=f.span/2;
    const shops=new Map([[0,'n13564793220'],[2,'n10038068865'],[10,'n2871189531']]);
    const colours=['#614338','#837668','#4c605e','#55404e','#8a7964','#3b3837'];
    for(let j=0;j<12;j++) {
        const w=f.span/12, x=w*(j+.5);
        if(j===3 || j===7 || j===11) {
            f.box(x,f.bottom,w-.022,3.583-f.bottom,.142,.169,'#966f55');
            windowBay(f,x,.16,3.023,2.796,.167,3,j,iron);
            f.box(x,3.06,3.922,.17,.616,.623,limestone);
        } else {
            storefront(f,x,w-.062,j%3===1?3:4,colours[j%6],shops.get(j));
            f.box(x-w/2+.017,f.bottom,.177,3.583-f.bottom,.226,.239,limestone);
        }
    }
    for(let j=0;j<18;j++) {
        const x=(j+.5)*pitch, well=j%3===1;
        if (well) {
            f.panel(x,3.815,1.409,21.744,.094,'#443e3a');
            for(let i=-3;i<=3;i++) f.panel(x+i*.174,3.815,.062,21.737,.138,soot);
        }
        for(let row=0;row<7;row++) {
            const y=3.845+row*3.106, seed=row*13+j;
            if (well) {
                for (const side of [-1,1]) {
                    const a=x+side*1.72, closed=(seed+side)%6!==0;
                    if(closed){
                        bay(f,a,y,2.032,3.023,.712,seed%4===1?'#c6bfae':f.colour);
                        windowBay(f,a,y+.967,1.979,1.812,.749,3,seed,seed%3?putty:iron);
                    } else {
                        windowBay(f,a,y+.094,1.734,2.617,.092,2,seed,iron);
                        rail(f,a,2.026,y+.032,.848);
                    }
                }
            } else {
                for(const side of [-1,1]) {
                    const a=x+side*1.226;
                    windowBay(f,a,y+.874,1.832,1.653,.074,2,seed,seed%5?putty:soot);
                    if((seed+(side+1))%5===0)air(f,a+.268,y+.153,.085);
                }
                f.box(x,y-.032,pitch-.012,.119,.236,.25,limestone);
            }
        }
        windowBay(f,x,26.017,pitch-.429,1.518,.081,5,j,iron);
    }
    f.box(mid,3.592,f.span-.02,.196,.72,.75,limestone);
    f.box(mid,25.55,f.span-.023,.289,.93,.95,limestone);
    f.box(mid,27.806,f.span-.024,.19,.33,.35,putty);
}

export function addBratianu(ctx) {
    const volumes=ctx.extras.buildings?.geometryCache?.volumes;
    if (!volumes) return;
    const finish=ctx.scene.getObjectByName('elisabeta-south:finish')?.material ?? poianaFinish('bratianu-masonry');
    const eye=new Vector3();
    for(const [name,fronts] of [
        ['bratianu-12-14',[['w1473257050',0,12,27.87,stoneFront],['w658273535',4,0,4.357,smallFront]]],
        ['bratianu-44',[['w1544405222',32,33,99.85,apartmentFront]]],
    ]) {
        const batch=new GeoBatch(), signs=[], ids=[];
        let screen;
        for(const [id,a,z,width,render] of fronts) {
            const b=ctx.data.buildings.find(t=>t.id===id), profile=OLD_TOWN_PROFILES[id];
            if (!b || ctx.skipBuildings.has(id) || b.c || b.mat ||
                b.estimatedHeight!==profile.h || (b.roof??b.estimatedRoof)!==profile.roofShape ||
                b.reviewedFloors!==profile.floors) continue;
            const v=volumes.find(t=>t.source===id);
            if (!v || v.residual || Math.abs(v.roofTop-v.datum-profile.h)>.001) continue;
            const f=streetWall(batch,b.poly[a],b.poly[z],v.datum,true);
            const colour=spotWallColour(b);
            if(!colour || Math.abs(f.span-width)>.1 || Math.sin(f.yaw)<.97)continue;
            Object.assign(f,{batch,ctx,signs,colour,top:v.h-v.datum,bottom:v.minH-v.datum});
            plaster(f,f.span/2,f.bottom,f.span-.012,f.top-f.bottom,.054);
            if(id==='w1544405222'){
                // Use only the continuous plaster behind the bays, inset
                // from its four edges. The glazing is in front of this wall.
                screen={a:f.point(.3,.054),b:f.point(f.span-.3,.054),base:v.minH+.25,top:v.h-.25};
            }
            paving(f,ctx);
            render(f);
            ids.push(id);
        }
        if (!ids.length)continue;
        const group=batch.build(name,{castShadow:false,matOverrides:{finish,'pp-shop':shopPaneMaterial()}});
        if(signs.length) group.add(signAtlas(signs,{name:name+'-shops',night:.49}));
        group.userData.ids=ids;
        group.userData.noFloor=true;
        ctx.add(group);
        if(screen)(ctx.extras.finishers??=[]).push(()=>screenRooms(ctx.scene,group,screen));
        const south=name==='bratianu-44';
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x>(south?302:275) || eye.y>30) &&
                Math.abs(eye.z-(south?149:-199))<(south?234:198);
        });
    }
}

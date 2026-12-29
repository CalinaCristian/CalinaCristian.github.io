// Piața Mihail Kogălniceanu 3. See research/kogalniceanu-3.md for the
// 1930 building, the later tenants and the two different survey dates.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, GeoBatch, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w170814767', ivory='#e6d4b7', ochre='#c59f77', brown='#715448', steel='#343334';
const street=[[-232.5,247.2],[-228.4,255.4],[-228.2,256.9],[-228,258.2],[-227.6,259.4],
    [-226.9,260.3],[-225.7,260.9],[-224.9,261.3],[-223.7,261.5],[-222.6,261.5],[-221.3,261.2],
    [-220.5,260.9],[-219.8,260.1],[-219.3,259.2],[-213.5,259.1]];

function matches(b) {
    return b?.id===id && b.inventoryPin===2551 && b.k==='yes' && b.estimatedHeight===16 &&
        b.reviewedFloors===5 && b.estimatedRoof==='hipped' && !b.part && !b.hasParts &&
        b.h==null && b.lv==null && b.minH==null && b.minLv==null && !b.roofTags && !b.roof &&
        b.roofH==null && !b.shop && !b.amenity && !b.c && !b.mat && b.poly.length===25 &&
        street.every(([x,z],i)=>b.poly[8+i][0]===x && b.poly[8+i][1]===z);
}

// Leave the geometry, occupant pins and original records alone. Only suppress
// generic shop bays behind the fitted ground floor during bucBackdrop.
export function kogalniceanuBackdrop(data) {
    if (data.id!=='cismigiu') return data;
    const i=data.buildings.findIndex(matches);
    if (i<0) return data;
    const buildings=data.buildings.slice();
    buildings[i]={...buildings[i],k:'residential'};
    return {...data,buildings};
}

function atlas() {
    const sheet=canvas(512,512), g=sheet.getContext('2d'), random=rng(2551);
    const pixels=g.getImageData(0,0,512,284);
    for (let i=0; i<pixels.data.length; i+=4) {
        pixels.data.fill(random.range(224,267),i,i+3);
        pixels.data[i+3]=255;
    }
    g.putImageData(pixels,0,0);
    g.fillStyle='rgba(101,73,49,.115)';
    for(let i=0; i<430; i++) {
        const x=random()*512,y=random.pick([1,53,148,227,269]);
        g.fillRect(x,y,random()*6,3+random()**4*75);
    }
    for(let i=0; i<850; i++)g.fillRect(random()*512,random()*284,random()*2.4,random()*2.1);
    g.textAlign='center';
    for (const [i,text,paper,ink] of [
        [0,'Superbet','#bd2929','#fcf9f4'],
        [1,"TED’S COFFEE CO.",'#262427','#f7c748'],
        [2,'ADMIRAL','#bbb8b2','#203a74']]) {
        const y=286+i*75;
        g.fillStyle=paper;
        g.fillRect(0,y,512,75);
        g.fillStyle=ink;
        g.font='bold '+[62,45,58][i]+'px sans-serif';
        g.fillText(text,256,y+37+[22,16,21][i]);
    }
    const material=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.89});
    material.name='spot-kogalniceanu-plaster';
    return material;
}

function surface(batch,f,x,y,width,h,d,colour,left,top,right,bottom) {
    function at(u,v) {
        const [X,Z]=f.point(u,d);
        return [X,f.base+v,Z];
    }
    const l=x-width/2,r=x+width/2, a=left/512,b=right/512,p=1-bottom/512,q=1-top/512;
    batch.quad(at(l,y),at(r,y),at(r,y+h),at(l,y+h),colour,'finish',[a,p,b,p,b,q,a,q]);
}

function lettering(batch,f,x,y,w,h,d,index,start=0,end=1) {
    const top=289+75*index;
    surface(batch,f,x,y,w,h,d,'#ffffff',512*start,top,512*end,top+69);
}

// Offset adjacent segments to a shared mitre at each mapped vertex so that
// even the projecting balcony soffit wraps the whole bend without cracks.
function frontage(batch,b,base) {
    const points=b.poly.slice(8,23);
    const normals=points.slice(1).map(([x,z],i)=>{
        const dx=x-points[i][0],dz=z-points[i][1],len=Math.hypot(dx,dz);
        return [-dz/len,dx/len];
    });
    const joins=points.map((p,i)=>{
        const a=normals[i-1]||normals[0],q=normals[i]||normals.at(-1);
        const k=1/(1+a[0]*q[0]+a[1]*q[1]);
        return [(a[0]+q[0])*k,(a[1]+q[1])*k];
    });
    const at=(i,d)=>points[i].map((v,j)=>v+d*joins[i][j]);
    return points.slice(1).map((_,i)=>{
        const face=d=>streetWall(batch,at(i,d),at(i+1,d),base);
        function band(y,h,d,c,from,end) {
            const f=face(d);
            f.panel(f.span/2,y,f.span,h,0,c);
            if (from==null) return;
            const pt=(j,t,z)=>{
                const [X,Z]=at(j,z);
                return [X,base+t,Z];
            };
            f.quad(pt(i,y,from),pt(i+1,y,from),pt(i+1,y,d),pt(i,y,d),c);
            f.quad(pt(i,y+h,d),pt(i+1,y+h,d),pt(i+1,y+h,from),pt(i,y+h,from),c);
            if(end==='left') f.quad(pt(i,y,from),pt(i,y,d),pt(i,y+h,d),pt(i,y+h,from),c);
            if(end==='right') f.quad(pt(i+1,y,d),pt(i+1,y,from),pt(i+1,y+h,from),pt(i+1,y+h,d),c);
        }
        return { face,band };
    });
}

function windowBay(f,x,w,index,level) {
    const y=[3.64,6.083,8.209,10.714][level], h=[1.52,1.46,1.69,1.325][level];
    const glazing=['#5a6063','#757e82','#3e4652','#8c948f','#647178'];
    const frame=level===1 || level===3 ? '#e2d9c8' : '#886244';
    f.panel(x,y,w,h,.023,'#6c503e');
    f.panel(x,y+.04,w-.085,h-.11,.043,frame);
    f.panel(x,y+.1,w-.19,h-.236,.061,(_,Y)=>Y>f.base+y+h*.5 ?
        glazing[(index+2*level)%glazing.length] : '#38393a');
    f.panel(x,y+.086,.051,h-.19,.076,frame);
    if (level!==3) f.panel(x,y+h*.656,w-.097,.058,.081,frame);
    if(level===1) f.box(x,y-.047,w+.083,.067,.172,.18,brown);
    else f.panel(x,y-.047,w+.083,.067,.098,level===3?ivory:brown);
    if (!level) {
        f.panel(x,5.305,w*.82,.6,.038,'#977451');
        f.panel(x,5.35,w*.75,.514,.053,ochre);
        f.panel(x,5.462,w*.45,.218,.067,'#b48863');
    }
}

function terrace(batch,edge,i) {
    // The colonnade belongs to the third upper storey. The loggia
    // behind the columns is darker than the exposed main wall.
    const f=edge.face(.958);
    edge.band(7.797,.138,1.016,ochre,.052);
    edge.band(7.935,.089,1.012,ivory,.921);
    edge.band(8.412,.089,1.032,ivory,.902);
    const n=Math.round(f.span/.127);
    for (let j=0; j<n; j++) {
        const x=(j+.5)*f.span/n;
        f.panel(x,8.012,.058,.411,.023,(_,Y)=>Y>f.base+8.284?'#ad8159':'#e3c4a2');
    }
    if(i%2===1 || i===12) {
        const x=i===12 ? f.span-.09 : .089;
        const [X,Z]=f.point(x,-.063);
        f.box(x,7.912,.207,.606,.075,.25,ochre);
        batch.cyl(X,f.base+8.48,Z,.102,1.655,'#956e50','paint',8,.815);
        f.box(x,8.453,.261,.142,.082,.29,'#ccac87');
        f.box(x,9.979,.279,.134,.091,.319,'#af8e6c');
    }
    edge.band(10.076,.165,1.158,brown,.055);
    edge.band(10.234,.089,1.194,ivory,1.123);
}

function upper(batch,edges,eave,colour) {
    for (const [i,edge] of edges.entries()) {
        const curved=i>0&&i<13;
        const f=edge.face(.088),mid=f.span/2;
        const ink=curved?'#70553e':colour;
        surface(batch,f,mid,3.5,f.span,4.342,0,colour,13*i,9,13*i+(curved?68:312),272);
        f.panel(mid,7.84,f.span,2.361,0,ink);
        surface(batch,f,mid,10.182,f.span,eave-10.182,0,'#dec2a0',8,23,curved?73:297,168);
        edge.band(2.948,.545,curved ? .402:.24,ochre,.127);
        edge.band(3.477,.087,curved ? .473:.306,ivory,.083);
        for(const y of [3.064,3.248,3.414]) edge.band(y,.024,curved ? .417:.251,'#886446');
        edge.band(eave-.184,.155,.256,ochre,.076);
        edge.band(eave-.03,.081,.326,'#60524b',.02);
        if(curved) terrace(batch,edge,i);
        else {
            const x=i===0 ? f.span-2.63 : mid;
            f.box(x,7.814,4.88,.668,.734,.75,ochre);
            f.box(x,8.415,4.9,.087,.808,.82,ivory);
            f.box(x,7.8,4.89,.101,.81,.84,'#9a754f');
            for(const u of [x-1.44,x+1.44]) {
                f.panel(u,8.03,.64,.28,.751,brown);
                for(let j=-2; j<=2; j++) f.panel(u+.113*j,8.03,.055,.28,.766,ivory);
            }
            edge.band(10.077,.12,.624,'#765b45',.044);
            edge.band(10.184,.084,.667,ivory,.086);
        }
        if (i===0) {
            for (const [x,y] of [[6.082,3.99],[5.631,6.153]]) {
                f.box(x,y,.627,.453,.327,.344,'#c2b8a9');
                f.panel(x-.082,y+.062,.341,.32,.349,'#544f49');
                for (let j=0; j<5; j++) f.panel(x-.082,y+.093+j*.064,.344,.019,.36,'#ada18f');
            }
        }
        const centres=curved ? (i%2===0?[mid]:[]) :
            (i===0?[1.5,4.97,7.56]:[1.483,4.13]);
        for (const x of centres) for (let j=0; j<4; j++)
            windowBay(f,x,curved ? Math.min(1.039,f.span-.092) : 1.279,i+Math.floor(x),j);
    }
}

function coffee(ctx,batch,edges,ground) {
    for(let i=1; i<=12; i++) {
        const edge=edges[i], f=edge.face(.186), x=f.span/2;
        edge.band(ground,2.961-ground,.152,steel);
        if (i===2 || i===6 || i===9 || i===11) {
            const [X,Z]=f.point(x,.015);
            f.panel(x,.171,f.span-.142,1.947,.015,'#382e28');
            (ctx.extras.shopBays ||= []).push({ x:X, y:f.base+.171, z:Z, yaw:f.yaw,
                width:f.span-.142, height:1.947, slot:i===9 ? 1 : 0, framed:true, fixedLayout:true });
            f.box(x,.123,f.span,.056,.101,.142,'#67533e');
        } else if (i===4 || i===5) {
            f.panel(x,.048,f.span-.08,2.129,.031,'#6c6154');
            f.panel(x,.176,f.span-.18,1.89,.046,(_,Y)=>Y>f.base+1.1?'#4d5356':'#222631');
            const end=i===4?'left':'right';
            edge.band(-.122,.191,.436,'#605c54',.146,end);
            edge.band(ground,-.122-ground,.661,'#716859',.146,end);
            f.box(x+(i===4?1:-1)*(x-.16),.725,.039,.64,.16,.116,'#bc9d69');
        } else {
            f.panel(x,.116,f.span-.104,2.036,.019,'#504d47');
            for(let j=-3; j<=3; j++)f.panel(x+j*.079,.151,.043,1.945,.036,'#635947');
        }
        // The canvas turns with the corner. Adjacent panels meet at
        // identical offsets along the top and bottom rails.
        const lip=edge.face(1.225), rail=edge.face(.24);
        function point(wall,j,y) {
            const [X,Z]=wall.point(wall.span*j,0);
            return [X,f.base+y,Z];
        }
        const a=point(lip,0,2.213),b=point(lip,1,2.213),c=point(rail,1,2.748),d=point(rail,0,2.748);
        f.quad(a,b,c,d,'#322f31');
        f.quad(d,c,b,a,'#211f1f');
        edge.band(2.074,.141,1.225,'#282529');
        if ([2,10].includes(i)) lettering(batch,lip,lip.span/2,2.087,lip.span*.782,.11,.016,1);
        if (i>=4 && i<8) {
            const sign=edge.face(.482);
            lettering(batch,sign,sign.span/2,2.766,sign.span,.446,0,1,(i-4)/4,(i-3)/4);
        }
    }
    // Keep the tables alongside the building, clear of the road and the
    // double entrance. Only the feet go down to the actual local pavement.
    for (const i of [2,12]) {
        const f=edges[i].face(.17), x=f.span/2, [X,Z]=f.point(x,.769);
        if (ctx.onRoad(X,Z,.79)) continue;
        const y=ctx.ground.heightAt(X,Z)-f.base;
        f.box(x,y,.062,.73,.801,.062,steel);
        f.box(x,y+.724,.552,.049,.981,.477,'#806044');
        for (const sign of [-1,1]) {
            const s=x+sign*.506, yellow='#d99b31';
            f.box(s,y+.429,.406,.047,.982,.413,yellow);
            f.box(s+sign*.202,y+.634,.024,.216,.943,.34,yellow);
            for (const a of [-1,1]) for(const b of [-1,1])
                f.box(s+a*.176,y-.042,.026,sign===a ? .751 : .482,.799+b*.173,.025,yellow);
        }
        ctx.box(X,Z,.746,.248,f.yaw,{prop:true,h:.906});
    }
}

function shops(ctx,batch,edges,ground) {
    coffee(ctx,batch,edges,ground);
    const left=edges[0],right=edges[13],red='#b6312f';
    left.band(ground,2.96-ground,.153,'#d4a878');
    const f=left.face(.155),u=f.span-2.692;
    f.panel(1.646,0,2.183,2.215,.021,'#554335');
    f.panel(1.646,.047,1.719,2.124,.034,'#281f1c');
    for (const side of [-1,1]) {
        f.panel(1.646+side*.368,.216,.672,1.744,.051,'#3e2d2a');
        f.panel(1.646+side*.368,.539,.556,1.356,.062,'#291f1f');
        f.box(1.646+side*.096,.849,.033,.52,.13,.076,ochre);
    }
    for (const x of [.775,2.518]) f.box(x,ground,.141,2.257-ground,.176,.181,brown);
    f.box(1.646,2.205,2.421,.109,.346,.36,ochre);
    f.box(u,2.262,3.988,.612,.163,.182,red);
    lettering(batch,f,u,2.275,3.379,.594,.18,0);
    f.panel(u,.33,4.026,1.807,.02,ivory);
    for (let j=-1;j<=1;j++) f.panel(u+1.317*j,.394,1.223,1.656,.047,red);
    const diagonal=(x,y)=>{const [X,Z]=f.point(u+x,.061);return [X,y+f.base,Z];};
    f.quad(diagonal(-1.911,.418),diagonal(-1.543,.418),diagonal(1.223,2.041),diagonal(.927,2.041),'#ecebe8');
    f.quad(diagonal(1.023,.41),diagonal(1.314,.41),diagonal(.746,2.045),diagonal(.451,2.045),'#efece7');
    right.band(ground,2.96-ground,.156,'#999694');
    const r=right.face(.158),x=r.span/2;
    for (let i=0;i<5;i++)r.panel(x,.326+.57*i,r.span,.024,.019,'#636363');
    r.panel(x,.021,3.211,2.473,.038,'#161819');
    for(const s of [-1,1]) {
        r.panel(x+s*.672,.042,1.283,1.986,.059,'#343538');
        r.panel(x+s*.672,.302,1.179,1.667,.077,'#21252b');
        r.box(x+s*.168,.719,.043,.614,.191,.114,ivory);
        r.box(x+s*1.556,ground,.244,2.42-ground,.243,.26,'#959189');
    }
    r.box(x,2.141,3.147,.512,.264,.27,'#b4b1ad');
    lettering(batch,r,x,2.166,3.079,.457,.277,2);
    r.box(x,-.086,3.42,.17,.414,.438,'#6d6b68');
    r.box(x,ground,3.46,-.086-ground,.673,.697,'#827f79');
}

export function addKogalniceanu(ctx) {
    if (ctx.data.id!=='cismigiu' || ctx.skipBuildings.has(id)) return;
    const b=ctx.data.buildings.find(matches);
    if (!b) return;
    const v=ctx.extras.buildings.geometryCache?.volumes.find(v=>v.source===id);
    if (!v || v.residual || Math.abs(v.roofTop-v.datum-16)>.001 || Math.abs(v.roofTop-v.h-3.52)>.01) return;
    const batch=new GeoBatch(), edges=frontage(batch,b,v.datum);
    upper(batch,edges,v.h-v.datum,spotWallColour(b));
    shops(ctx,batch,edges,v.minH-v.datum);
    const group=batch.build('kogalniceanu-3',{castShadow:false,matOverrides:{finish:atlas()}});
    group.userData.sourceId=id;
    ctx.add(group);
}

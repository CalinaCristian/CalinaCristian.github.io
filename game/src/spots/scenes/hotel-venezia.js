// Hotel Venezia, Strada Pompiliu Eliade 2. The relief follows the surveyed
// street ring. See research/hotel-venezia.md for the operator's views.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, GeoBatch, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w170814776', ivory='#ede1c6', limestone='#c6b599', shadow='#958473';
const wood='#3f3029', slate='#414143', iron='#302c2a', brass='#9b7953';
const street=[[-238,220.3],[-244,233.5],[-244.3,234.8],[-244.6,236],[-244.7,237.3],
    [-244.5,238.4],[-244,239.6],[-243.3,241],[-232.5,247.2]];

function matches(b) {
    return b.id===id && b.name==='Hotel Venezia' && b.tourism==='hotel' && b.k==='yes' &&
        b.estimatedLevels===6 && b.reviewedFloors===5 && b.estimatedRoof==='mansard' &&
        !b.part && !b.hasParts && !b.shop && !b.amenity && !b.mat && !b.c && !b.roofTags &&
        !b.roof && b.roofH==null && b.h==null && b.lv==null && b.minH==null && b.minLv==null &&
        b.poly.length===16 && street.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z);
}

// Prevent generated retail rooms from passing through the hotel entrance.
// The temporary type changes only the backdrop, leaving the source intact.
export function veneziaBackdrop(data) {
    if (data.id!=='cismigiu') return data;
    const i=data.buildings.findIndex(matches);
    if (i<0) return data;
    const buildings=data.buildings.slice();
    buildings[i]={...buildings[i],k:'hotel'};
    return {...data,buildings};
}

// One material for pitted stone, bronze plaques and open ironwork. The
// perforations show the actual glazing and mouldings behind each balcony.
function finish() {
    const sheet=canvas(512,512),g=sheet.getContext('2d'),r=rng(170814776);
    const pixels=g.getImageData(0,0,512,233);
    for (let i=0;i<pixels.data.length;i+=4) {
        pixels.data.fill(r.range(225,265),i,i+3);
        pixels.data[i+3]=255;
    }
    g.putImageData(pixels,0,0);
    g.fillStyle='rgba(127,93,49,.12)';
    for(let i=0;i<530;i++) g.fillRect(r()*512,r.pick([2,78,155,232]),r()*3,2+r()**4*75);
    // Scrolled plaster under the turret and the high pilaster capitals.
    g.fillStyle='#c8b598';
    g.fillRect(0,239,512,76);
    for(let i=0;i<8;i++) {
        const x=32+64*i;
        for (const [y,ink] of [[281,'#937e61'],[277,'#f8e9c8']]) {
            g.fillStyle=ink;
            for (let j=0;j<8;j++) {
                const a=j*Math.PI/4;
                g.beginPath();
                g.ellipse(x+14*Math.cos(a),y+14*Math.sin(a),12,4.5,a,0,Math.PI*2);
                g.fill();
            }
            g.fillRect(x-3,y-3,6,6);
        }
    }
    g.fillStyle='#302922';
    g.fillRect(0,324,512,10);
    g.fillRect(0,339,512,4);
    g.fillRect(0,410,512,9);
    g.lineWidth=4;
    g.strokeStyle='#44372e';
    for(let i=0;i<16;i++) {
        const x=i*32;
        g.fillRect(x,328,5,87);
        g.beginPath();
        g.ellipse(x+18,377,10,30,0,0,Math.PI*2);
        g.stroke();
    }
    g.fillStyle='#9f7650';
    g.fillRect(0,428,512,84);
    g.fillStyle='#f3deb1';
    g.font='bold 51px serif';
    g.textAlign='center';
    g.fillText('HOTEL VENEZIA',256,487);
    const mat=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.83,alphaTest:.34});
    mat.name='venezia-limestone';
    return mat;
}

function p(f,x,y,d) {
    const [X,Z]=f.point(x,d);
    return [X,f.base+y,Z];
}

function detail(batch,f,x,y,w,h,d,c,u,v,U,V) {
    const l=x-w/2,r=x+w/2;
    batch.quad(p(f,l,y,d),p(f,r,y,d),p(f,r,y+h,d),p(f,l,y+h,d),c,'finish',
        [u/512,1-V/512,U/512,1-V/512,U/512,1-v/512,u/512,1-v/512]);
}

// All ribbons, including their soffits, meet on the angle bisectors.
function frontage(batch,b,base) {
    const points=b.poly.slice(0,9);
    const normals=points.slice(1).map(([x,z],i)=>{
        const dx=x-points[i][0],dz=z-points[i][1],len=Math.hypot(dx,dz);
        return [-dz/len,dx/len];
    });
    const joins=points.map((_,i)=>{
        const a=normals[i-1]||normals[0],q=normals[i]||normals.at(-1);
        const k=1/(1+a[0]*q[0]+a[1]*q[1]);
        return [(a[0]+q[0])*k,(a[1]+q[1])*k];
    });
    const at=(i,d)=>points[i].map((v,j)=>v+d*joins[i][j]);
    return normals.map((_,i)=>{
        const face=d=>streetWall(batch,at(i,d),at(i+1,d),base);
        function band(y,h,d,c,back) {
            const f=face(d);
            f.panel(f.span/2,y,f.span,h,0,c);
            if (back==null) return;
            const rear=face(back);
            f.quad(p(rear,0,y,0),p(rear,rear.span,y,0),p(f,f.span,y,0),p(f,0,y,0),c);
            f.quad(p(f,0,y+h,0),p(f,f.span,y+h,0),p(rear,rear.span,y+h,0),p(rear,0,y+h,0),c);
        }
        function paving(a,b) {
            const pt=(j,d,y)=>{
                const [X,Z]=at(j,d);
                return [X,base+y,Z];
            };
            const f=face(0), left=pt(i,a,.05), right=pt(i+1,b,.05);
            f.quad(left,right,pt(i+1,.036,.05),pt(i,.036,.05),'#aa9f94');
            f.quad(pt(i,a,-.15),pt(i+1,b,-.15),right,left,'#8f847a');
        }
        return {face,band,paving};
    });
}

function arch(f,x,y,r,h,d,colour,depth=.18) {
    const pt=(i,t,z)=>p(f,x-(r+t)*Math.cos(i*Math.PI/10),y+(h+t)*Math.sin(i*Math.PI/10),z);
    for(let i=0;i<10;i++) {
        f.quad(pt(i,0,d),pt(i+1,0,d),pt(i+1,.174,d),pt(i,.174,d),i%2?colour:limestone);
        f.quad(pt(i,0,d-depth),pt(i+1,0,d-depth),pt(i+1,0,d),pt(i,0,d),shadow);
    }
    f.box(x,y+h-.059,.186,.301,d+.039,depth+.06,ivory);
}

function windowFrame(f,x,y,w,h,d,colour) {
    f.panel(x,y,w,h,d,shadow);
    f.panel(x,y+.056,w-.109,h-.087,d+.02,wood);
    f.panel(x,y+.117,w-.231,h-.22,d+.034,(_,Y)=>Y>f.base+y+h*.42 ? colour : '#292b2c');
    f.panel(x,y+.059,.047,h-.117,d+.043,wood);
    f.panel(x,y+h*.708,w-.121,.06,d+.052,wood);
    f.panel(x,y-.046,w+.138,.067,d+.077,ivory);
}

function balcony(batch,f,x,y,w,d) {
    f.box(x,y-.135,w+.163,.133,d,.275,limestone);
    detail(batch,f,x,y,w,.538,d-.046,'#ffffff',0,323,352,421);
}

function levels(batch,f,x,w,kind,bay) {
    const curve=kind==='curve',end=kind==='end',principal=kind==='principal';
    const glass=['#51616a','#444f56','#685955','#34414c'];
    for (const [j,y] of [3.955,6.749,9.617,12.607].entries()) {
        const bigArch=!principal && !curve && !end && j===2;
        const width=curve||end ? w : principal?w+(.11*j):w;
        if(bigArch) {
            f.panel(x,y-.102,w+.48,2.411,.017,'#9c8b77');
            arch(f,x,y+1.802,(w+.453)/2,.586,.356,ivory,.322);
            for(const side of [-1,1]) {
                f.box(x+side*(w/2+.325),y-.072,.224,1.899,.338,.336,limestone);
                f.panel(x+side*(w/2+.325),y+.036,.157,1.614,.354,ivory);
            }
        }
        const h=bigArch ? 1.829 : j===3 ? 1.832 : 2.025;
        windowFrame(f,x,y,width,h,.052,glass[(bay+j)%glass.length]);
        if ((principal && j>0) || (bigArch || (!curve&&!end && j===1))) {
            balcony(batch,f,x,y,width+.138,bigArch?.422:.306);
        }
        if ((j===3 || principal) && !end) {
            for(const side of [-1,1]) {
                const cx=x+side*(width/2+.112);
                f.panel(cx,y-.018,.165,h+.129,.121,ivory);
                f.panel(cx,y+h-.139,.251,.183,.153,limestone);
            }
            f.panel(x,y+h+.056,width+.493,.121,.148,ivory);
        }
        if (!bigArch && j===2) f.panel(x,y+h+.015,width+.16,.118,.139,ivory);
    }
    if(!end) {
        f.panel(x,3.533,w,.324,.147,shadow);
        for(let k=-3;k<=3;k++) f.panel(x+k*w/8,3.547,.069,.312,.171,ivory);
    }
}

function upper(batch,edges,ground,colour) {
    for (const [i,e] of edges.entries()) {
        const f=e.face(.086), x=f.span/2;
        detail(batch,f,x,ground,f.span,15.12-ground,0,colour,i*13,8,i*13+(i===0||i===7?381:47),227);
        e.band(ground,.76-ground,.119,limestone);
        for(let j=0;j<6;j++)e.band(.78+j*.421,.031,.124,shadow);
        e.band(3.258,.186,.266,limestone,.061);
        e.band(3.441,.12,.303,ivory,.14);
        e.band(3.851,.079,.301,ivory,.071);
        e.band(12.182,.082,.239,limestone,.078);
        e.band(14.734,.191,.353,limestone,.064);
        e.band(14.912,.208,.56,ivory,.067);
        e.band(15.102,.08,.604,slate,.076);
        if (i>=1 && i<=6) {
            detail(batch,f,x,12.237,f.span,.274,.164,'#ffffff',0,241,316,313);
            for(const side of [-1,1]) {
                // The centre window straddles the seam between faces 3 and 4.
                if ((i===3 && side>0) || (i===4 && side<0)) continue;
                const u=x+side*(x-.102);
                f.panel(u,12.562,.132,2.032,.163,ivory);
                f.panel(u,12.756,.043,1.692,.179,limestone);
                detail(batch,f,u,14.346,.199,.28,.186,'#ffffff',1,241,62,313);
            }
        }
        const n=Math.round(f.span/.785);
        for(let j=0;j<n;j++) f.panel((j+.5)*f.span/n,14.608,.203,.247,.292,ivory);
        if (i===0 || i===7) {
            const bays=i===0?[1.87,5.36,8.85,12.478]:[2.147,6.265,10.175];
            for(const [k,cx] of bays.entries()) {
                const main=i===0?k===3:k===0;
                levels(batch,f,cx,main?1.397:1.49,main?'principal':'room',k);
            }
            for (const u of [i===0?f.span-.356:.356,i===0?10.6:4.065]) {
                f.box(u,3.228,.512,11.48,.333,.349,limestone);
                f.panel(u,3.446,.417,11.156,.356,ivory);
                f.box(u,14.286,.784,.426,.483,.496,ivory);
                f.box(u,3.314,.72,.614,.427,.454,ivory);
            }
        } else if (i!==3 && i!==4) levels(batch,f,x,.819,i===1||i===6?'end':'curve',i);
    }
    const f=streetWall(batch,[-244.79,236.51],[-244.79,238.09],edges[0].face(0).base);
    levels(batch,f,f.span/2,1.094,'curve',4);
    balcony(batch,f,f.span/2,9.617,1.158,.372);
    for (let i=2;i<=5;i++) edges[i].band(6.52,.153,.336,ivory,.041);
}

function dormer(f,x,w,y,ornate) {
    f.box(x,y,w,1.57,.101,1.594,limestone);
    windowFrame(f,x,y+.066,w-.24,1.367,.137,'#746255');
    f.box(x,y+1.549,w+.209,.124,.3,1.888,ivory);
    if (ornate) arch(f,x,y+1.644,w*.49,.276,.259,ivory,.246);
}

// The low street-facing skirts and dormers sit over the native mansard.
// The stepped lantern is ornament above the occupied roof, with an
// estimated finial height. Its base overlaps the core under the cornice.
function roofs(batch,edges,base) {
    const bronze='#675648', dark='#443b35';
    for (const i of [0,7]) {
        const f=edges[i].face(0);
        const l=i===0?0:-1.025,r=i===0?f.span+1.23:f.span;
        f.quad(p(f,l,15.08,.017),p(f,r,15.08,.017),p(f,r,17.808,-1.474),p(f,l,17.808,-1.474),slate);
        f.quad(p(f,l,17.808,-1.474),p(f,r,17.808,-1.474),p(f,r,17.616,-3.921),p(f,l,17.616,-3.921),dark);
        f.box((l+r)/2,17.665,r-l,.149,-1.362,.214,bronze);
        f.quad(p(f,l,17.616,-3.921),p(f,r,17.616,-3.921),p(f,r,15,-3.921),p(f,l,15,-3.921),dark);
        for (const [x,s] of [[l,1],[r,-1]]) {
            const end=[p(f,x,15.08,.017),p(f,x,17.808,-1.474),p(f,x,17.616,-3.921),p(f,x,15,-3.921)];
            if(s===-1)end.reverse();
            f.quad(...end,slate);
        }
        const main=i===0?12.48:2.147;
        dormer(f,main,1.763,15.082,true);
        for(const x of (i===0?[1.87,5.36,8.85]:[6.265,10.175])) dormer(f,x,1.363,15.063,false);
        const [X,Z]=f.point(main,-2.217);
        batch.box(X,base+17.591,Z,.698,.754,.734,bronze,'paint',f.yaw);
        batch.cyl(X,base+18.312,Z,.738,.392,dark,'paint',4,.156,0,f.yaw+Math.PI/4);
        batch.cyl(X,base+18.691,Z,.078,.524,bronze,'paint',5,.18);
    }

    const cx=-241.824,cz=237.245;
    const pt=(k,y,d)=>[cx+d*Math.cos(k*Math.PI/8),base+y,cz-d*Math.sin(k*Math.PI/8)];
    const rings=[[14.88,3.06,bronze],[16.443,2.872,bronze],[17.593,2.298,bronze],
        [18.321,1.538,dark],[18.581,1.397,bronze],[18.696,1.528,dark],[19.48,1.406,dark],
        [19.613,1.625,bronze],[19.794,1.681,dark],[19.951,1.316,bronze],[20.838,.892,bronze],
        [21.572,.319,dark],[21.733,.353,bronze],[21.931,.109,dark]];
    for(let i=1;i<rings.length;i++) {
        const [y,r]=rings[i-1],[Y,R,c]=rings[i];
        for(let j=0;j<16;j++) {
            batch.quad(pt(j,y,r),pt(j+1,y,r),pt(j+1,Y,R),pt(j,Y,R),c,'paint');
        }
    }
    batch.cyl(cx,base+21.927,cz,.109,.405,dark,'paint',8,.001);
    const f=streetWall(batch,[-244.928,235.677],[-244.928,238.813],base);
    f.box(f.span/2,15.11,2.92,1.573,.02,1.16,limestone);
    for(const u of [-.912,0,.912]) windowFrame(f,f.span/2+u,15.171,.744,1.423,.054,'#896451');
    f.box(f.span/2,16.639,3.163,.123,.262,1.77,ivory);
    arch(f,f.span/2,16.748,1.428,.38,.199,ivory,.24);
}

function entrance(ctx,batch,edges,base) {
    // The two central jambs flank a shallow bronze revolving vestibule.
    const f=streetWall(batch,[-244.708,235.068],[-244.708,239.532],base);
    const x=f.span/2;
    f.box(x,.003,4.37,.223,1.476,1.98,limestone);
    f.box(x+1.232,.003,1.824,.124,1.786,1.943,'#b2a18c');
    f.box(x,.079,4.075,2.291,.182,.69,'#aec2b5');
    f.panel(x,1.127,3.922,1.226,.198,'#f7e6c0');
    for(let j=-3;j<=3;j++) {
        f.panel(x+j*.325,1.291,.127,.796,.22,j%2?'#b47a48':'#78a798');
        f.panel(x+j*.325,1.34,.089,.682,.227,j%2?'#eee6d6':'#bcd1bd');
    }
    f.box(x-.698,1.169,.354,.201,.364,.102,wood);
    f.box(x-.482,.089,2.262,1.04,.427,.246,'#71412d');
    f.panel(x-.482,.216,2.017,.73,.439,'#b3794b');
    f.box(x-.482,1.098,2.384,.076,.5,.316,'#493022');
    for(const sign of [-1,1]) {
        const u=x+sign*2.036;
        f.box(u,.012,.302,2.197,.442,.939,limestone);
        const panel=x+sign*1.434,a=panel-.486,b=panel+.486;
        batch.quad(p(f,a,.222,.385),p(f,b,.222,.385),p(f,b,2.331,.385),p(f,a,2.331,.385),'#93aaab','glass');
        f.box(u,2.095,.395,.153,.483,.98,ivory);
        f.box(x+sign*.912,.08,.091,2.038,.522,.134,wood);
        f.box(x+sign*1.423,.086,.041,2.272,.398,.047,brass);
        f.panel(x+sign*1.442,.918,.966,.046,.421,brass);
    }
    f.box(x,2.332,3.814,.08,.449,.281,brass);
    f.box(x,2.372,3.89,.615,.184,.638,limestone);
    arch(f,x,2.221,1.941,.653,.458,ivory,.311);
    for (let i=0;i<6;i++) {
        const u=Math.PI*(i/6-.5),a=x+.925*Math.sin(u);
        const rail=.491+.487*Math.cos(u);
        f.box(a,.076,.044,2.037,rail,.044,wood);
        const V=u+Math.PI/6;
        const b=x+.925*Math.sin(V),other=.491+.487*Math.cos(V);
        f.quad(p(f,a,2.077,rail),p(f,b,2.077,other),p(f,b,2.287,other),p(f,a,2.287,rail),brass);
        f.quad(p(f,a,.226,rail),p(f,b,.226,other),p(f,b,.295,other),p(f,a,.295,rail),wood);
        f.quad(p(f,a,2.287,rail),p(f,b,2.287,other),p(f,b,2.287,.475),p(f,a,2.287,.475),wood);
        batch.quad(p(f,a,.295,rail),p(f,b,.295,other),p(f,b,2.077,other),p(f,a,2.077,rail),'#6f838f','glass');
    }
    detail(batch,f,x,2.382,2.178,.327,.207,'#ffffff',0,429,512,510);
    const [X,Z]=f.point(x,.526);
    ctx.box(X,Z,1.047,.514,f.yaw,{prop:true,h:2.31});
    for (const i of [1,6]) {
        const end=edges[i].face(.169);
        end.box(end.span/2,.822,.612,1.659,.09,.104,wood);
        end.panel(end.span/2,.865,.538,1.57,.102,brass);
        for(let j=0;j<6;j++) end.panel(end.span/2,1.545+.106*j,.35,.031,.116,ivory);
    }
}

function terrace(ctx,f,x) {
    const [X,Z]=f.point(x,1.562);
    if (ctx.onRoad(X,Z,1.641)) return;
    const y=.05;
    f.box(x,y+.034,.112,.521,1.622,.112,iron);
    f.box(x,y+.541,.684,.044,1.902,.666,wood);
    for (const s of [-1,1]) {
        const u=x+s*.797;
        f.box(u,y+.016,.721,.301,1.913,.748,'#4b514f');
        f.box(u,y+.312,.715,.119,1.907,.725,'#a4a499');
        f.box(u+s*.284,y+.38,.161,.415,1.939,.771,'#58605c');
        f.box(u+s*.198,y+.437,.109,.261,1.8,.468,ivory);
    }
    ctx.box(X,Z,1.177,.418,f.yaw,{prop:true,h:.831});
}

function wings(ctx,batch,edges) {
    // Paving below the terrace tapers behind the existing sidewalk.
    const apron=[0,0,0,1.47,2.29,3.32,4.871,4.985,5.174];
    const clear=apron.every((d,i)=>{
        if (!d) return true;
        const edge=edges[i] || edges.at(-1), f=edge.face(d);
        return !ctx.onRoad(...f.point(i===edges.length ? f.span : 0,0),.41);
    });
    if (clear) for (let i=2;i<8;i++) edges[i].paving(apron[i],apron[i+1]);
    const a=edges[0].face(.162);
    for (const x of [1.87,5.36,8.85,12.478]) {
        windowFrame(a,x,.699,1.811,1.918,.019,'#4d5354');
        a.box(x,.616,2.131,.117,.183,.219,limestone);
        for (let i=-4;i<=4;i++) a.panel(x+i*.181,.714,.03,1.895,.112,iron);
    }
    const f=edges[7].face(.17);
    for (const x of [2.147,6.265,10.175]) {
        const w=2.796;
        f.panel(x,.297,w+.182,2.394,.037,wood);
        f.panel(x,.39,w,2.156,.056,'#53483b');
        const [X,Z]=f.point(x,.056);
        (ctx.extras.shopBays ||= []).push({x:X,y:f.base+.39,z:Z,yaw:f.yaw,width:w,
            height:2.156,slot:x===6.265?3:6,framed:true,fixedLayout:true});
        f.box(x,.187,w+.406,.173,.203,.241,limestone);
        if (clear) terrace(ctx,f,x);
    }
    for (const [l,r] of [[.337,3.977],[4.227,12.101]]) {
        const A=p(f,l,2.071,2.194),B=p(f,r,2.071,2.194),C=p(f,r,3.184,.124),D=p(f,l,3.184,.124);
        f.quad(A,B,C,D,'#a24c31');
        f.quad(D,C,B,A,'#753822');
        f.box((l+r)/2,1.947,r-l,.129,2.203,.079,'#873a26');
        f.panel((l+r)/2,1.96,r-l,.024,2.212,'#dab489');
    }
}

export function addVenezia(ctx) {
    if (ctx.data.id!=='cismigiu' || ctx.skipBuildings.has(id)) return;
    const b=ctx.data.buildings.find(matches);
    if (!b) return;
    const v=ctx.extras.buildings.geometryCache?.volumes.find(v=>v.source===id);
    if (!v || v.residual || Math.abs(v.roofTop-v.datum-20)>.001 || Math.abs(v.h-v.datum-15.11)>.01) return;
    const batch=new GeoBatch(),edges=frontage(batch,b,v.datum);
    upper(batch,edges,v.minH-v.datum,spotWallColour(b));
    roofs(batch,edges,v.datum);
    entrance(ctx,batch,edges,v.datum);
    wings(ctx,batch,edges);
    const glass=new MeshStandardMaterial({vertexColors:true,roughness:.18,transparent:true,opacity:.39,depthWrite:false});
    const group=batch.build('hotel-venezia',{castShadow:false,matOverrides:{finish:finish(),glass}});
    group.userData.sourceId=id;
    ctx.add(group);
}

// Smârdan 11 and 13, then Lipscani 29. See research/smardan-hotel.md.
// Mount the street details on the complete source volumes. Keep their
// parts, roof surfaces, passageways and the terrace collision unchanged.
import { DoubleSide, MeshStandardMaterial, Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const hotel='w1475160890', corner='w1456790593', lipscani='r19931924';
const sites={
    [hotel]:{h:22,levels:7,tenants:['n2486324803'],ring:[
        [49.1,-107.7],[45.7,-109.3],[42.6,-110.7],[41.4,-111.2],[43.1,-116.2],[44.2,-115.8],
        [44.4,-115.8],[48.8,-114.5],[51.4,-114.6],[55.1,-114.7],[57,-114.7],[60.3,-114.2],
        [59,-105.4],[49.6,-107.6]]},
    [corner]:{h:13,levels:4,tenants:['n2587594951','n6324709232','n6324709233','n8987690385'],ring:[
        [43.7,-81.7],[36.2,-83.4],[35,-84.9],[33.8,-86.6],[35.3,-92.1],[41.4,-111.2],
        [42.6,-110.7],[45.7,-109.3],[49.1,-107.7],[48.2,-105],[47.5,-102.9],[46.3,-99],
        [45.8,-97.6],[44.7,-89.2],[44.4,-87.5],[44.2,-86]]},
    [lipscani]:{h:26,levels:8,tenants:[],ring:[
        [48.2,-105],[58.5,-102.5],[57.6,-96.4],[57.1,-93],[56.7,-90.1],[56.5,-88.9],
        [56,-85.5],[55.8,-83.8],[55.1,-79.4],[43.7,-81.7],[44.2,-86],[44.4,-87.5],
        [44.7,-89.2],[45.8,-97.6],[46.3,-99],[47.5,-102.9]],
        holes:[[[53.8,-88.7],[49.4,-89.5],[50.1,-92.7],[53.9,-91.9],[55.1,-90.7],[54.9,-89.2],[54.5,-89.2]]]},
};
const pale='#f5ebdb', sand='#dccbb1', limestone='#cdc1ad', ledge='#a2907a',
    walnut='#503021', iron='#272524', copper='#805d39', grey='#999793';
const flutes=[2,315,164,663], plinth=[174,318,432,456], capitals=[175,469,433,650],
    oculus=[446,315,692,561], rail=[447,571,1016,663], crest=[702,316,1015,550],
    plaster=[3,681,505,1016], ashlar=[521,681,1018,1017];

function finish(){
    const atlas=canvas(1024,1024), glow=canvas(256,256);
    const g=atlas.getContext('2d'), e=glow.getContext('2d'), rand=rng(14531);
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    function oval(x,y,w,h,c,a=0){
        g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,2*Math.PI);g.fill();
    }
    function line(x,y,a,b,c,size){
        g.strokeStyle=c;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
    }
    e.scale(.25,.25);e.fillStyle='#000';e.fillRect(0,0,1024,1024);
    // Four slightly different wooden casements. The two final tiles carry
    // the hotel's square and diamond transom patterns.
    for(let i=0;i<6;i++){
        const x=171*i, frame=i>3?'#302825':walnut;
        const gradient=g.createLinearGradient(x,0,x+87,303);
        gradient.addColorStop(0,'#a1acba');gradient.addColorStop(.41,'#576375');gradient.addColorStop(1,'#2d3037');
        rect(x,0,166,304,frame);rect(x+7,7,152,290,gradient);
        for(let j=0;j<[28,137,0,94,49,119][i];j+=3)
            rect(x+j+7,7,3,288,'rgba(219,203,178,'+(.43+.23*Math.cos(j*.34))+')');
        rect(x+79,4,8,294,frame);rect(x,69,166,10,frame);
        if(i===4)for(const y of [32,53])rect(x+4,y,156,4,frame);
        if(i===5)for(const j of [0,1]){
            const u=x+7+j*76;
            for(const s of [-1,1]){
                line(u+38,5,u+38+s*37,37,frame,6);
                line(u+38,69,u+38+s*37,37,frame,6);
            }
        }
        if([1,4,5].includes(i)){
            e.fillStyle='#ffcc96';e.fillRect(x+11,85,64,208);e.fillRect(x+91,85,64,208);
        }
    }
    rect(0,311,166,355,'#dbceb5');
    for(let i=0;i<8;i++){
        const x=5+20*i;
        rect(x,312,7,354,'#a3917b');rect(x+7,312,4,354,'#f2ead4');
    }
    for(const y of [318,438])rect(173,y,260,17,sand);
    for(let i=0;i<7;i++){
        const x=191+i*37;
        rect(x-7,333,14,109,limestone);
        for(const y of [357,411])oval(x,y,14,18,pale);
        rect(x-13,425,26,11,sand);rect(x-5,355,6,64,pale);
    }
    rect(173,469,262,179,ledge);
    for(let i=0;i<6;i++){
        const x=179+43*i;
        rect(x,514,28,114,'#786552');rect(x,474,28,106,sand);
        rect(x,492,28,19,pale);rect(x,561,28,18,limestone);
    }
    for(const [r,c] of [[122,ledge],[117,pale],[99,limestone],[88,iron],[75,'#34373a']])oval(569,438,r,r,c);
    for(const y of [576,588,655])rect(445,y,575,5,iron);
    for(let i=0;i<24;i++)rect(453+24*i,579,3,79,iron);
    for(let i=0;i<6;i++){
        const x=728+51*i;
        rect(x-13,342,26,178,ledge);
        for(let j=0;j<3;j++)oval(x,381+54*j,12,23,sand,.22*j);
        rect(x-24,329,48,15,sand);rect(x-21,519,42,15,limestone);
    }
    rect(0,677,510,347,'#fffdf9');rect(516,677,508,347,'#f8f3e9');
    for(let j=0;j<6;j++){
        const y=683+58*j;
        rect(516,y,508,2,'#c9bda8');rect(516,y+2,508,2,'#fff');
        for(let i=0;i<3;i++)rect(520+195*i+(j%2)*86,y,2,58,'#cabfab');
    }
    for(let i=0;i<2400;i++){
        const x=rand()*993+13,y=689+rand()*314;
        oval(x,y,rand()*9,rand()*6,'rgba(98,73,48,.057)');
    }
    const mat=new MeshStandardMaterial({map:canvasTexture(atlas),side:DoubleSide,alphaTest:.46,
        vertexColors:true,roughness:.66,emissive:'#ffffff',emissiveMap:canvasTexture(glow),emissiveIntensity:0});
    mat.userData.dayGlow=0;mat.userData.nightGlow=.49;mat.name='smardan-hotel-trim';
    return mat;
}

function wall(batch,a,b,v,colour){
    const f=streetWall(batch,a,b,v.datum,true), w=f.span, m=w/2;
    const at=(x,y,d)=>{const [X,Z]=f.point(x,d);return [X,f.base+y,Z];};
    function tile(x,y,width,h,d,uv,tint='#fff',end=d){
        const [l,t,r,b]=uv, X=x-width/2, Y=x+width/2;
        batch.quad(at(X,y,d),at(Y,y,end),at(Y,y+h,end),at(X,y+h,d),tint,'detail',
            [l,1024-b,r,1024-b,r,1024-t,l,1024-t].map(u=>u/1024));
    }
    const band=(y,h,d,c)=>f.box(m,y,w,h,d,d+.016,c);
    function render(y,top,tint=colour,texture=plaster){
        const n=Math.ceil(w/6);
        band(y,top-y,.101,tint);
        for(let i=0;i<n;i++)tile(w*(i+.5)/n,y,w/n,top-y,.115,texture,tint);
    }
    return {...f,at,w,m,band,tile,render,top:v.h-v.datum};
}

function windowBay(f,x,y,width,h,i,depth=.177,lights=1,frame=walnut){
    f.box(x,y,width,h,depth,depth+.019,frame);
    const cell=(width-.084)/lights;
    for(let j=0;j<lights;j++){
        const a=171*(i<4?(i+j)%4:i%6);
        f.tile(x+cell*(j-(lights-1)/2),y+.061,cell-.038,h-.127,depth+.016,[a+4,4,a+161,298]);
    }
    f.box(x,y-.065,width+.17,.074,depth+.097,depth+.119,limestone);
}

// These multipart outlines have no source shop floor. Use the standard
// instanced shop interiors and retain a dark panel behind each opening.
function display(ctx,f,x,y,w,h,slot,layout,n,frame){
    f.box(x,y-.076,w+.151,h+.175,.163,.182,frame);
    f.panel(x,y,w,h,.179,'#334047');
    const [X,Z]=f.point(x,.188);
    (ctx.extras.shopBays ||= []).push({x:X,y:f.base+y,z:Z,width:w,height:h,yaw:f.yaw,
        slot,mappedLayout:layout,framed:true});
    for(let i=1;i<n;i++)f.panel(x+w*(i/n-.5),y,.056,h,.235,frame);
    f.panel(x,y+h*.776,w,.07,.237,frame);
    f.box(x,y-.111,w+.178,.102,.232,.25,limestone);
}

function flags(batch,f){
    const x=f.w-.737;
    for(const s of [-1,1]){
        const point=(u,v)=>f.at(x+s*(.166+u*.51+.069*v),
            4.966+.859*u-.568*v,.239+.813*u+.064*Math.sin(u*6.28+v*2.3)+.231*v);
        batch.rod(f.at(x,4.658,.18),point(1,0),.022,'#575354','paint',5);
        const colours=s<0?['#113973','#f5c34c','#ad262a']:['#b8332d','#fffaf2','#183d78'];
        // Small folded panels attached to the projecting flagstaffs.
        for(let i=0;i<6;i++)for(let j=0;j<3;j++){
            const a=point(.4+.1*i,j/3), b=point(.5+.1*i,j/3);
            const c=point(.5+.1*i,(j+1)/3), d=point(.4+.1*i,(j+1)/3);
            const colour=colours[s<0?Math.floor(i/2):j];
            f.quad(a,b,c,d,colour);f.quad(d,c,b,a,colour);
        }
    }
}

function hotelFront(ctx,edge,board,batch){
    const f=edge(4,3),{m,w,top,band,box,tile}=f;
    // Stone returns over the lower neighbouring roofs.
    for(const [i,j,bottom] of [[5,4,9.97],[6,5,9.97],[7,6,9.97],[8,7,9.97],
        [3,2,12.92],[2,1,12.92],[1,0,12.92]]){
        const g=edge(i,j);
        g.tile(g.m,bottom,g.w,top-bottom,.056,plaster,'#ddcebb');
    }
    f.render(-.54,4.249,'#2c2927');
    f.render(4.249,top,limestone,ashlar);
    band(4.16,.173,.288,ledge);
    const rise=(top-4.33)/5.58, cap=4.33+rise*4;
    for(let j=0;j<4;j++){
        const y=4.33+rise*j;
        windowBay(f,m,y+.338,w*.58,rise-.727,j===1?5:4,.191,2,iron);
        for(const s of [-1,1]){
            const x=m+s*w*.387;
            box(x,y,.633,rise-.022,.237,.249,limestone);
            if(j===1)for(let k=0;k<3;k++)tile(x,y+.14+k*.91,.581,.676,.251,flutes);
            if(j===0)for(let k=0;k<4;k++)box(x,y+.17+k*.683,.701,.496,.319,.335,sand);
            if(j===3)box(x,y+rise-.548,.784,.173,.299,.314,pale);
        }
        box(m,y+rise-.258,w*.594,.137,.282,.312,ledge);
    }
    band(cap-.202,.239,.349,limestone);
    tile(m,cap+.039,w,.266,.383,capitals);
    band(cap+.288,.152,.507,pale);
    const step=(top-cap-.4)/2;
    band(cap+.4+step,step+.108,.136,'#6c7379');
    for(let j=0;j<2;j++){
        windowBay(f,m,cap+.532+j*step,2.786,step-.34,j,j?.297:.207,2);
        for(const s of [-1,1])box(m+s*(j?2.221:1.877),cap+.37+j*step,j?.289:.689,
            step,.367-j*.138,.405,limestone);
    }
    box(m,top-.1,3.052,.146,.418,.437,grey);
    for(const s of [-1,1]){
        box(m+s*2.169,4.271,.091,cap+.018,.419,.284,'#817e78');
        box(m+s*2.005,7.375,.344,.293,.491,.319,iron);
    }
    flags(batch,f);
    display(ctx,f,m-.96,.225,1.812,2.915,9,15,3,copper);
    windowBay(f,m+.991,.087,1.745,3.047,2,.189,1,copper);
    tile(m+.991,1.966,1.646,1.105,.226,rail,'#d2ad72');
    box(m+.797,.812,.043,.767,.291,.074,'#d3ae76');
    box(m+.991,-.402,1.849,.482,.297,.323,limestone);
    board('n2486324803',f,m,3.655,4.044,.628,.201,'#292524','#ddbf87');
}

function balcony(f,x,y,width,d){
    f.box(x,y-.125,width,.147,d,d+.027,limestone);
    f.tile(x,y+.014,width-.105,.679,d-.038,plinth);
    for(const s of [-1,1]){
        const u=x+s*(width/2-.117);
        f.box(u,y,.236,.69,d,d+.029,pale);
        f.box(u,y-.592,.183,.474,d*.561,d*.587,ledge);
        f.box(u,y-.346,.319,.236,d*.801,d*.845,sand);
    }
    f.box(x,y+.641,width+.094,.078,d+.044,d+.074,pale);
}

function cornerFront(ctx,edge,board){
    // Long western wall, short return, diagonal entrance and Lipscani.
    // The bevel's two source segments differ from the chord by 6 cm.
    const fronts=[edge(5,4),edge(4,3),edge(3,1),edge(1,0)];
    const [west,short,bevel,south]=fronts;
    const bands=[[.137,.16,.193,limestone],[3.254,.09,.174,pale],[6.043,.154,.243,pale],
        [6.213,.125,.293,limestone],[8.977,.105,.227,limestone],[10.126,.137,.211,pale],
        [11.93,.126,.342,pale],[12.058,.143,.441,'#615748']];
    for(const [i,f] of fronts.entries()){
        const {w,m,box}=f;
        f.render(-.55,12.095);
        for(const band of bands)f.band(...band);
        for(let j=1;j<=11;j++)f.panel(m,j*.521,w,.016,.122,'#bfae9d');
        const windows=[5,1,1,2][i];
        for(let j=0;j<windows;j++){
            const x=(j+.5)*w/windows;
            windowBay(f,x,6.509,1.283,2.307,j,.169);
            windowBay(f,x,10.262,1.184,1.537,(j+2)%4,.153);
            if(i!==2 && !(i===0 && j===2))f.tile(x,6.274,1.331,.391,.244,plinth);
            box(x,9.202,1.278,.721,.132,.147,'#e6dccc');
        }
    }
    for(let i=0;i<fronts.length-1;i++){
        const a=fronts[i],b=fronts[i+1];
        for(const [y,h,d,c] of [[-.54,12.59,.103,'#e5d7c7'],...bands]){
            a.quad(a.at(a.w,y,d),b.at(0,y,d),b.at(0,y+h,d),a.at(a.w,y+h,d),c);
        }
    }
    // Main entry below the small central balcony and circular window.
    balcony(west,west.m,6.243,2.992,.858);
    west.tile(west.m,4.173,1.279,1.279,.179,oculus);
    windowBay(west,west.m,.086,1.69,2.938,2,.194,1);
    west.box(west.m,-.442,2.332,.524,.383,.414,limestone);
    for(const s of [-1,1])west.box(west.m+s*1.068,.069,.239,3.109,.255,.284,pale);
    west.box(west.m,3.145,2.674,.281,.395,.416,limestone);
    for(const [x,width,n] of [[2.284,2.807,2],[6.409,3.72,3],[15.514,5.091,3]])
        windowBay(west,x,4.209,width,1.365,2,.17,n);
    display(ctx,west,2.24,.275,3.268,2.684,1,1,3,walnut);
    board('n8987690385',west,2.24,3.547,3.586,.444,.213,'#f1e8d9','#743b25');
    display(ctx,west,6.436,.261,3.627,2.705,3,12,3,iron);
    board('n6324709233',west,6.436,3.535,3.878,.536,.219,iron,pale);
    display(ctx,west,14.021,.324,2.748,2.483,9,16,2,walnut);
    display(ctx,west,17.214,.324,3.049,2.483,9,14,2,walnut);
    board('n2587594951',west,15.632,3.576,5.14,.592,.196,'#403329','#eac88d');
    windowBay(short,short.m,3.945,3.127,1.556,2,.183,2);
    display(ctx,short,short.m,.293,3.257,2.478,0,13,3,walnut);
    balcony(bevel,bevel.m,6.251,3.048,.867);
    windowBay(bevel,bevel.m,3.815,2.024,1.889,2,.171,1);
    display(ctx,bevel,bevel.m,.143,1.859,2.474,0,0,2,walnut);
    board('n6324709232',bevel,bevel.m,3.064,2.337,.557,.225,'#302e28','#aadd56');
    for(let j=0;j<2;j++){
        const x=south.w*(.25+.5*j);
        windowBay(south,x,4.097,2.724,1.461,j,.167,2);
        display(ctx,south,x,.303,2.939,2.488,0,j===0?6:12,3,walnut);
    }
}

function lipscaniFront(ctx,edge){
    const f=edge(9,8), {m,w,box,band,tile,top}=f;
    // Blank west party wall rises behind the much lower corner house.
    for(let i=9;i<16;i++){
        const g=edge((i+1)%16,i);
        g.tile(g.m,12.093,g.w,top-12.093,.055,plaster,'#d4c4af');
    }
    f.render(-.52,7.926,'#787a79',ashlar);
    f.render(7.926,top,'#cfbfa9',ashlar);
    for(let j=0;j<6;j++)f.panel(m,4.034+.578*j,w,.056,.133,'#5a534d');
    band(3.577,.244,.294,ledge);band(7.704,.264,.471,'#69645f');
    const pitch=(top-7.913)/5.77;
    for(let i=0;i<3;i++){
        const x=w*(.164+.336*i);
        // No named POI in this outline. Keep the ground-level opening
        // neutral instead of assigning a shop from the neighbouring house.
        if(i===1){
            windowBay(f,x,.127,2.483,3.243,2,.183,2,iron);
            box(m,-.392,2.736,.514,.31,.341,limestone);
        }else display(ctx,f,x,.343,2.601,2.747,9,i===0?15:16,3,iron);
        windowBay(f,x,4.222,1.761,2.743,2,.168,1,iron);
        tile(x,3.96,1.89,.464,.277,plinth);
        for(let j=0;j<5;j++){
            const y=7.959+pitch*j;
            windowBay(f,x,y+.31,2.023,pitch-.642,(i+j)%4,.182,2);
            box(x,y+.107,2.302,.154,.323,.341,limestone);
            if(j===0||j===4)tile(x,y+.168,2.276,.549,.336,rail);
        }
        windowBay(f,x,top-1.878,1.774,1.455,i,.158);
    }
    for(let j=0;j<4;j++){
        const x=.362+(w-.724)*j/3;
        const p=j===0?.268:j===3?w-.268:w*j/3;
        box(p,.027,.457,3.523,.312,.329,'#636262');
        for(let k=0;k<5;k++)box(p,.083+.691*k,.518,.639,.363,.38,'#86847e');
        box(x,8.09,.68,5*pitch-.194,.279,.31,limestone);
        tile(x,8.24,.619,2.963,.301,flutes);
        tile(x,8+3*pitch,.619,1.687*pitch,.3,flutes);
    }
    band(7.931+pitch*3,.249,.498,limestone);
    band(7.87+pitch*5,.178,.392,ledge);
    for(let i=0;i<9;i++)tile(w*(i+.5)/9,7.996+pitch*5,w/9,.251,.404,capitals);
    band(8.244+pitch*5,.104,.489,limestone);
    band(top-.121,.155,.23,grey);
    tile(m,top+.035,w-.73,.517,.168,rail);
    tile(m,3.049,2.536,.367,.289,crest);
}

export function smardanHotel(ctx,signs,outer){
    if(ctx.data.id!=='buc-old-town')return;
    const batch=new GeoBatch(),fronts=[];
    for(const b of ctx.data.buildings){
        const site=sites[b.id];
        if(!site || !b.hasParts || b.part || b.k!=='yes' || b.h!=null || b.lv!=null || b.c || b.mat ||
            b.minH!=null || b.minLv!=null || b.roof || b.roofTags || b.roofH!=null ||
            ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id) ||
            b.estimatedHeight!==site.h || b.reviewedFloors!==site.levels || b.estimatedRoof!=='hipped' ||
            JSON.stringify(site.ring)!==JSON.stringify(b.poly) || JSON.stringify(b.holes)!==JSON.stringify(site.holes))continue;
        const colour=spotWallColour(b),v=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===b.id);
        if(!colour || !v || v.residual || Math.abs(v.roofTop-v.datum-site.h)>.001)continue;
        const shops=site.tenants.map(id=>ctx.data.pois.find(p=>p.id===id && inPoly(p.x,p.z,b.poly)));
        if(!shops.every(Boolean))continue;
        const edge=(i,j)=>wall(batch,b.poly[i],b.poly[j],v,colour);
        function board(id,f,u,y,w,h,d,bg,fg){
            let sign=signs.find(s=>s.source===id)||outer.find(s=>s.source===id);
            if(!sign){
                const poi=shops.find(s=>s.id===id);
                if(!poi?.name)return;
                sign={source:id,text:poi.name};outer.push(sign);
            }
            const [x,z]=f.point(u,d);
            Object.assign(sign,{x,y:f.base+y,z,w,h,yaw:f.yaw,bg,fg,border:false});
        }
        for(const p of shops)(ctx.extras.fittedShopIds ||= new Set()).add(p.id);
        if(b.id===hotel)hotelFront(ctx,edge,board,batch);
        else if(b.id===corner)cornerFront(ctx,edge,board);
        else lipscaniFront(ctx,edge);
        fronts.push(b.id);
    }
    if(!fronts.length)return;
    const group=batch.build('smardan-hotel',{castShadow:false,matOverrides:{detail:finish()}});
    group.userData.noFloor=true;group.userData.fronts=fronts;
    ctx.add(group);
    const eye=new Vector3(),center=group.children[0].geometry.boundingSphere.center;
    ctx.onUpdate((dt,s)=>{
        s.camera.getWorldPosition(eye);
        group.visible=eye.distanceToSquared(center)<188*188;
    });
}

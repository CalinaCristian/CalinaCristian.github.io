// Strada Franceză 9, OSM w657568241. ARCEN Catalog București 9636,
// Monica Buică (25 Oct 2019), https://catalogbucuresti.info/img/9636/32641.jpg
// shows the exposed party wall, paired end bays and long upper balcony.
// 32642.jpg shows the bracket rhythm, 32643.jpg the gridded entrance
// and 32644.jpg the historic monument marker. The ironwork and finishes
// below are drawn approximations. The rooms remain the native shop bays.
import { DoubleSide, MeshStandardMaterial, Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const outline=[[-29,98.5],[-28,93.9],[-26.5,94.6],[-25.7,93],[-27.7,92.1],
    [-27,88.8],[-26.3,85],[-22.5,86.9],[-18,89.2],[-16.6,86.3],[-11.5,75.9],
    [-5.4,79],[2.2,82.8],[3.8,82.4],[4,82],[9.1,84.7],[10.9,84.1],
    [12.6,89.4],[14.3,90.1],[14.1,93.5],[13.3,95.2],[12.5,96.8],
    [10.9,95.9],[10.6,96.4],[7.9,101.7],[4.5,108.6],[2.8,107.7],
    [2,109.1],[3.8,110],[1.6,114.4]];
const cream='#ebd5ae', ochre='#cbad84', bevel='#a88764', iron='#413b34',
    chalk='#ece1cd', ash='#c5bcae', brown='#60432e', sillTone='#aea396', bronzeTone='#534337';
const brick=[1,323,509,703], rail=[519,325,1022,460], stone=[519,469,1022,591],
    dentils=[519,611,1022,699], door=[1,709,176,1021], medallion=[184,725,280,859],
    grill=[190,875,333,1009], arch=[342,718,638,866], lime=[655,718,1020,1014];

// All bays share one sheet and the same night response. Leave genuine
// alpha openings through the balcony rails and around the arched lights.
function details(){
    const sheet=canvas(1024,1024), lights=canvas(256,256);
    const g=sheet.getContext('2d'), e=lights.getContext('2d'), rand=rng(9636);
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    const line=(x,y,a,b,col,w)=>{
        g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
    };
    const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
    e.scale(.25,.25);e.fillStyle='#000';e.fillRect(0,0,1024,1024);
    for(let i=0;i<6;i++){
        const x=171*i, timber=[brown,'#d5ccb8','#533f32','#957557','#d2cabb','#72503d'][i];
        const glass=g.createLinearGradient(x,0,x+65,308);
        glass.addColorStop(0,'#8291a0');glass.addColorStop(.46,'#4a5261');glass.addColorStop(1,'#282731');
        rect(x,0,167,316,timber);rect(x+6,6,155,303,glass);
        for(let j=0;j<[46,149,0,25,69,118][i];j+=2)
            rect(x+7+j,8,2,299,'rgba(207,186,160,'+(.35+.21*Math.cos(j*.47))+')');
        for(const a of [54,108])rect(x+a,6,5,303,timber);
        rect(x,79,166,10,timber);rect(x,88,166,3,'#403936');
        if(i===1||i===5){
            e.fillStyle='#ffc183';
            for(let j=0;j<3;j++)e.fillRect(x+j*53+8,95,44,213);
        }
    }
    // Weathered red brick with irregular areas of surviving plaster.
    rect(0,320,512,385,'#c6ab91');
    const colours=['#9d5640','#b77457','#b66545','#9d614e','#9e5645'];
    for(let j=0;j<42;j++)for(let i=0;i<25;i++)
        rect(i*21.5-j%2*10.75,320+9.2*j,20.4,8.1,colours[Math.floor(rand()*5)]);
    g.clearRect(512,320,512,391);
    rect(654,716,370,307,'#fff8eb');
    for(let j=0;j<2200;j++){
        const x=rand()*494+6,y=rand()*366+328;
        if(Math.cos(x*.03)+Math.sin(y*.062)+Math.sin(x*.078+y*.102)+rand()>1.23)
            circle(x,y,rand()*7,'rgba(222,198,171,.87)');
        circle(662+rand()*351,726+rand()*281,rand()*4,'rgba(125,83,58,.07)');
    }
    for(const y of [332,350,449])rect(518,y,506,6,iron);
    for(let j=0;j<18;j++){
        const x=530+28*j;rect(x,332,3.3,121,iron);
        if(j%2)circle(x+1.5,365,5,iron);
    }
    rect(517,470,507,12,cream);rect(517,574,507,16,cream);
    for(let j=0;j<9;j++){
        const x=546+56*j;
        rect(x-9,481,18,95,ochre);circle(x,502,14,cream);circle(x,552,17,cream);
        rect(x-18,566,36,9,ochre);rect(x-6,485,9,74,cream);
    }
    rect(517,607,507,94,bevel);
    for(let j=0;j<8;j++){
        const x=530+63*j;
        rect(x,642,37,55,'#876f51');rect(x,614,37,56,cream);
        rect(x+3,628,29,11,ochre);rect(x+3,653,29,10,ochre);
    }
    // The radial metal grille, paired locks and dull lower kick plates.
    rect(0,708,178,316,'#adaaa4');
    for(let j=0;j<2;j++){
        const x=6+j*87;
        rect(x,714,77,43,'#666970');rect(x,765,77,185,'#56545a');
        rect(x,955,77,61,'#88847e');
        for(let i=0;i<11;i++){
            const a=x+(j?5:71), b=x+3+7*i;
            line(a,949,b,766,'#d8d7cf',1.8);
            line(a,949,x+(j?76:1),835+i*11,'#d8d7cf',1.5);
        }
        g.lineWidth=2;g.strokeStyle='#d8d7cf';g.beginPath();
        g.arc(x+(j?1:76),936,85,j?Math.PI*1.5:Math.PI*1.15,j?Math.PI*1.85:Math.PI*1.5);
        g.stroke();
        rect(x+(j?2:68),901,7,14,iron);
    }
    rect(184,725,96,134,'#f4ece2');rect(190,731,84,77,'#3b2723');
    for(const side of [-1,1]){
        line(232,737,232+side*34,770,'#fff',4);line(232+side*34,770,232,801,'#fff',4);
    }
    for(let j=0;j<5;j++)rect(198,819+j*7,68,2,'#806e65');
    rect(188,873,148,141,'#c9c2ab');
    for(let j=0;j<10;j++)circle(263,942,61-j*5,j%2?'#5e5b54':'#999381');
    for(let i=0;i<10;i++){
        const a=Math.PI*i/5;
        line(263,942,263+60*Math.cos(a),942+60*Math.sin(a),'#49433b',2);
    }
    for(const [r,c] of [[146,cream],[134,bevel],[126,brown],[115,'#7c7970']]){
        g.fillStyle=c;g.beginPath();g.arc(490,865,r,Math.PI,2*Math.PI);g.fill();
    }
    rect(485,743,10,123,brown);rect(382,824,216,8,brown);
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),emissiveMap:canvasTexture(lights),
        emissive:'#ffffff',emissiveIntensity:0,vertexColors:true,side:DoubleSide,alphaTest:.43,roughness:.65});
    m.userData.dayGlow=0;m.userData.nightGlow=.46;m.name='franceza-nine-detail';
    return m;
}

function face(batch,a,b,datum){
    const w=streetWall(batch,a,b,datum,true);
    const at=(x,y,d)=>{const [u,v]=w.point(x,d);return [u,datum+y,v];};
    const tile=(x,y,width,height,d,[l,t,r,b],end=d,c='#fff')=>{
        const p=x-width/2,q=p+width;
        batch.quad(at(p,y,d),at(q,y,end),at(q,y+height,end),at(p,y+height,d),c,'detail',
            [l,1024-b,r,1024-b,r,1024-t,l,1024-t].map(v=>v/1024));
    };
    const band=(y,h,d,c)=>w.box(w.span/2,y,w.span,h,d,d+.018,c);
    return {...w,at,tile,band};
}

function casement(f,x,y,w,h,d,i,c){
    const u=i%6*171;
    f.box(x,y,w+.192,h+.18,d,d+.01,c);
    f.tile(x,y+.084,w,h,d+.018,[u+3,4,u+161,310]);
    f.box(x,y-.061,w+.297,.088,d+.108,d+.127,cream);
}

function balcony(f,x,y,w,d,stonework=false){
    const n=Math.ceil(w/2.9),pitch=w/n, mat=stonework?stone:rail;
    f.box(x,y-.142,w,.164,d,d+.018,ochre);
    f.box(x,y-.04,w+.052,.069,d+.042,d+.071,cream);
    for(let i=0;i<n;i++){
        const u=x-w/2+pitch*(i+.5);
        f.tile(u,y+.025,pitch,.747,d-.036,mat);
        f.box(u,y-.365,.188,.226,d-.146,d-.118,bevel);
    }
    for(const s of [-1,1])f.tile(x+s*(w/2-.031),y+.025,0,.747,.123,mat,d-.036);
}

// The existing source wall has eleven physical openings. Keep their
// exact rectangles and only dress the gaps between the dark jambs.
function plinth(f){
    const w=f.span;
    const panes=[[1.437,2.33,1],[6.226,2.33,0],[8.494,1.12,1],[10.664,1.12,1],
        [13.411,3.29,0],[16.763,2.33,1],[21.553,2.33,1],[23.82,1.12,0],
        [25.99,1.12,0],[28.737,3.29,0],[32.09,2.33,1]];
    f.band(-.46,1.012,.091,ash);
    f.band(-.459,.789,.169,sillTone);
    f.band(.302,.075,.204,chalk);
    f.band(2.946,1.328,.091,ash);
    for(const y of [3.168,3.607,3.915])f.panel(w/2,y,w,.024,.105,'#8c7e6f');
    f.band(3.844,.081,.169,sillTone);
    f.band(4.029,.151,.241,cream);
    f.band(4.202,.091,.181,bevel);
    let prev=0;
    for(const [x,width,tall] of [...panes,[w+.07,0,1]]){
        const l=x-width/2-.07,r=x+width/2+.07;
        if(l>prev){
            const p=(l+prev)/2;
            f.box(p,.548,l-prev,2.416,.102,.114,ash);
            for(let j=1;j<=5;j++)f.panel(p,.55+.437*j,l-prev,.029,.117,'#857869');
            if(l-prev>.259){
                f.box(p,2.988,l-prev-.063,.561,.147,.154,'#ac9d8c');
                f.box(p,3.037,l-prev-.134,.466,.165,.032,'#cbbeab');
            }
        }
        prev=r;
        if(!width)break;
        const top=tall?2.87:2.27;
        f.box(x,top,width+.14,2.951-top,.092,.098,ash);
        f.box(x,top-.021,width+.235,.093,.167,.187,chalk);
        f.box(x,.465,width+.156,.105,.193,.205,bevel);
        for(const s of [-1,1])f.box(x+s*(width/2+.03),.58,.058,top-.605,.145,.157,brown);
        f.panel(x,.604,.045,top-.604,.136,brown);
        f.panel(x,top-.478,width,.061,.137,brown);
    }
    const u=19.158;
    f.box(u,.129,2.151,3.599,.151,.162,'#85786a');
    f.tile(u,.241,1.77,3.263,.169,door);
    for(const s of [-1,1])f.box(u+s*1.029,.16,.194,3.574,.311,.338,chalk);
    f.box(u,3.724,2.429,.157,.364,.41,cream);
    f.box(u,-.414,2.243,.457,.494,.507,sillTone);
    f.box(u,.039,2.09,.177,.386,.439,chalk);
    f.tile(u+1.02,2.102,.161,.246,.336,medallion);
}

function upper(f,colour){
    const {span:w,box,band,tile}=f,m=w/2;
    // Four occupied tiers over the shop floor, then the shorter set-back
    // under the surveyed 19 m roof. Stagger the three intermediate wings.
    const y0=4.27, pitch=2.98, top=y0+4*pitch;
    band(y0,top-y0,.077,colour);
    for(let j=0;j<5;j++)tile(w*(j+.5)/5,y0,w/5,top-y0,.087,lime,.087,colour);
    for(const x of [m-8.58,m,m+8.58]){
        for(let j=0;j<4;j++){
            const y=y0+j*pitch;
            for(let k=-1;k<=1;k++){
                const u=x+k*2.419;
                casement(f,u,y+(j===1?.626:.361),1.547,j===1?1.779:2.079,.159,
                    (Math.round(x)+k+3*j)%6,j===1?chalk:ochre);
            }
        }
        balcony(f,x,y0+pitch+.025,7.36,.629,true);
        balcony(f,x,y0+2*pitch+.173,7.57,.591);
        for(const s of [-1,1]){
            box(x+s*3.932,y0+.14,.249,3*pitch-.06,.23,.24,cream);
            box(x+s*3.932,y0+3*pitch-.653,.412,.322,.581,.596,bevel);
        }
    }
    balcony(f,m,y0+3*pitch,25.31,1.038,true);
    for(let j=0;j<12;j++)box(m-11.684+j*2.124,y0+3*pitch-.698,.202,.383,.556,.584,ochre);
    for(const x of [2.157,w-2.157]){
        box(x,y0+pitch-.194,3.369,2*pitch+.318,.69,.738,colour);
        f.panel(x,y0+.216,1.635,1.829,.124,bronzeTone);
        tile(x,y0+.272,1.535,1.718,.142,[344,5,501,311]);
        tile(x,y0+1.951,1.971,.932,.167,arch);
        for(const s of [-1,1]){
            const a=x+s*1.393;
            box(a,y0+.29,.338,pitch-.424,.349,.361,ochre);
            box(a,y0+pitch-.675,.416,.496,.686,.713,cream);
            box(a,y0+pitch-.173,.29,2*pitch+.106,.781,.16,cream);
            box(a,y0+3*pitch-.368,.446,.337,.928,.313,bevel);
        }
        casement(f,x,y0+pitch+.448,1.732,1.956,.721,1,cream);
        tile(x,y0+pitch-.017,1.745,.415,.774,stone);
        casement(f,x,y0+2*pitch+.336,1.694,2.132,.732,0,ochre);
        balcony(f,x,y0+2*pitch+.274,2.38,1.085);
        balcony(f,x,y0+3*pitch+.051,3.598,1.003);
        casement(f,x,y0+3*pitch+.371,1.757,1.828,.167,2,cream);
        box(x<m?.107:w-.107,-.363,.083,top+.48,.267,.193,'#865738');
    }
    for(const [x,y,d] of [[2.47,4.493,.57],[m-1.167,7.99,.636],[m+1.351,7.99,.624]]){
        box(x,y,.701,.503,d,.316,'#d7cfc0');
        tile(x-.1,y+.045,.394,.394,d+.018,grill);
    }
    band(top-.399,.153,.24,ochre);
    for(let i=0;i<9;i++)tile(w*(i+.5)/9,top-.304,w/9,.296,.349,dentils);
    band(top-.022,.131,.527,cream);
    // Narrow attic and zinc cap set behind the deeper projecting cornice.
    box(m,top+.108,w-1.01,1.785,.052,1.12,'#aa8f6b');
    for(let i=0;i<11;i++)casement(f,2.36+i*(w-4.72)/10,top+.347,1.278,1.094,.109,i,ochre);
    box(m,top+1.835,w-.86,.135,.231,1.32,'#706f6a');
}

export function francezaNine(ctx){
    const id='w657568241',b=ctx.data.buildings.find(b=>b.id===id);
    if(!b || b.k!=='yes' || !b.hasParts || b.part || b.holes?.length || b.mat || b.c ||
        ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id) ||
        b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null || b.roof || b.roofTags || b.roofH!=null ||
        b.estimatedHeight!==19 || b.reviewedFloors!==6 || b.estimatedRoof!=='hipped' ||
        JSON.stringify(b.poly)!==JSON.stringify(outline))return;
    const colour=spotWallColour(b), v=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===id);
    if(!colour || !v || v.residual || Math.abs(v.roofTop-v.datum-19)>.001)return;
    const batch=new GeoBatch(),edge=(i,j)=>face(batch,b.poly[i],b.poly[j],v.datum);
    const f=edge(0,29);
    plinth(f);
    upper(f,colour);
    const eaves=v.h-v.datum;
    for(const [i,j] of [[1,0],[4,3],[6,4],[29,28],[27,26],[25,24]]){
        const side=edge(i,j),m=side.span/2;
        const high=i===1||i===29?16.225:eaves;
        side.tile(m,4.267,side.span,high-4.267,.059,brick);
        if(high>eaves)side.box(m,eaves-.04,side.span,high-eaves+.04,.032,.218,bevel);
        for(const x of [.244,side.span-.21])side.box(x,6.132,.086,high-6.136,.139,.113,'#784e36');
    }
    const group=batch.build('franceza-nine',{castShadow:false,matOverrides:{detail:details()}});
    group.userData.noFloor=true;
    ctx.add(group);
    const eye=new Vector3(),center=group.children[0].geometry.boundingSphere.center;
    ctx.onUpdate((dt,s)=>{
        s.camera.getWorldPosition(eye);
        group.visible=eye.distanceToSquared(center)<179*179;
    });
}

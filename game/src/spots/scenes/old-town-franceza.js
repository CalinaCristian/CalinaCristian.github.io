// Strada Franceză 22–24 and the other elevation at Ion C. Filitti 17.
// ARCEN 9687 / 9686 and the two street surveys in research/franceza.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

// The part seams are also real vertices of the outline. Do not flatten
// the campus to a bounding box or bridge the kink in its east wall.
const outlines={
    w236194044:[[-115.5,73.2],[-116.1,74.4],[-118.9,80.2],[-123.2,88.9],[-124.4,91.4],[-127.4,97.4],[-128.4,99.6],[-112.9,104.1],[-112,102.2],[-110.3,98.5],[-108.1,95.7],[-107.5,95.1],[-103.3,90.5],[-101.3,88.3],[-96.7,83.2],[-95.8,82.2]],
    w657430492:[[-118.9,80.2],[-101.3,88.3],[-103.3,90.5],[-107.5,95.1],[-123.2,88.9]],
    w657430493:[[-116.1,74.4],[-96.7,83.2],[-95.8,82.2],[-115.5,73.2]],
    w657430494:[[-112,102.2],[-127.4,97.4],[-128.4,99.6],[-112.9,104.1]],
    w657430495:[[-95.8,82.2],[-94.5,82.7],[-93.7,82.3],[-90.7,83.8],[-90.6,84.8],[-89.4,85.4],[-98.6,93.9],[-101,92.2],[-103.3,90.5],[-101.3,88.3],[-96.7,83.2]],
    w657430496:[[-101,92.2],[-105.9,97.3],[-108.1,95.7],[-107.5,95.1],[-103.3,90.5]],
};
const point=([x,z],h)=>[x,h,z];
const trim='#ede0bf', shadow='#927654', chalk='#f6f2e5', slate='#565862',
    zinc='#414047', wood='#413229', frame='#514542';

export function prepareFranceza(ctx){
    const {buildings,pois}=ctx.data;
    const campus=pois.find(p=>p.id==='n3135914029' && p.amenity==='university');
    if(!campus || campus.x!==-110.8 || campus.z!==87.3)return;
    const rows=Object.entries(outlines).map(([id,poly],i)=>{
        const b=buildings.find(x=>x.id===id), part=i>0 && i<4;
        if(!b || b.k!==(part?'part':'yes') || !!b.part!==part || !!b.hasParts!==(i===0) ||
            b.h!=null || b.minH!=null || b.lv!=null || b.minLv!=null || b.holes?.length ||
            b.roof || b.roofH!=null || b.roofTags || b.estimatedHeight!=null || b.estimatedRoof ||
            ctx.skipBuildings.has(id) || JSON.stringify(poly)!==JSON.stringify(b.poly))return;
        return b;
    });
    if(!rows.every(Boolean))return;
    for(const b of rows){
        ctx.skipBuildings.add(b.id);
        if(!b.part)ctx.exclude.push(b.poly);
    }
    return ()=>build(ctx,rows);
}

function build(ctx,rows){
    const [main,middle,north,south,house,wing]=rows;
    const p=main.poly, a=house.poly, q=wing.poly, b=new GeoBatch();
    const heights=[...p,...a,...q].map(([x,z])=>ctx.ground.heightAt(x,z));
    const y=Math.max(...heights), low=Math.min(...heights)-.26;
    const wall=(l,r)=>streetWall(b,l,r,y,true);
    function solid(row,poly,top){
        b.prism(poly,low,y+top,spotWallColour(row),'paint',{noTop:true});
        ctx.poly(poly,{source:row.id,y0:low,y1:y+top,
            ...(row.part?{sources:[main.id,row.id]}:{})});
    }
    function flat(row,poly,h){
        solid(row,poly,h);
        b.flat(poly,y+h,slate,'paint');
    }
    // Each roof strip slopes from an actual street edge up to its
    // mapped inner edge. The return triangles close both gables.
    function mansard(row,indices,eave,rise){
        const corners=indices.map(i=>p[i]);
        solid(row,row.poly,eave);
        const [L,R,U,V]=corners.map((v,i)=>point(v,y+eave+(i>1?rise:0)));
        b.quad(L,R,U,V,slate,'paint');
        const r=point(corners[2],y+eave),l=point(corners[3],y+eave);
        b.quad(R,r,U,U,slate,'paint');
        b.quad(l,L,V,V,slate,'paint');
        return wall(corners[0],corners[1]);
    }
    const fr=mansard(north,[15,0,1,14],11,2.18);
    flat(main,[p[1],p[2],p[13],p[14]],13.18);
    flat(middle,middle.poly,18.45);
    flat(main,[p[3],p[4],p[5],p[8],p[9],p[10],p[11]],17.55);
    const fi=mansard(south,[6,7,8,5],15,2.55);
    // The rear section of the mansard is screened by a dark projecting
    // roof on Filitti. Franceză has a fine open railing instead.
    for(const face of [fr,fi]){
        const back=face===fr?wall(p[14],p[1]):wall(p[5],p[8]);
        if(face===fr){
            back.panel(back.span/2,13.34,back.span-.08,.042,.022,zinc);
            for(let i=0;i<=24;i++)back.panel(i*back.span/24,13.17,.035,.52,.027,zinc);
            back.box(back.span/2,13.68,back.span,.055,.08,.09,zinc);
        }else{
            back.panel(back.span/2,17.5,back.span,.94,.018,zinc);
            back.box(back.span/2,18.4,back.span+.21,.14,.66,.86,zinc);
        }
    }
    // The tall blind return continues over the lower annex. The small
    // high lights are visible from both ends of the vacant lot.
    for(const side of [wall(p[8],p[9]),wall(p[9],p[10]),wall(p[11],p[12]),wall(p[12],p[13])]){
        for(let i=1;i+.36<side.span;i+=2.5)side.panel(i,16.38,.72,.51,.025,'#625f59');
    }
    // No. 24 projects only on its top three levels. Follow the full
    // mapped perimeter there, then return to the chord between the
    // shoulders at the recessed door. Close the underside over the walk.
    const base=[a[0],a[1],...a.slice(4)];
    solid(house,base,6.2);
    b.prism(a,y+6.2,y+16,spotWallColour(house),'paint',{noTop:true,bottom:true});
    b.flat(a,y+16,slate,'paint');
    ctx.poly(a,{source:house.id,y0:y+6.2,y1:y+16});
    flat(wing,q,13.4);
    franceza(fr);
    filitti(fi);
    casa(wall,a,q);
    ctx.add(b.build('franceza-filitti'));
}

// Offsets are measured from the mapped face. Keep the glazing behind
// the sash, and the ornament clear of the wall even at grazing angles.
function windowBay(f,x,y,w,h,{d=.08,dark=false,three=false,shade=0}={}){
    const sash=dark?frame:chalk;
    f.panel(x,y,w,h,d-.035,shadow);
    f.panel(x,y+.06,w-.14,h-.12,d-.027,sash);
    // The light caught at the top of the glass falls off to the sill.
    f.panel(x,y+.14,w-.3,h-.28,d-.018,(_,v)=>{
        const t=(v-f.base-y)/h;
        return t>.5?['#56616d','#686968','#797c80'][shade%3]:['#31343a','#434341','#45494e'][shade%3];
    });
    const bars=three?[-w*.145,w*.145]:[0];
    for(const u of bars)f.panel(x+u,y+.1,.075,h-.2,d,sash);
    if(h>1)f.panel(x,y+h*.665,w-.23,.085,d+.008,sash);
    f.box(x,y-.055,w+.14,.09,d+.116,d+.126,trim);
    f.box(x,y+h-.045,w+.12,.093,d+.08,d+.09,trim);
}

function door(f,x,w,h,bars){
    f.panel(x,.04,w+.24,h+.14,.045,shadow);
    f.panel(x,.05,w,h,.07,wood);
    for(const u of [-1,1]){
        const c=x+u*w*.235;
        f.panel(c,.57,w*.39,h-.69,.088,(_,y)=>y-f.base>1.8?'#564f46':'#242120');
        f.panel(c,.17,w*.38,.29,.091,frame);
        f.panel(c-u*.21,.98,.034,.29,.111,'#b89852');
    }
    f.panel(x,h-.63,w,.105,.104,wood);
    if(bars)for(let i=-4;i<=4;i++)f.panel(x+i*w/10,.48,.028,h-.5,.125,'#1f2020');
    f.box(x,-.13,w+.2,.2,.18,.21,'#84786a');
}

function frieze(f,y){
    const mid=f.span/2;
    for(const [off,h,d,col] of [[-.69,.09,.16,trim],[-.34,.12,.24,shadow],[-.23,.2,.37,trim],[-.035,.064,.42,zinc]])
        f.box(mid,y+off,f.span,h,d,d+.01,col);
    const n=Math.round(f.span/.33);
    for(let j=0;j<n;j++)f.box((j+.5)*f.span/n,y-.54,.17,.22,.24,.255,trim);
}

function ornament(f,x,y,w){
    // Unequal drops and round end blocks of the relief above each bay.
    f.panel(x,y,w,.61,.06,shadow);
    f.panel(x,y+.045,w-.09,.52,.07,trim);
    for(let i=-4;i<=4;i++){
        const h=y+.13+.25*(i/4)**2;
        f.panel(x+i*w*.09,h,w*.09,.082,.088,shadow);
        f.panel(x+i*w*.09,h+.08,w*.09,.09,.09,chalk);
    }
}

function dormer(f,x,eave,w,colour,sloped){
    const h=sloped?1.79:1.61;
    // The cheeks disappear into the sloping sheets behind each opening.
    f.box(x,eave,w,h,.044,sloped?1.57:1.1,colour);
    windowBay(f,x,eave+.09,w*.64,h-.39);
    f.box(x,eave+h-.08,w+.23,.1,.24,.75,trim);
    const pt=(u,v,d)=>{
        const [X,Z]=f.point(x+u*w,d);
        return [X,f.base+eave+h+v,Z];
    };
    const ridge=pt(0,.33,.14), l=pt(-.56,.02,.14),r=pt(.56,.02,.14);
    f.quad(l,r,ridge,ridge,trim);
    const depth=sloped?-1.82:-1.25;
    f.quad(l,ridge,pt(0,.33,depth),pt(-.56,.02,depth),zinc);
    f.quad(ridge,r,pt(.56,.02,depth),pt(0,.33,depth),zinc);
}

function franceza(f){
    const mid=f.span/2, bay=f.span/7;
    f.panel(mid,-.4,f.span,1.14,.016,'#97897a');
    for(let j=1;j<10;j++)f.panel(mid,.4*j,f.span,.026,.028,'#bba981');
    f.box(mid,3.78,f.span,.23,.26,.28,trim);
    f.box(mid,3.98,f.span,.056,.28,.29,zinc);
    for(let j=0;j<=7;j++){
        const x=.24+j*(f.span-.48)/7;
        f.box(x,4.04,.42,6.34,.12,.13,trim);
        f.box(x,10.09,.52,.16,.17,.18,trim);
        f.panel(x,9.49,.24,.46,.135,'#dbc8a2');
    }
    for(let j=0;j<7;j++){
        const x=(j+.5)*bay;
        if(j>=2 && j<=4)door(f,x,1.6,2.89,false);
        else windowBay(f,x,.69,1.84,2.22,{dark:true,shade:j});
        windowBay(f,x,4.54,1.9,1.97,{shade:j});
        windowBay(f,x,7.93,1.39,1.89,{shade:j+1});
        f.panel(x,6.98,1.22,.49,.046,shadow);
        f.panel(x,7.03,1.11,.39,.055,trim);
        ornament(f,x,9.84,1.48);
        dormer(f,x,11,1.7,trim,false);
    }
    for(const x of [2*bay,5*bay])f.box(x,.035,.082,10.85,.25,.25,frame);
    frieze(f,11);
}

function filitti(f){
    const mid=f.span/2,bay=f.span/5;
    f.panel(mid,-.4,f.span,3.61,.014,'#cf9582');
    f.panel(mid,-.39,f.span,.8,.024,'#978878');
    f.panel(mid,3.22,f.span,4.66,.018,'#c8a16a');
    for(let j=1;j<16;j++)f.panel(mid,.49*j,f.span,.035,.033,j<7?'#a76d59':'#a27d4a');
    f.box(mid,7.69,f.span,.16,.25,.26,trim);
    f.box(mid,7.85,f.span,.07,.26,.27,frame);
    for(let j=0;j<5;j++){
        const x=(j+.5)*bay;
        if(j===0||j===4)windowBay(f,x,.81,1.76,1.93,{dark:true});
        else door(f,x,1.61,2.72,true);
        for(const h of [4.02,5.84])windowBay(f,x,h,1.8,1.44,{shade:j});
        windowBay(f,x,8.53,1.88,2.46,{shade:j});
        windowBay(f,x,12.25,1.83,1.84,{shade:j+1});
        ornament(f,x,11.35,1.55);
        f.box(x,8.36,1.98,.1,.28,.29,trim);
        for(let i=-4;i<=4;i++)f.panel(x+i*.194,7.92,.094,.44,.147,trim);
        dormer(f,x,15,1.72,trim,true);
    }
    for(const x of [bay,bay*4])f.box(x,.03,.118,14.97,.24,.25,frame);
    frieze(f,15);
}

function casa(wall,a,q){
    // From the street the three upper floors wrap the projecting bay.
    const bay=wall(a[3],a[2]), left=wall(a[4],a[3]),right=wall(a[2],a[1]);
    for(const f of [wall(a[5],a[4]),left,bay,right,wall(a[1],a[0])]){
        f.box(f.span/2,15.89,f.span,.16,.13,.14,zinc);
        if(f!==left && f!==right && f!==bay)f.panel(f.span/2,-.4,f.span,4.1,.012,'#a69074');
    }
    const x=bay.span/2;
    for(let i=0;i<3;i++){
        const h=7.12+i*3.11;
        windowBay(bay,x,h,2.49,2.07,{dark:true,three:true,shade:i});
        for(const f of [left,right])windowBay(f,f.span/2,h,.78,2.07,{dark:true,shade:i});
        if(i<2)for(let j=-1;j<=1;j++)ornament(bay,x+j*.78,h+2.29,.7);
    }
    bay.box(x,6.19,bay.span,.14,.16,.19,trim);
    const doorWall=wall(a[4],a[1]), mid=doorWall.span/2;
    doorWall.panel(mid,-.4,doorWall.span,4.1,.012,'#a69074');
    door(doorWall,mid,doorWall.span-.2,3.52,false);
    // The circular fan is behind the bay, divided by two wide piers.
    const arc=(angle,r,d)=>{
        const [X,Z]=doorWall.point(mid+Math.cos(angle)*r,d);
        return [X,doorWall.base+3.69+Math.sin(angle)*r,Z];
    };
    const r=mid-.16;
    for(let j=0;j<20;j++){
        const start=j*Math.PI/20, end=(j+1)*Math.PI/20;
        const pivot=arc(0,0,.05);
        doorWall.quad(pivot,arc(start,r,.05),arc(end,r,.05),pivot,'#44464a');
        doorWall.quad(arc(start,r+.1,.07),arc(end,r+.1,.07),arc(end,r,.07),arc(start,r,.07),wood);
    }
    for(const s of [-1,1]){
        doorWall.panel(mid+s*.47,3.69,.073,r-.05,.096,wood);
        doorWall.panel(mid+s*1.11,3.66,.38,r-.075,.115,trim);
    }
    doorWall.panel(mid,4.98,1.83,.075,.097,wood);
    doorWall.box(mid,3.56,doorWall.span,.12,.13,.14,trim);
    const east=wall(a[6],a[5]), rear=wall(q[1],q[0]);
    for(const [f,h] of [[east,16],[rear,13.4]]){
        f.box(f.span/2,h-.1,f.span,.17,.29,.32,zinc);
        f.box(.62,0,.12,h,.15,.16,frame);
    }
    for(const h of [4.5,7.15,9.8,12.45,14.8]){
        for(const u of [1.37,east.span-2.18])east.panel(u,h,.34,.52,.043,frame);
        if(h<12.46){
            for(const u of [2.1,4.58])windowBay(rear,u,h-.99,1.72,1.64,{shade:1});
        }
    }
}

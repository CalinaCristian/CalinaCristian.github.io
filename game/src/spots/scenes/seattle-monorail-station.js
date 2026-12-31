// Seattle Center terminal before the 2026 construction. Dimensions in local metres.
// Photographs, dates and alignment with w161609433 in research/monorail-station.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, textPlane } from '../kit.js';

const iron='#262931', enamel='#e1e2de', edge='#a8b0b6', glass='#374753';
const centre=-51.8, entrance=-68.9, west=-59, east=2;

// The two rows stand proud of separate black rails. Each red return has a
// narrower illuminated stroke on the south face so the sign also reads at night.
function lettering(st,y){
    const arc=(start,end,n)=>Array.from({length:n+1},(_,i)=>{
        const t=start+(end-start)*i/n;
        return [.5+.47*Math.cos(t),.5+.47*Math.sin(t)];
    });
    const glyphs={
        A:[[[0,0],[.5,1],[1,0]],[[.22,.36],[.78,.36]]],
        L:[[[.15,1],[.15,0],[.85,0]]],
        W:[[[0,1],[.25,0],[.5,.84],[.75,0],[1,1]]],
        E:[[[.87,1],[.13,1],[.13,0],[.87,0]],[[.13,.5],[.76,.5]]],
        G:[[...arc(.75,Math.PI*2,14),[.56,.5]]],
        M:[[[0,0],[.25,1],[.5,.16],[.75,1],[1,0]]],
        O:[arc(0,Math.PI*2,16)],
        N:[[[.08,0],[.08,1],[.92,0],[.92,1]]],
        R:[[[.12,0],[.12,1],[.62,1],[.82,.92],[.91,.74],[.82,.56],[.62,.48],[.12,.48]],[[.53,.48],[.93,0]]],
        I:[[[.5,0],[.5,1]]]
    };
    const z=entrance-.56;
    for(const [row,w,base] of [['MONORAIL',7.85,y+.32],['ALWEG',5,y+1.66]]){
        st.box(centre,base-.14,z,w,.42,.29,iron,'paint');
        for(let i=0;i<row.length;i++){
            const left=centre+(i-(row.length-1)/2)*.94-.336;
            for(const path of glyphs[row[i]])for(let j=1;j<path.length;j++){
                const [a,b]=path[j-1],[c,d]=path[j];
                const dx=(c-a)*.672,dy=(d-b)*.685,angle=Math.atan2(dy,dx);
                const x=left+(a+c)*.336,h=base+(b+d)*.3425;
                const length=Math.hypot(dx,dy);
                st.boxC(x,h,z+.224,length+.058,.133,.141,'#8c1018','paint',0,0,angle);
                const point=(u,v)=>[x+(u*dx-v*dy)/length,h+(u*dy+v*dx)/length,z+.309];
                const l=length*.5+.012;
                st.quad(point(-l,-.023),point(l,-.023),point(l,.023),point(-l,.023),'#fb2318','glow');
            }
        }
    }
    for(const dx of [-2.32,0,2.32]){
        st.box(centre+dx,y,z-.1,.09,1.79,.115,iron,'steel');
        if(dx)st.rod([centre+dx*.4,y+.45,z-.15],[centre+dx,y+1.65,z-.15],.053,iron,'steel',6);
    }
}

function entranceRoof(st,y){
    const left=west,right=-44.6;
    const p=(x,i)=>[x,y+.99*Math.sin(Math.PI*i/12),entrance+.88*Math.cos(Math.PI*i/12)];
    for(let i=0;i<6;i++){
        st.quad(p(left,i),p(right,i),p(right,i+1),p(left,i+1),enamel,'paint');
        for(let j=0;j<=9;j++){
            const x=left+(right-left)*j/9;
            st.rod(p(x,i),p(x,i+1),.034,edge,'paint',5);
        }
    }
    for(const [y0,z] of [[y,entrance+.88],[y+1,entrance-.02]])
        st.box((left+right)/2,y0-.09,z,right-left,.16,.15,iron,'paint');
    st.box((left+right)/2,y,entrance+.45,right-left,.06,.93,edge,'paint');
    lettering(st,y+1);
}

function concourse(ctx,st,deck){
    // White information booth to the left of the ticket readers, seen
    // from Thomas Street. Keep the centre aisle and all track ends clear.
    const x=-55.45,z=-79.9,blue='#374f70';
    st.cyl(x,deck,z,1.02,.12,iron,'paint',20);
    st.cyl(x,deck+.12,z,1.06,.93,enamel,'paint',20);
    st.cyl(x,deck+1.05,z,1.03,1.17,glass,'paint',20);
    st.cyl(x,deck+2.22,z,1.07,.16,enamel,'paint',20);
    st.cyl(x,deck+2.38,z,1.08,.31,blue,'paint',20);
    for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        st.box(x+Math.cos(a)*1.014,deck+1.035,z+Math.sin(a)*1.014,.078,1.2,.153,enamel,'paint',-a);
    }
    const sign=textPlane('INFORMATION',1.36,.203,{bg:blue,fg:'#ffffff',ppm:245});
    sign.position.set(x,deck+2.536,z+1.092);
    // Curve the lettering around the kiosk cap without a flat board protruding at each end.
    sign.geometry.dispose();
    sign.geometry=new THREE.PlaneGeometry(1.36,.203,12);
    const pos=sign.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
        const a=pos.getX(i)/1.092;
        pos.setXYZ(i,1.092*Math.sin(a),pos.getY(i),1.092*(Math.cos(a)-1));
    }
    sign.geometry.computeVertexNormals();
    ctx.add(sign);
    ctx.circle(x,z,1.08,2.69,{y:deck,source:'w161609433'});
    // Slatted waiting bench and the dark litter bin in the entrance view.
    for(let i=0;i<5;i++){
        st.box(-56.77+i*.091,deck+.41,-73.25,.076,.047,1.83,iron,'steel');
        st.box(-56.8,deck+.49+i*.086,-73.25,.049,.068,1.83,iron,'steel');
    }
    for(const b of [-73.91,-72.59])st.box(-56.59,deck,b,.35,.41,.061,iron,'steel');
    ctx.box(-56.59,-73.25,.27,.92,0,{y0:deck,y1:deck+.92});
    st.cyl(-46.46,deck,-71.77,.319,.91,iron,'paint',12);
    st.cyl(-46.46,deck+.91,-71.77,.36,.082,edge,'paint',12);
    st.cyl(-46.46,deck+.992,-71.77,.24,.012,'#171818','paint',12);
    ctx.circle(-46.46,-71.77,.36,1,{y:deck});
    for(let i=0;i<3;i++){
        const a=-56.54,b=-76.7+i*1.05;
        st.box(a,deck,b,.55,1.31,.78,'#808e9d','paint');
        st.box(a,deck+1.31,b,.55,.28,.77,'#b1bec3','paint');
        st.box(a+.288,deck+.94,b,.046,.51,.6,iron,'paint');
        st.box(a+.322,deck+1.1,b,.05,.27,.45,'#547694','paint');
        st.box(a+.303,deck+.74,b,.067,.075,.38,iron,'paint');
        st.box(a+.313,deck+.38,b,.06,.14,.42,glass,'paint');
        st.box(a+.356,deck+.41,b,.06,.061,.32,iron,'paint');
        ctx.box(a,b,.28,.4,0,{y0:deck,y1:deck+1.59});
    }
    for(let i=0;i<5;i++){
        const a=-51+i*.94,b=-74.3;
        st.box(a,deck,b,.29,.87,1.29,edge,'paint');
        st.box(a,deck+.87,b,.31,.18,1.33,iron,'paint');
        st.box(a,deck+1.05,b+.46,.19,.032,.26,glass,'paint');
        ctx.box(a,b,.15,.655,0,{y0:deck,y1:deck+1.08});
    }
    st.box(-50.12,deck+2.46,-69.83,1.44,.72,.14,iron,'paint');
    st.box(-50.12,deck+2.525,-69.747,1.31,.49,.026,'#335177','paint');
    for(let j=0;j<3;j++)st.box(-50.25,deck+2.62+j*.132,-69.719,.91,.041,.025,enamel,'paint');
}

// The skylights follow the diverging beams. Solid flat strips cover the
// three platforms between and outside them.
export function buildStation(ctx,deck,tracks){
    const st=new GeoBatch(), y=deck+3.18, pos=[];
    const ends=[-93.5,-69.42],n=8,bays=20;
    const axes=tracks.map(line=>{
        const [u,v]=line[0], [a,b]=line.find(([x])=>x>=east);
        return x=>v+(x-u)*(b-v)/(a-u);
    });
    const panel=(x,k)=>[ends[0],axes[0](x)-1.91,axes[0](x)+1.91,axes[1](x)-1.91,axes[1](x)+1.91,ends[1]][k];
    for(const i of [0,2,4]){
        const corners=[[west,panel(west,i)],[east,panel(east,i)],[east,panel(east,i+1)],[west,panel(west,i+1)]];
        st.prism(corners,y,y+.17,'#b9b6ae','paint',{bottom:true});
        for(const k of [i,i+1]){
            const z=panel(west,k),dz=panel(east,k)-z;
            st.box((west+east)/2,y-.19,z+dz/2,Math.hypot(east-west,dz),.37,.16,iron,'steel',-Math.atan2(dz,east-west));
        }
        for(let j=0;j<=bays;j+=2){
            const x=west+(east-west)*j/bays,z=panel(x,i),w=panel(x,i+1)-z;
            st.box(x,y-.21,z+w/2,.15,.24,w,iron,'steel');
            if(j<bays)st.box(x+1.4,y-.089,z+w/2,2.46,.089,.079,'#f0e8d5','glow');
        }
    }
    for(const axis of axes){
        const arch=(x,i,d=0)=>[x,y+.15+(1.44+d)*Math.sin(Math.PI*i/n),axis(x)-(1.91+d)*Math.cos(Math.PI*i/n)];
        for(let i=0;i<n;i++){
            pos.push(...arch(west,i),...arch(west,i+1),...arch(east,i+1),
                ...arch(west,i),...arch(east,i+1),...arch(east,i));
            for(let j=0;j<=bays;j++){
                const x=west+(east-west)*j/bays;
                // Inside and outside strips replace hundreds of capped
                // cylinders. Keep the two faces clear of the glazing.
                st.quad(arch(x-.052,i,.023),arch(x-.052,i+1,.023),arch(x+.052,i+1,.023),arch(x+.052,i,.023),edge,'paint');
                st.quad(arch(x-.052,i,-.023),arch(x+.052,i,-.023),arch(x+.052,i+1,-.023),arch(x-.052,i+1,-.023),edge,'paint');
            }
        }
    }
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geom.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({color:'#eef1ef',roughness:.55,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false});
    material.name='monorail-canopy';
    const canopy=new THREE.Mesh(geom,material);
    canopy.name='monorail-station-canopy';
    canopy.renderOrder=2;
    ctx.add(canopy);
    for(let i=0;i<=bays;i+=2)for(const z of ends){
        const x=west+(east-west)*i/bays, bottom=ctx.ground.heightAt(x,z);
        st.box(x,bottom,z,.3,y-bottom,.31,iron,'steel');
        ctx.box(x,z,.15,.155,0,{y0:bottom,y1:y});
    }
    entranceRoof(st,y);
    concourse(ctx,st,deck);
    ctx.add(st.build('monorail-station'));
    ctx.extras.monorailStation={canopy:[west,ends[0],east,ends[1]],ribs:2*(bays+1),source:'Seattle Center Monorail, Sara Beth, 2023. See monorail-station.md.'};
}

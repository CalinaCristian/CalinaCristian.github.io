// Palatul Victoria, the two wings perpendicular to the main arcade.
// Sources and measured limits in research/victoria-sides.md.
const bronze='#483d31',post='#d2c5a8',stone='#e9dec4',shadow='#98886f';
const lights=['#647880','#556c76','#536369','#60717a'];

// The narrow glazing is recessed behind two existing stone fins. Extract
// the visible pieces from the union, not the full rectangular glass part.
export function victoriaElevations(layers){
    const edges=[];
    for(const q of layers.find(l=>l.y0===9 && l.height===14)?.polygons || []){
        q.ring.forEach((a,i)=>{
            const b=q.ring[(i+1)%q.ring.length];
            if(Math.sign(a[0])===Math.sign(b[0]) && Math.abs(a[0])>46 &&
                Math.abs(a[0]-b[0])<.3 && Math.abs(a[1]-b[1])>2)
                edges.push(a[1]<b[1]?[a,b]:[b,a]);
        });
    }
    const sides=[];
    for(const sign of [-1,1]){
        const side=edges.filter(([[x]])=>sign*x>0);
        const wall=side.find(([a,b])=>a[1]<-32 && b[1]>3 && b[1]<5 && b[1]-a[1]<37);
        const slots=side.filter(([a,b])=>sign*a[0]>47.9 && sign*a[0]<48 &&
            a[1]>6 && b[1]<16 && b[1]-a[1]<2.5);
        if(!wall || slots.length!==3)continue;
        const attic=layers.find(l=>l.y0===20 && l.height===23)?.polygons.flatMap(q=>
            q.ring.map((p,i)=>[p,q.ring[(i+1)%q.ring.length]].sort((a,b)=>a[1]-b[1])))
            .find(([[x,z],[X,Z]])=>x*sign>44 && X*sign>44 && z<-32 && Z>6 && Z<8);
        sides.push({sign,wall,slots,attic,matches:(a,b)=>wall.every(p=>
            [a,b].some(q=>p[0]===q[0] && p[1]===q[1]))});
    }
    return sides;
}

function surface(b,sign,[[x,z],[X,Z]]){
    const normal=[sign,0,0];
    const slope=(X-x)/(Z-z);
    const point=(u,y,d)=>[x+slope*u+sign*d,y,z+u];
    const rect=(u,y,d,w,h,c,mat='m')=>{
        const a=u-w/2,B=u+w/2;
        b.quad(point(a,y,d),point(B,y,d),point(B,y+h,d),point(a,y+h,d),c,mat,normal);
    };
    const ledge=(u,y,d,w,h,c)=>{
        const [a,,v]=point(u,y,d/2);
        b.box(a,y,v,d,h,w,c,{ry:Math.atan(slope)});
    };
    return {w:Z-z,point,normal,rect,ledge};
}

function stairs(f,sign){
    const north=sign<0;
    // The lower panes reflect the street, the higher ones reflect the sky.
    const palette=north?['#776f59','#7a888b','#7c9eb1','#8cb0bc']:['#554d43','#847e69','#b6b096','#bfbba9'];
    f.rect(f.w/2,1.035,.028,f.w-.043,17.913,bronze);
    const h=17.78/14;
    for(let j=0;j<14;j++){
        const i=j<3?0:j<6?1:j<11?2:3;
        f.rect(f.w/2,1.12+h*j,.056,f.w-.193,h-.105,palette[i],'g');
    }
}

// The photographed ground openings are round-headed windows with dark
// metalwork. The wall and collision behind each opening remain solid.
function arch(b,f,x){
    const p=f.point;
    const spring=4.71,r=1.18;
    f.rect(x,.95,.046,2*r,3.77,bronze);
    for(let i=0;i<8;i++){
        const crown=k=>p(x+r*Math.cos(Math.PI*k/8),spring+r*Math.sin(Math.PI*k/8),.046);
        b.tri(p(x,spring,.046),crown(i),crown(i+1),'#423d36','g',f.normal);
    }
    for(const d of [-.543,.543])f.rect(x+d,1.092,.067,.99,3.535,'#34383a','g');
}

export function victoriaSides(b,sides){
    for(const {sign,wall,slots,attic} of sides){
        for(const slot of slots)stairs(surface(b,sign,slot),sign);
        const f=surface(b,sign,wall);
        const high=attic && surface(b,sign,attic);
        const pitch=(f.w-1.82)/9;
        for(let i=0;i<9;i++){
            const x=.91+(i+.5)*pitch;
            arch(b,f,x);
            f.rect(x,7.55,.05,2.113,6.653,bronze);
            for(let j=0;j<5;j++){
                f.rect(x,7.676+j*1.278,.082,1.91,1.188,lights[(i+j)%4],'g');
            }
            f.rect(x,7.674,.113,.074,1.235,bronze);
            f.rect(x,15.77,.052,1.808,2.163,bronze);
            f.rect(x,15.898,.083,1.604,1.895,lights[(i+2)%4],'g');
            // Close-spaced vertical shadows behind the raised stone handrail.
            for(let j=0;j<5;j++)f.rect(x+(j-2)*pitch/5,6.482,.465,.322,.974,shadow);
            if(high){
                const X=(i+.5)*high.w/9;
                high.rect(X,20.48,.053,2.96,1.354,bronze);
                for(const s of [-1,1])high.rect(X+s*.714,20.565,.084,1.348,1.172,lights[(i+1)%4],'g');
                for(let j=0;j<5;j++)f.rect(x+(j-2)*pitch/5,19.912,.236,.256,.948,shadow);
            }
        }
        for(const [y,h,d,c] of [[6.168,.371,.58,post],[7.402,.195,.603,stone],[19.28,.306,.517,stone]]){
            f.ledge(f.w/2,y,d,f.w-.83,h,c);
        }
        f.ledge(f.w/2,6.534,.415,f.w-1.22,.871,post);
        if(high){
            f.ledge(f.w/2,19.902,.185,f.w-1.22,.949,post);
            f.ledge(f.w/2,20.822,.421,f.w-.66,.186,stone);
            high.ledge(high.w/2,22.643,.344,high.w,.267,post);
        }
    }
}

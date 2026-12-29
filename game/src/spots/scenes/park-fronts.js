// Street elevations fitted to the exposed OSM edges. References and
// modelling limits in research/cismigiu-streets.md. Use the same two
// material batches as the other central façades.
const frames = '#e2ded0', rail = '#394444';
const glass = ['#536366','#464e50','#465153','#60686d','#383f43'];

// A deep window reveal with independent jambs and a projecting sill.
function light(f,x,y,w,h,d,n,k,trim=frames) {
    f.panel(x,y,w,h,d,'#433f39');
    const pitch = (w-.08)/n;
    for (let j=0;j<n;j++) {
        const cx = x+(j-(n-1)/2)*pitch;
        f.panel(cx,y+.055,pitch-.042,h-.11,d+.012,glass[(k+j)%glass.length],'glass');
        if (j) f.panel(cx-pitch/2,y+.035,.046,h-.07,d+.035,trim);
    }
    for (const side of [-1,1]) f.panel(x+side*(w-.058)/2,y,.059,h,d+.042,trim);
    f.panel(x,y+h-.048,w,.05,d+.044,trim);
    f.box(x,y-.059,w+.12,.07,d+.128,.162,'#aaa89d');
}

// Ion Brezoianu 51B, ARCEN 8484. A pierced spine divides the two
// stacks of balconies. The green glazing sits inside a dark metal rail.
function brezoianu(f,top,wall) {
    const c=f.span/2, w=c-.98, rise=(top-.25)/9;
    f.box(c,0,f.span-.014,top,.07,.092,wall);
    f.box(c,0,f.span,.63,.125,.142,'#676760');
    f.box(c,rise,1.56,top-rise+.16,1.18,1.15,wall);
    for (let i=0;i<9;i++) {
        const y=i*rise;
        if (i) {
            for (let j=0;j<5;j++) {
                const z=y+.2+j*rise/5;
                for (const s of [-1,1]) f.panel(c+s*.56,z,.17,.21,1.205,'#b7b6af');
                f.panel(c,z+.24,.18,.19,1.205,'#cfcec7');
            }
            for (const s of [-1,1]) {
                // Glass block screens on the inward returns, between adjacent decks.
                const x = c+s*.79;
                f.box(x,y+.09,.048,rise-.17,1.097,1.02,'#5a7471');
                for (let j=1;j<10;j++) f.box(x,y+rise*j/10,.068,.023,1.11,1.03,rail);
            }
        }
        for (const s of [-1,1]) {
            const x=c+s*(w/2+.82);
            if (!i) {
                light(f,x-.92,.87,2.22,1.41,.095,3,0);
                light(f,x+1.57,.87,1.49,1.41,.095,2,2);
                continue;
            }
            f.panel(x,y+.08,w,rise-.16,.088,'#adafa6');
            light(f,x+s*.65,y+.19,1.94,rise-.43,.11,2,i);
            light(f,x-s*1.55,y+.89,2.05,rise-1.13,.11,3,i+1);
            f.box(x,y-.075,w+.045,.18,1.27,1.24,wall);
            const low=y+.115;
            f.box(x,low,w,.235,1.235,.15,'#eeeae1');
            f.box(x,low+.76,w,.045,1.213,.078,rail);
            f.box(x,low+.94,w,.035,1.217,.053,rail);
            const pane=w/4;
            for (let j=0;j<4;j++) {
                const dx=x+pane*(j-1.5);
                const tint=['#83a68c','#afc3ba','#789c87','#b8c5bd','#bcc7bf'][(j+i+2*s+2)%5];
                f.panel(dx,low+.23,pane-.034,.54,1.18,tint,'glass');
                // The rail hides the edges. Only the inward face is visible from above.
                const [a,b]=f.point(dx-pane/2+.017,1.165), [u,v]=f.point(dx+pane/2-.017,1.165);
                const y0=f.base+low+.23, y1=y0+.54;
                f.quad([u,y0,v],[a,y0,b],[a,y1,b],[u,y1,v],tint);
            }
            for (let j=0;j<=4;j++) f.box(x+(w-.05)*(j/4-.5),low+.225,.04,.733,1.219,.078,rail);
            f.box(x+s*(w-.07)/2,low,.082,.947,1.2,1.13,wall);
        }
    }
    f.box(c,top-.18,f.span,.173,1.28,1.26,wall);
}

// Șipotul Fântânelor 5, ARCEN 8510. Recessed left loggias and long
// right hand strip windows. Some occupants have closed the open railing.
function sipotulFive(f,top,wall) {
    const mid=f.span/2, pitch=(top-.36)/8, left=mid*.54, right=mid*1.54;
    f.box(mid,0,f.span-.01,top,.075,.102,wall);
    f.box(mid,0,f.span,.39,.13,.138,'#675e52');
    light(f,left,.44,3.4,1.97,.104,3,2);
    light(f,right,.48,2.88,1.93,.104,3,1);
    f.box(mid,pitch-.19,f.span,.196,.67,.62,'#83796b');
    f.box(mid+.255,pitch,.32,top-pitch,.57,.52,wall);
    f.box(.108,pitch,.195,top-pitch,.61,.57,wall);
    for (let i=1;i<8;i++) {
        const y=pitch*i;
        f.panel(left,y+.015,mid-.08,pitch-.025,.091,'#70665a');
        light(f,left,y+.16,3.19,pitch-.49,.12,3,i,'#bcb9ac');
        const w=mid-.06;
        f.box(left,y-.08,w,.16,.84,.79,'#83786b');
        f.box(left,y+.07,w,.13,.83,.18,'#b6afa0');
        f.box(left,y+.991,w,.045,.81,.05,rail);
        f.box(left,y+.707,w,.036,.81,.047,'#ada9a1');
        for (let j=0;j<4;j++) f.box(left+(j/3-.5)*(w-.09),y+.215,.035,.79,.813,.045,'#a9a59e');
        if (i===2 || i===5) f.box(left,y+.2,w-.044,.716,.775,.048,'#dfdcd1');
        f.box(right,y,mid-.41,pitch-.017,.559,.533,wall);
        light(f,right,y+.9,mid-.657,i===3 ? .91 : 1.39,.587,4,3*i);
        f.box(right,y+.788,mid-.225,.098,.837,.294,'#908779');
        f.panel(right,y+pitch-.21,mid-.41,.189,.58,'#8b8174');
    }
    f.box(mid,top-.325,f.span,.268,.856,.823,'#888073');
}

// Șipotul Fântânelor 10, ARCEN 8878. Two timber garage openings
// directly under two pale stone-framed upper windows.
function sipotulTen(f,top,wall) {
    const c=f.span/2;
    f.box(c,0,f.span-.01,top,.064,.087,wall);
    f.box(c,0,f.span,.27,.125,.141,'#978770');
    f.box(c,2.19,f.span,.135,.153,.18,'#c09460');
    f.box(c,top-.137,f.span+.08,.141,.264,.304,'#675342');
    for (const s of [-1,1]) {
        const x=c+s*2.17;
        f.box(x,0,3.49,2.127,.182,.17,'#534136');
        const wood=s<0 ? '#715043' : '#8c4839';
        for (let j=0;j<4;j++) {
            const dx=x+(j-1.5)*.816;
            f.panel(dx,.052,.796,1.992,.21,wood);
            for (const y of [.228,1.453]) f.panel(dx,y,.789,.043,.241,'#48392f');
        }
        for(const side of [-1,1]) f.box(x+side*.092,.98,.057,.14,.28,.095,'#bca484');
        light(f,x,2.728,1.575,1.582,.118,2,1);
        f.panel(x,3.918,1.5,.052,.18,frames);
        f.box(x,4.306,1.88,.169,.209,.158,frames);
        for (const side of [-1,1]) f.box(x+side*.836,2.689,.138,1.622,.196,.139,frames);
        for (let i=0;i<7;i++) f.box(c+s*(c-.231),2.36+i*.335,i%2 ? .427 : .32,.304,.158,.112,frames);
    }
}

export const parkFronts = {
    w236194064: [28,1,0,15.48,-.997,brezoianu],
    w232501970: [25,4,3,8.42,-2.314,sipotulFive],
    w753761836: [6,3,2,9.71,-.482,sipotulTen],
};

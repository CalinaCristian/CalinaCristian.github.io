// Ground-level cover at the Hilton garage. OSM currently calls this a level 2
// indoor corridor. Keep those source attributes intact. Only replace the
// section for the audited way and anchors. See research/seatac-cascade.md.
const observed={ bridge:'yes', highway:'corridor', indoor:'yes', layer:'1', level:'2' };
const alignment=[[47.444342,-122.293417],[47.444340,-122.293077]];

export function cascadeCover(env,b,pts,ground) {
    if (env.dataset!=='seattle-seatac' || b.id!=='w1035290131' || b.outline!=='w1035290130' ||
        b.cls!=='enclosed' || b.widthM!==4.6 || b.soffitM!==4.4 || Math.abs(ground)>.6 ||
        !Array.isArray(env.propColl) || !env.onRibbon || !env.inBuilding ||
        Object.keys(b.tags || {}).length!==5 || Object.keys(observed).some(k=>b.tags[k]!==observed[k]) ||
        b.nodes.length!==2 || b.nodes.some(([lat,lon],i)=>lat!==alignment[i][0] || lon!==alignment[i][1])) return;
    const [[x,z],[x1,z1]]=pts;
    // Both original nodes end short of the adjoining walls. Match only
    // the standard 1.3 m extensions into the surveyed link and garage.
    if (pts.length!==2 || Math.abs(x+634.917)>.03 || Math.abs(z-628.774)>.03 ||
        Math.abs(x1+606.723)>.03 || Math.abs(z1-629.018)>.03 ||
        !env.inBuilding(x,z) || !env.inBuilding(x1,z1)) return;
    const len=Math.hypot(x1-x,z1-z), ux=(x1-x)/len, uz=(z1-z)/len;
    const P=(s,u,y)=>[x+s*ux-u*uz,y,z+s*uz+u*ux], angle=Math.atan2(ux,uz);
    const [cx,,cz]=P(len/2,0,0);
    const m=env.cellOf(cx,cz).solid;
    const white=env.rgb('#e6e4de'), trim=env.rgb('#c9c3b6'), underside=env.rgb('#938d82');
    const half=b.widthM/2, lip=4.29, rise=.59, thickness=.185;
    const top=u=>ground+lip+rise*(1-(u/half)**2);
    const N=10;
    for(let j=0;j<N;j++) {
        const l=(2*j/N-1)*half, r=(2*(j+1)/N-1)*half;
        for(const s of [-1,1]) {
            const offset=s>0 ? 0 : thickness;
            m.face4(P(0,l,top(l)-offset),P(len,l,top(l)-offset),
                P(len,r,top(r)-offset),P(0,r,top(r)-offset),s>0 ? white : underside,[0,s,0]);
        }
    }
    let posts=0;
    for(const side of [-1,1]) {
        const off=side*(half-.21);
        const [a,,c]=P(len/2,side*half,0);
        m.box(a,ground+lip-.27,c,.11,.28,len,angle,white);
        const [rx,,rz]=P(len/2,off,0);
        m.box(rx,ground+lip-.34,rz,.16,.24,len,angle,trim);
        // Leave the central drive span free and skip any support which
        // the current road or enclosing building already occupies.
        for (const s of [2.32,6.4,len-7.16,len-3.13]) {
            const [px,,pz]=P(s,off,0), r=.072;
            if (env.onRibbon(px,pz,.2) || env.inBuilding(px,pz)) continue;
            m.box(px,ground-.21,pz,2*r,lip-.13,2*r,angle,trim);
            env.propColl.push({x:px,z:pz,hw:r,hd:r,r:Math.SQRT2*r,angle,poly:null,
                minH:ground-.21,h:ground+lip-.34,y0:ground-.21,y1:ground+lip-.34,
                kind:'canopy-support',sourceId:b.id,estimated:true,prop:true});
            posts++;
        }
    }
    // Match the ten roof strips. A broad vehicle under the middle of the
    // arch meets its lower edges before it touches the centre line.
    const across=(px,pz)=>Math.abs((pz-z)*ux-(px-x)*uz);
    const section=u=>{
        const step=2*half/N, a=Math.floor(u/step)*step;
        return top(a)+(top(a+step)-top(a))*(u-a)/step;
    };
    env.propColl.push({x:cx,z:cz,r:Math.hypot(half,len/2),hw:half,hd:len/2,angle,
        poly:[P(0,-half,0),P(len,-half,0),P(len,half,0),P(0,half,0)].map(([x,,z])=>[x,z]),
        y0:ground+lip-.34,minH:ground+lip-.34,y1:ground+lip+rise,h:ground+lip+rise,
        roofHeightAt:(x,z,r=0)=>section(Math.min(half,Math.max(0,across(x,z)-r))),
        minHeightAt(x,z,r=0) {
            const u=across(x,z)+r;
            return u>=half-.29 ? ground+lip-.34 : section(u)-thickness;
        },
        kind:'pedestrian-cover',sourceId:b.id,canopy:true,estimated:true,prop:true});
    return {cls:'covered-walk',sourceClass:b.cls,sourceTags:{...b.tags},outline:b.outline,posts,
        soffitM:lip-.34,riseM:rise,topM:lip+rise,observed:'King County Assessor 3144287, 2021 LiDAR'};
}

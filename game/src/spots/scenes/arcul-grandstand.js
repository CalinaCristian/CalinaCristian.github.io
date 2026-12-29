// Iolanda Balaș-Söter. The street and track see opposite elevations.
// See research/bucharest-spots.md for the photographs and estimated section.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

export function prepareAthleticsStand(ctx) {
    const b = ctx.data.buildings.find(r=>r.id==='w860317045');
    if (!b || b.k!=='grandstand' || b.h!==15 || b.poly.length!==4 || b.part ||
        b.hasParts || b.holes?.length || b.minH!=null || b.minLv!=null || b.roofTags || b.roof) return;
    // Local s goes along the building to the south. d goes east to the track.
    const [B,A,D,C] = [...b.poly].sort((a,b)=>a[1]-b[1]);
    const length = (p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
    const L=length(A,C), W=length(A,B);
    if (L<95 || L>97 || W<27 || W>29 || Math.abs(length(B,D)-L)>.25 ||
        Math.abs(length(C,D)-W)>.25 || A[0]>=B[0] || C[0]>=D[0] ||
        Math.abs(length(A,D)-length(B,C))>.5) return;
    ctx.skipBuildings.add(b.id);
    ctx.exclude.push(b.poly);
    return () => {
        const { datum, bottom } = sourceRecord(b, 0, ctx.ground);
        const batch=new GeoBatch(), metal='#424a50', reveal='#303939', silver=spotWallColour(b);
        const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
        const at=(s,d)=>mix(mix(A,C,s/L),mix(B,D,s/L),d/W);
        const yaw=Math.atan2(C[0]-A[0],C[1]-A[1]);
        function box(s,d,y,l,w,h,c,key='concrete') {
            const [x,z]=at(s,d);
            batch.box(x,datum+y,z,w,h,l,c,key,yaw);
        }
        function slab(a,c,y,top,colour) {
            batch.prism([at(0,a),at(0,c),at(L,c),at(L,a)],datum+y,datum+top,colour);
        }
        function point(s,d,y) {
            const [x,z]=at(s,d);
            return [x,datum+y,z];
        }
        function brace(s,d1,y1,d2,y2,r) {
            batch.rod(point(s,d1,y1),point(s,d2,y2),r,metal,'concrete',4);
        }

        // Continuous base. The steps sit on full-depth risers so that the
        // short ends are closed even at oblique angles and from above.
        slab(0,W,bottom-datum,.67,'#888680');
        const back=8.3, aisle=1.74, tread=(W-back-aisle)/20, rise=.371;
        let edge=W, level=.67;
        for (let i=0;i<20;i++) {
            const depth=tread+(i===10?aisle:0);
            const next=edge-depth;
            slab(next,edge,.67,level+rise,i%2?'#b7b3ac':'#bcbab3');
            box(L/2,edge-.035,level+rise-.061,L-.03,.099,.055,'#cfccc3');
            level+=rise;
            edge=next;
        }
        for (const d of [W-10*tread-.09,back+.12]) {
            const y=d>back+1?.67+10*rise:level;
            for (let i=0;i<=32;i++) box(.15+(L-.3)*i/32,d,y,.052,.052,.99,metal);
            box(L/2,d,y+.96,L,.058,.061,metal);
            box(L/2,d,y+.49,L,.041,.045,metal);
        }

        // The street has a recessed ribbon below projecting window frames.
        slab(.62,back,.67,3.31,'#76786f');
        slab(.44,back,3.31,11.61,silver);
        slab(.77,back-.23,11.61,12.39,reveal);
        box(L/2,.595,1.35,L-.4,.085,1.26,'#354849','glass');
        const pitch=L/20;
        for (let i=0;i<20;i++) {
            const s=pitch*(i+.5);
            box(s,.39,.67,.52,.68,2.64,'#9c998f');
            box(s,.25,4.07,1.59,.46,6.97,metal);
            for (let j=0;j<2;j++) box(s,.02,4.22+3.42*j,1.29,.04,3.23,'#3e5058','glass');
            box(s-pitch/2+.025,.428,3.32,.037,.05,8.28,'#8d8c89');
        }
        for (let i=1;i<=5;i++) box(L/2,.427,3.31+i*1.35,L,.04,.035,'#91918e');
        box(L/2,.39,3.24,L,.69,.23,'#aaa8a2');

        // Long glazed gallery above the bare concrete terraces.
        box(L/2,back+.04,8.42,L-.52,.12,2.95,'#6d888d','glass');
        for (let i=0;i<=52;i++) box(.28+(L-.56)*i/52,back+.12,8.36,.105,.13,3.06,'#d3d3cd');
        box(L/2,back+.17,9.36,L,.08,.068,'#c5c9c9');
        box(L/2,back+.16,11.39,L,.41,.24,metal);

        // One sloping roof with exposed lattice girders. Its high lip is
        // exactly the OSM top, not an extra storey above that height.
        const roof=d=>12.97+1.77*d/W;
        const [x,z]=at(L/2,W/2);
        batch.boxC(x,datum+roof(W/2),z,Math.hypot(W,1.77)-.04,.36,L,'#4a5256','concrete',yaw,0,Math.atan2(1.77,W));
        box(L/2,W-.12,b.h-.59,L,.24,.59,'#61696d');
        for (let i=0;i<=12;i++) {
            const s=.24+(L-.48)*i/12;
            box(s,back-.06,11.61,.27,.46,1.79,metal);
            brace(s,.62,11.6,4,roof(4)-.2,.126);
            brace(s,back,11.91,W-.21,14.38,.13);
            for (let j=0;j<10;j++) {
                const t=j/10, u=(j+1)/10, a=back+(W-.21-back)*t, c=back+(W-.21-back)*u;
                brace(s,a,j%2?roof(a)-.12:11.91+2.47*t,c,j%2?11.91+2.47*u:roof(c)-.12,.082);
            }
        }
        const group=batch.build('iolanda-stand');
        group.userData.sourceId=b.id;
        ctx.add(group);
        ctx.poly(b.poly,{ y0:bottom, y1:datum+b.h, source:b.id });
    };
}

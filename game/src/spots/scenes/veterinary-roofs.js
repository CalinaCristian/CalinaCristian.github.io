// The pale institute roof and the smaller red roof immediately north of it.
// See research/veterinary-campus.md. Preserve both mapped storey counts.
import { sourceRecord } from '../source-buildings.js';

const institute = 'w170810039';
const verified = {
    [institute]: { lv:2, rc:'#bababa', poly:[[-826.1,-343.3],[-828.5,-349.8],[-827.3,-350.2],[-829,-355],
        [-842.5,-350.1],[-836.6,-334],[-841.8,-332.1],[-841.7,-326.9],[-838.1,-327.2],[-838.5,-329.5],
        [-835.7,-329.9],[-831.6,-318.7],[-786.1,-335.3],[-793.4,-355.2]] },
    w915944640: { lv:3, rc:'#b26a57', poly:[[-794,-358.6],[-799.9,-374.1],[-824.2,-364.9],[-818.3,-349.4]] }
};

// Only change the temporary records passed to the regular source plan. This
// keeps the clipped wall, roof and collision envelope on the same profile.
export function veterinaryRoofData(data,skip) {
    if (data.id!=='buc-parliament') return data;
    const buildings=data.buildings.map(b=>{
        const p=verified[b.id];
        if (!p || skip.has(b.id) || b.k!=='university' || b.lv!==p.lv ||
            b.roof || b.roofH!=null || b.roofTags || b.rc || b.h!=null || b.minH!=null ||
            b.minLv!=null || b.estimatedHeight || b.estimatedRoof || b.layer || b.part ||
            b.hasParts || b.holes?.length || b.poly?.length!==p.poly.length ||
            !b.poly.every(([x,z],i)=>x===p.poly[i][0] && z===p.poly[i][1])) return b;
        return {...b,estimatedRoof:'hipped',rc:p.rc};
    });
    return {...data,buildings};
}

// Raised, clipped-corner caps visible in the winter aerial. Each side sits
// on the eave plane inside the hipped slope. Keep the tops below the ridge.
export function instituteDormers(batch,ground,original,reviewed) {
    const i=reviewed.buildings.findIndex(b=>b.id===institute);
    if (i<0 || reviewed.buildings[i]===original.buildings[i]) return;
    const r=sourceRecord(reviewed.buildings[i],i,ground);
    const base=r.datum+r.profile.eavesM, top=base+r.profile.riseM*.64;
    for (const [edge,centres] of [[11,[8.9,17.9,26.9,35.9]],[13,[8,17,26]]]) {
        const a=r.ring[edge], b=r.ring[(edge+1)%r.ring.length];
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const dx=(b[0]-a[0])/length, dz=(b[1]-a[1])/length;
        for (const u of centres) {
            const at=(du,v,y)=>[a[0]+dx*(u+du)+dz*v,y,a[1]+dz*(u+du)-dx*v];
            // Fold the sheet over the front and turn the cheeks back toward
            // the clipped rear corners. A narrow return shades the inset.
            const cap=(x,v)=>at(x,v,top+.08+(v-.56)*.093);
            const rim=[[-1.85,.56],[1.85,.56],[1.85,3.05],[.8,4.2],[-.8,4.2],[-1.85,3.05]];
            batch.quad(cap(-1.85,.56),cap(1.85,.56),cap(1.85,3.05),cap(-1.85,3.05),'#d4d3ce');
            batch.quad(cap(-1.85,3.05),cap(1.85,3.05),cap(.8,4.2),cap(-.8,4.2),'#d4d3ce');
            for (let j=1;j<rim.length;j++) {
                const a=rim[j], b=rim[(j+1)%rim.length];
                batch.quad(at(...a,base),at(...b,base),cap(...b),cap(...a),'#919598');
            }
            const panel=(x1,x2,z,y1,y2,tone)=>batch.quad(at(x1,z,y1),at(x2,z,y1),at(x2,z,y2),at(x1,z,y2),tone);
            panel(-1.85,1.85,.56,top,top+.08,'#e4e3dd');
            panel(-1.85,1.85,.72,base,top+.08,'#414e57');
            for (const x of [-1.79,-.6,.6,1.79]) panel(x-.06,x+.06,.65,base+.27,top,'#d0d0cc');
            panel(-1.85,1.85,.65,base,base+.27,'#b1b3b0');
        }
    }
}

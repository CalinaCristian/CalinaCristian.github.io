// © OpenStreetMap contributors (ODbL). Projected to the same decimetre
// grid as the November visit. Source versions in research/sabinelor-eight.md.
// These connections and the footways in the triangle are beyond the walk
// boundary. Render ground only, without inventing navigation edges.
const ways={
    w23490748:[[-579.4,643.8],[-567,645],[-554.4,647],[-541.8,649.6],[-449.7,671.2],[-443.8,672.5]],
    w23490756:[[-375.9,682.6],[-384.3,683.7],[-392.4,683.4],[-443.8,672.5]],
    w208709524:[[-433.4,699.4],[-456.8,699.4],[-561.8,712.7]],
    w241833317:[[-375.9,682.6],[-402.2,717.1],[-418.3,737.3],[-421.6,741.5],[-466.4,798],[-489.4,827.2],[-492.5,830.5],[-503.4,845],[-534.3,883.7],[-541.1,892.2],[-547.1,900],[-553.4,908.2],[-579.4,940.9],[-600.1,968.1],[-643,1022.3]],
    w261070899:[[-443.8,672.5],[-433.4,699.4],[-426.7,715.9],[-418.3,737.3]],
    w1444658611:[[-412.6,685.4],[-414.3,693.8]],
    w1444658612:[[-426.1,701.7],[-418.4,698.7]],
    w1444658614:[[-415,701.3],[-414.2,701.3],[-413.4,701],[-412.6,700.6],[-412.2,700.2],[-411.9,699.9],[-411.4,699.1],[-411.1,698.2],[-411.1,697.1],[-411.3,696.2],[-411.7,695.3],[-412.4,694.6],[-413.2,694.1],[-413.7,694],[-414.3,693.8],[-415,693.8],[-416.1,694],[-417,694.4],[-417.8,695.1],[-418.2,695.9],[-418.5,696.8],[-418.6,697.6],[-418.4,698.7],[-418.2,699.3],[-417.6,700.1],[-416.8,700.8],[-415.9,701.2],[-415,701.3]],
    w1444658615:[[-431.5,682.8],[-432.1,683.9],[-432.3,685.3],[-432,686.4],[-426.1,701.7],[-420,717.8],[-419.1,718.7],[-417.9,719.4],[-416.4,719.1],[-415.4,718.4],[-405.6,705.7],[-395.9,693.1],[-395.3,691.9],[-395.2,690.5],[-396,689.3],[-397,688.7],[-412.6,685.4],[-428.9,681.9],[-430.3,682.1],[-431.5,682.8]],
    w1444658618:[[-412.2,700.2],[-405.6,705.7]],
};

export function prepareSabinelorStreet({data,painter,roadOpts}){
    if(data.id!=='buc-parliament'||data.built!=='2026-11-07T03:11:20.466Z'||
        data.origin?.lon!==26.0905 || data.origin?.lat!==44.42735 ||
        data.projection?.mLon!==79628.31 || data.projection?.mLat!==111120.59 ||
        data.ways.some(w=>Object.hasOwn(ways,w.id)))return;
    const touches=(id,[x,z])=>data.ways.some(w=>w.id===id&&w.pts.some(([a,b])=>a===x&&b===z));
    if(!touches('w23490850',ways.w23490748[0]) || !touches('w23490743',ways.w23490756[0]) ||
        !touches('w261070895',ways.w208709524.at(-1)))return;
    const widths={w23490748:6.2,w23490756:6.2,w261070899:6.2,w208709524:5.6,w241833317:7};
    const roads=Object.keys(widths).map(id=>({id,pts:ways[id],surface:'asphalt',
        ...id==='w241833317'?{k:'tertiary',lanes:2,name:'Calea Rahovei'}:
            {k:'residential',name:id==='w208709524'?'Strada Săpunari':'Strada Sabinelor'}}));
    // Reuse the street mesh and its junction clipping. The low-resolution
    // terrain paint alone would leave a soft band where the pavement ends.
    const {width,markings}=roadOpts;
    roadOpts.extraWays=[...roadOpts.extraWays??[],...roads];
    roadOpts.detailWays=new Set([...roadOpts.detailWays??[],...Object.keys(widths)]);
    roadOpts.width=w=>widths[w.id]??width?.(w);
    roadOpts.markings=w=>Object.hasOwn(widths,w.id)?w.k==='tertiary':markings?.(w);
    return ()=>{
        for(const {id,pts} of roads) painter.line(pts,widths[id],'#595856','asphalt');
        for(const [id,pts] of Object.entries(ways)){
            if(!Object.hasOwn(widths,id))painter.line(pts,1.85,'#a9a497','slab');
        }
    };
}

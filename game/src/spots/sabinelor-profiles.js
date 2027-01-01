// The 2016 and 2019 street views establish storeys, not heights in metres.
// Dimensions, roof pitches and tints are estimates. See research/sabinelor-corner.md.
// The two roof surfaces at number 8 follow the original footprint edges.
// The core stops at the eaves. See research/sabinelor-eight.md.
function court(poly,h,floors,roofColour) {
    const original=b=>b.backdrop && b.k==='yes' && !b.part && !b.hasParts && !b.holes?.length &&
        !b.c && !b.mat && !b.rc && !b.name && !b.shop && !b.amenity && !b.roof && !b.roofTags &&
        b.roofH==null && b.lv==null && b.h==null && b.minH==null && b.minLv==null && b.estimatedLevels==null &&
        b.poly?.length===poly.length && poly.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z);
    return {h,floors,roofShape:'flat',roofColour,office:true,original,matches:b=>!b.estimatedRoof&&original(b)};
}

export const SABINELOR_EIGHT = {
    w387423782:court([[-462.5,650.3],[-464.7,660.8],[-483.2,656.9],[-475.9,622.1],
        [-419,633.8],[-422.1,649.1],[-419,649.7],[-423.3,670.5],[-439.6,667.1],
        [-437.7,658],[-434.3,658.7],[-431.2,643.7],[-467,636.3],[-469.6,648.8]],13.2,3,'#82675b'),
    w1449982765:court([[-505.7,614.9],[-482.6,618.9],[-484.1,631],[-507.8,627]],5.1,1,'#818d8d')
};

function frontage(count, x, z, h, floors, roofColour) {
    const original=b=>
        b.backdrop && b.poly?.length===count && b.poly[0]?.[0]===x && b.poly[0][1]===z &&
        !b.hasParts && !b.roof && !b.roofTags && b.roofH==null &&
        b.estimatedLevels==null && !b.shop && !b.amenity && !b.name;
    return { h, floors, roofShape:'hipped', roofColour, home:true, original,
        matches:b=>!b.estimatedRoof && original(b) };
}
export const SABINELOR = {
    w396908807:  frontage(6,-806.8,558.7,  8.9,2,'#8d4737'),
    w563985803:  frontage(4,-817.2,560.7,  5.1,1),
    w563985789:  frontage(6,-850,  531.2,  6.1,1),
    w563985740:  frontage(6,-875.1,571.7,  5.4,1),
    w563985816:  frontage(6,-890.9,574.7,  9.5,2),
    w682940515:  frontage(12,-799.1,529.2, 9.2,2),
    w1485807910: frontage(4,-775.1,557.2,  5.3,1),
    w1485807912: frontage(4,-777,  564.5,  5.5,1),
    w579776507:  frontage(8,-765.7,576.3,  9.4,2,'#914a38'),
    w579776522:  frontage(7,-763.7,576.6,  5.7,1,'#934332'),
    w579776510:  frontage(6,-786.3,606.4,  6.4,1),
};

// The 2016 and 2019 street views establish storeys, not heights in metres.
// Dimensions, roof pitches and tints are estimates. See research/sabinelor-corner.md.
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

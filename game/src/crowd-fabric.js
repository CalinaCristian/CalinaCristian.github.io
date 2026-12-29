// Texture coordinates use the unposed model, so seams follow the animated
// joints. Each panel has its own neutral exposure. Clamp before mip filtering
// to keep neighbouring panels out of the sleeves and trouser legs.
export const CROWD_FABRIC = /* glsl */`
uniform sampler2D uClothes;
uniform sampler2D uHair;
uniform sampler2D uProfile;
uniform float uProfileLoaded;
uniform float uHairLoaded;
varying vec3 vHair;
varying vec3 vSkin;
uniform float uClothesLoaded;

float crPanel(vec2 panel, vec2 st, float lod) {
    vec2 uv = (panel + clamp(st, 0.018, 0.982)) * 0.5;
    return textureLod(uClothes, vec2(uv.x, 1.0 - uv.y), lod).g;
}
vec3 crFabric(vec3 colour, vec3 p, float part, float px) {
    float ax = abs(p.x);
    if (part > 5.5) {
        if (uClothesLoaded < .5) return colour;
        bool hem = part < 6.5;
        vec2 fold = hem ? vec2(.5 - p.x * 2.2, .08 + (.955 - p.y)*2.1)
                        : vec2(.5 + p.x*3.12 + abs(p.z), .26 + (1.75 - p.y)*1.51);
        float texel = crPanel(vec2(0.,0.),fold,clamp(log2(px * 1470.), 0., 4.));
        return colour * clamp(pow(texel / .69, 2.), .29, 1.8);
    }
    if (part > 4.5) {
        float x = ax - .09;
        float sole = 1.0 - smoothstep(.010, .015, p.y);
        float lace = smoothstep(.051,.061,p.y) * smoothstep(-.116,-.095,p.z) * (1.-smoothstep(-.026,-.018,p.z))
            * (1.0 - smoothstep(.019,.024,abs(x))) * smoothstep(.66,.91,cos(365.*p.z + 80.*abs(x)));
        return mix(colour, vec3(.27,.26,.24), .62 * sole + .76 * lace * (1.-smoothstep(.002,.005,px)));
    }
    if (uClothesLoaded < .5) return colour;
    float lod = clamp(log2(px * 1470.), 0., 4.);
    float value;
    if (part < 2.5) {
        bool coat = part > 1.5;
        float y = (1.491 - p.y) / (coat ? .622 : .49);
        vec2 st = vec2(.5 - p.x * 2.58, coat ? y : .046 + .954 * y);
        // Only the chest carries the zip and pocket welts.
        float front = 1.0 - smoothstep(-.084,0.,p.z);
        if (p.z > .0) st = vec2(.5 - p.x * 2.45, .13 + .85 * y);
        value = crPanel(vec2(coat && p.z <= .0 ? 1. : 0., 0.), st, lod)
            / (coat && p.z <= .0 ? .564 : .696);
        if (front < 1.) {
            float side = crPanel(vec2(0.,0.), vec2(.5 + p.z * 3.4,.14 + .84 * y),lod);
            value = mix(side/.696, value, front + .92 * smoothstep(.035,.096,p.z));
        }
        float neck = length(vec2(p.x, p.z - .009));
        value *= 1. - .26 * smoothstep(1.45,1.49,p.y) * (1.-smoothstep(.061,.078,neck));
    } else if (part < 3.5) {
        float v = .115 + .885 * (1.46 - p.y) / .595;
        float u = mix(.22,.66,v) + (ax - .185) * 2.58 + 2.15 * p.z;
        value = mix(1., crPanel(vec2(1.,1.),vec2(u,v),lod)/.61, .72);
        // Match the shoulder yoke across the rigged deltoid and chest.
        float shoulder = crPanel(vec2(0.,0.),vec2(.5 - p.x * 1.42 + p.z * 1.56,.14 + (1.46 - p.y) * 1.65),lod);
        value = mix(value, shoulder / .696, smoothstep(1.33,1.415,p.y));
    } else {
        // Align the waistband over the hips. Mirror the lower leg sample
        // at the knee, avoiding a second fly or a seam across the shin.
        float y = (1.0 - p.y) * 1.78;
        float v = y < .94 ? y : .94 - .72 * (y - .94);
        float u = .5 - p.x * 2.8;
        if (p.z > .015) { u = .24 + (ax - .09) * 2.48; v = .33 + .64 * v; }
        value = crPanel(vec2(0.,1.),vec2(u,v),lod)/.469;
        float cuff = smoothstep(.068,.079,p.y) * (1.-smoothstep(.081,.087,p.y));
        value *= 1.0 - .21 * cuff;
    }
    return (colour + vec3(.006)) * clamp(pow(value, 1.95), .055, 2.28);
}

// Blend the ear, sideburn and nape into the forehead portrait in head space.
// The side panel is a separate view. A frontal projection alone stretches
// over the temple. Align each ear canal and remap the source complexion.
vec3 crProfile(vec3 base, vec3 p, float px, bool hair) {
    if (uProfileLoaded < .5) return base;
    vec3 h = (p - vec3(0., 1.643, 0.)) * 1000.;
    bool right = vCrId < 0.;
    bool lower = fract(fract(abs(vCrId)) * 4.69) > .55;
    vec2 tile = vec2(right ? 627. : 0., lower ? 627. : 0.);
    float cx = right ? (lower ? 285. : 304.) : (lower ? 277. : 295.);
    float u = cx - h.z * (h.z < 0. ? 2.47 : right ? 1.65 : lower ? 1.99 : 2.07);
    float v = 291. - h.y * 2.14;
    float lod = clamp(log2(px * 2.28),0.,4.);
    vec2 uv = tile + clamp(vec2(u,v),vec2(75.,73.),vec2(484.,596.));
    vec3 texel = textureLod(uProfile, uv*vec2(1.,-1.)/1254.+vec2(0.,1.),lod).rgb;
    float ear = 1.-smoothstep(.88,1.17,length((vec2(u,v)-vec2(cx-19.,345.))/vec2(54.,75.)));
    float edge = smoothstep(.36,.73,texel.r) * (1.-smoothstep(.04,.23,texel.r-texel.g));
    float root = (1.-smoothstep(.29,.66,texel.r)) * (1.-ear);
    // Guard the white background near the rear silhouette. Fall back to
    // a small in-hair patch instead of stretching its outermost texel.
    float outer = max(edge,smoothstep(92.,112.,h.z));
    vec2 backUV = tile + vec2(156.+h.x*.56,clamp(v*.72+20.,125.,311.));
    float back = textureLod(uProfile,backUV*vec2(1.,-1.)/1254.+vec2(0.,1.),lod).g;
    float value = mix(texel.g, back, outer);
    float grey = lower && !right ? .27 : .18;
    vec3 lock = (vHair * .80 + vec3(.017,.012,.01)) * clamp(pow(value/grey,1.74),.21,3.8);
    // Per-panel cheek reference in the profile atlas's unconverted colour space.
    // Apply detail as luminance, with limited chroma around the ear. The front,
    // neck and ear keep the same undertone for every outfit.
    vec3 neutral = lower ? (right ? vec3(.75,.55,.43) : vec3(.74,.56,.46))
                         : (right ? vec3(.72,.53,.43) : vec3(.80,.62,.515));
    vec3 relief = clamp(pow(texel/neutral,vec3(1.8)),vec3(.22),vec3(1.32));
    float lum = dot(relief,vec3(.213,.715,.072));
    vec3 skin = vSkin * mix(vec3(lum), relief, .18 + .45 * ear);
    if (abs(vCrId) > 1.5) skin = mix(vSkin, skin, max(ear, .25));
    float cover = max(root * smoothstep(1.575,1.623,p.y),outer * smoothstep(1.553,1.608,p.y));
    cover = max(cover, smoothstep(1.663,1.694,p.y) * smoothstep(-.069,-.031,p.z));
    if (h.y > 41.) cover = max(cover,smoothstep(41.,72.,h.y));
    float blend = smoothstep(-76.,-43.,h.z) * smoothstep(1.502,1.568,p.y)
                * (1.-smoothstep(6.,12.,px));
    if (p.y < 1.56) blend *= 1.-edge;
    if (hair && p.y < 1.59) blend *= smoothstep(1.52,1.59,p.y);
    return mix(base,mix(skin,lock,cover),blend);
}

// Continue the same strand mask from the scalp onto the forehead. A thin
// fringe is painted on the actual head, so it cannot float during a head turn.
vec3 crHairline(vec3 base, vec3 p, float pixel, bool scalp, bool lengthwise) {
    if (uHairLoaded < .5) return base;
    vec3 h = (p - vec3(0.,1.76,0.)) * 1000.;
    bool right = vCrId < 0.;
    bool lower = fract(abs(vCrId) * 7.71) > .49;
    vec2 panel = vec2(right ? 627. : 0., lower ? 627. : 0.);
    float lod = clamp(log2(pixel * 3.2), 0., 4.);
    float x = 315. - h.x * (right ? 3.22 : 3.13);
    float y = 107. - h.y * (right ? 3.3 : lower ? 3.98 : 3.96);
    float face = smoothstep(7.,42.,-h.z) * smoothstep(-112.,-94.,h.y);
    vec2 st = clamp(vec2(x,y),vec2(20.,147.),vec2(605.,594.));
    float sampleY = textureLod(uHair,(panel+st)*vec2(1.,-1.)/1254.+vec2(0.,1.),lod).g;
    float ink = 1. - smoothstep(.29,.86,sampleY);
    float focus = 1. - smoothstep(2.5,5.8,pixel);
    float coverage = face * ink;
    // Project the long strands around the back of the head. A planar
    // projection turns sideways at the ear and stretches one texel across
    // the whole side. Keep the sample inside the fourth portrait's hair.
    float turn = atan(abs(h.x) + .01, h.z - 19.);
    float fall = smoothstep(78.,300.,-h.y);
    vec2 drape = vec2(733. + turn * 49. + 3. * sin(h.y*.052) - fall * 15.,
                      clamp(801. - h.y * 1.15, 806.,1212.));
    float strands = textureLod(uProfile,vec2(drape.x,1254.-drape.y)/1254.,lod * .78).g;
    float luma = mix(strands,min(sampleY,.40), face * ink);
    vec3 lock = (vHair * .76 + vec3(.016,.013,.011)) * clamp(pow(luma * 6.0,1.76),.18,4.);
    if (lengthwise) {
        // Continue the shape and shading of the roots until the hair
        // separates from the scalp. The lower drape never samples an ear.
        float join = smoothstep(1.599,1.683,p.y) * smoothstep(.032,.059,p.z);
        if (join > 0.) lock = mix(lock,crProfile(lock,p,pixel,true),join);
        return mix(base,lock,focus);
    }
    if (!scalp) {
        float sideburn = smoothstep(60.,74.,abs(h.x)) * smoothstep(-41.,-15.,h.z)
                        * (1.-smoothstep(-12.,5.,h.z)) * smoothstep(-134.,-91.,h.y);
        return mix(base, lock, max(coverage,sideburn) * focus);
    }
    float forehead = face * (1. - ink) * smoothstep(40.,69.,-h.y) * (1.-smoothstep(56.,72.,abs(h.x)));
    return mix(base, mix(lock,vSkin * .85,forehead),focus);
}
`;

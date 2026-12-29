// Millimetres in the unposed head, measured from the eye line. The caller
// limits this to nearby skin pixels. Keep broad forms as small details fade.
export const CROWD_FACE = /* glsl */`
uniform sampler2D uPortrait;
uniform float uPortraitLoaded;
uniform sampler2D uYouth;
uniform float uYouthLoaded;
uniform float uSeattle;

// Coordinates are the eye midpoint, horizontal pixel density (px/mm)
// and the mouth offset on four original fictional cast portraits per city.
// Project in local head space. The mesh supplies the nose, jaw and cheek
// relief, so head turns and direct lighting still use the animated normals.
vec3 crPortrait(vec3 base, vec3 p, float pixel, float identity, out float blend) {
    bool right = identity < 0.0;
    bool young = abs(identity) > 1.5;
    float seed = fract(abs(identity));
    bool lower = fract(seed * 4.69) > 0.55;
    vec4 k = lower ? (right ? vec4(957., 900., 2.05, 140.) : vec4(335., 888., 2.07, 143.))
                   : (right ? vec4(959., 267., 2.06, 141.) : vec4(328., 256., 2.12, 143.));
    vec3 norm = vec3(0.69, 0.37, 0.28);
    if (uSeattle > 0.5) {
        k = lower ? (right ? vec4(955., 875., 2.32, 156.) : vec4(317., 864., 2.32, 155.))
                  : (right ? vec4(949., 260., 2.19, 151.) : vec4(320., 249., 2.23, 151.));
        norm = lower ? (right ? vec3(0.46,0.221,0.14) : vec3(0.52,0.25,0.17)) : vec3(0.65,0.35,0.27);
    }
    if (young) {
        // Fictional children's cast. Rows follow the two city casts.
        k = right ? vec4(943.,280.,2.13,135.) : vec4(319.,281.,2.14,131.);
        norm = right ? vec3(.73,.40,.31) : vec3(.77,.45,.33);
        if (uSeattle > .5) {
            k = right ? vec4(942.,897.,2.04,144.) : vec4(318.,894.,2.11,136.);
            norm = right ? vec3(.78,.44,.34) : vec3(.61,.30,.17);
        }
    }
    vec2 uv = k.xy + vec2(-p.x * k.z * (0.965 + 0.066 * fract(seed * 9.14)), -p.y * k.w / (young ? 60.0 : 66.0));
    uv = vec2(uv.x, 1254.0 - uv.y) / 1254.0;
    float lod = max(0.0, log2(pixel * k.z));
    vec3 texel = young ? textureLod(uYouth, uv, lod).rgb : textureLod(uPortrait, uv, lod).rgb;
    float rim = abs(p.x) + 0.32 * max(0.0, -p.y - 55.0);
    blend = (1.0 - smoothstep(49.0, 65.0, rim)) * smoothstep(40.0, 66.0, -p.z)
          * smoothstep(-110.0, -82.0, p.y) * (1.0 - smoothstep(42.0, 60.0, p.y))
          * (1.0 - smoothstep(6.0, 13.0, pixel));
    // Retain the outfit's complexion at the temples and match the neck.
    // Eye whites and iris highlights respond independently to complexion.
    // Match the lit cheeks and temples to the same linear complexion as the
    // profile. Retain local contrast without tinting the whole face twice.
    vec3 ratio = texel / norm;
    float luma = dot(ratio, vec3(.213,.715,.072));
    float features = max(1. - smoothstep(15.,28.,abs(p.y)), 1. - smoothstep(10.,24.,abs(p.y+64.)));
    vec3 corrected = base * mix(vec3(luma), ratio, .38 + .62 * features);
    if (young) corrected = mix(corrected, base, .55 * (1. - smoothstep(-97., -69., p.y)));
    float eye = (1.0 - smoothstep(3.0, 7.0, abs(p.y))) * (1.0 - smoothstep(8.0, 15.0, abs(abs(p.x) - 31.0)));
    return mix(corrected, texel, eye * .82);
}
float crSoft(float d, float radius, float aa) {
    return 1.0 - smoothstep(radius - aa, radius + aa, abs(d));
}
float crFalloff(vec2 p) {
    float f = max(0.0, 1.0 - dot(p, p));
    return f * f;
}
vec3 crFace(vec3 skin, vec3 p, float pixel, float identity) {
    float x = abs(p.x), y = p.y;
    float aa = max(0.40, pixel * 0.65);
    float fine = 1.0 - smoothstep(1.4, 5.5, pixel);
    float fade = 1.0 - smoothstep(10.0, 21.0, pixel);
    if (p.z > -40.0) {
        // The recessed concha sits inside a lighter curved outer rim.
        vec2 ear = vec2((p.z - 8.0 - y * 0.15) / 11.5, (y + 11.0) / 23.0);
        float bowl = crFalloff(ear) * smoothstep(76.0, 83.0, x);
        return skin * (1.0 - vec3(0.39, 0.54, 0.54) * bowl * fade);
    }
    float seed = abs(identity);
    float weight = 0.0;
    vec3 portrait = skin;
    if ((seed > 1.5 ? uYouthLoaded : uPortraitLoaded) > 0.5 && pixel < 13.0) {
        portrait = crPortrait(skin, p, max(pixel, 0.1), identity, weight);
        if (weight > 0.995) return portrait;
    }
    vec3 traits = fract(seed * vec3(7.71, 11.63, 3.83));
    vec3 c = skin;
    float face = smoothstep(40.0, 62.0, -p.z);
    float cheek = crFalloff(vec2((x - 42.0) / 30.0, (y + 26.0) / 23.0));
    c *= 1.0 + vec3(0.018, -0.024, -0.017) * cheek;
    if (y > -24.0) {
        // Tapered orbital hollow, lower lid and the lighter plane of the brow bone.
        vec2 q = vec2(x - 29.5 - 3.3 * traits.x, y - (traits.y - 0.5) * 3.0);
        c *= 1.0 - vec3(0.32, 0.39, 0.38) * crFalloff((q - vec2(0.0, 3.5)) / vec2(28.0, 20.0));
        c *= 1.0 + 0.12 * crFalloff((q - vec2(2.0, 13.0)) / vec2(23.0, 7.0));
        float u = q.x / (12.6 + 1.5 * traits.z);
        float opening = max(0.0, 1.0 - u * u);
        float tilt = q.y - u * (0.3 + 1.15 * traits.y);
        float upper = opening * (4.6 + traits.x - u * 0.95);
        float lower = opening * (3.4 + traits.y + u * 0.65);
        float span = crSoft(u, 1.0, aa / 13.0);
        float eye = span * (1.0 - smoothstep(-aa, aa, max(tilt - upper, -tilt - lower)));
        c *= 1.0 - 0.19 * crSoft(tilt - upper - 3.1, 0.65, aa) * opening * fine;
        c *= 1.0 + 0.14 * crSoft(tilt + lower + 1.2, 0.75, aa) * opening * fine;
        // Both corneas catch the same light. The lids clip the iris and sclera together.
        vec2 pupil = vec2(p.x - sign(p.x) * (29.0 + 3.3 * traits.x), q.y - 0.6);
        float r = length(pupil);
        vec3 iris = mix(vec3(0.108, 0.051, 0.024), vec3(0.069, 0.165, 0.184), smoothstep(0.52, 0.95, traits.z));
        iris *= 1.0 - 0.63 * smoothstep(4.3, 5.7, r);
        iris = mix(iris, vec3(0.008, 0.006, 0.007), crSoft(r, 2.55, aa));
        vec3 eyeball = mix(vec3(0.54, 0.495, 0.455) * (1.0 - 0.4 * abs(u)), iris, crSoft(r, 5.75, aa));
        eyeball *= 1.0 - 0.48 * smoothstep(-3.6, 0.5, tilt - upper);
        eyeball += vec3(0.9) * crSoft(length(pupil - vec2(-1.7, 1.6)), 0.85, aa) * fine;
        c = mix(c, eyeball, eye * (0.68 + 0.32 * fine));
        c *= 1.0 - span * (0.68 * crSoft(tilt - upper, 0.95, aa) + 0.22 * crSoft(tilt + lower, 0.52, aa) * fine);
        // Soft inner head and a thinner, lower tail, with a slight arch above the outer iris.
        float bx = (q.x - 2.0) / (18.2 + 1.8 * traits.x);
        float arc = q.y - (15.2 + 3.4 * traits.y + 3.0 * max(0.0, 1.0 - bx * bx) - 2.3 * bx * bx * bx);
        float taper = smoothstep(-1.12, -0.46, bx) * (1.0 - smoothstep(0.27, 1.1, bx));
        float brow = crSoft(bx, 0.98, (aa + 3.5) / 19.0) * crSoft(arc, (2.2 + traits.x - 0.96 * bx) * taper, aa + 1.0);
        brow *= 0.52 + 0.48 * taper;
        c = mix(c, skin * vec3(0.16, 0.125, 0.11), brow * (0.75 + 0.21 * traits.z));
    }
    if (y < -12.0) {
        // Alar shadow on the underside of the physical nose, then philtrum and cheek folds.
        c *= 1.0 - 0.45 * crFalloff(vec2((x - 7.1) / 5.1, (y + 40.1) / 2.65)) * smoothstep(95.0, 102.0, -p.z);
        c *= 1.0 - 0.16 * crFalloff(vec2(x / 17.0, (y + 42.0) / 6.8));
        c *= 1.0 - 0.15 * crFalloff(vec2(x / 5.0, (y + 51.0) / 8.0));
        c *= 1.0 - 0.10 * crFalloff(vec2((x - 18.0 + (y + 43.0) * 0.52) / 5.8, (y + 54.0) / 18.0));
        // The upper lip dips in the middle. Both lips taper into one curved seam.
        float u = x / (21.8 + 4.2 * traits.y);
        float fullness = max(0.0, 1.0 - u * u);
        float seam = y + 66.0 - (1.0 + 2.8 * traits.x) * u * u + 0.65 * crSoft(x, 4.0, 3.5);
        float bow = 1.65 * crSoft(x - 5.5, 3.3, 3.2);
        float lip = crSoft(u, 1.0, aa / 23.0);
        float upper = fullness * (3.8 + bow + 1.2 * traits.z), lower = fullness * (5.1 + 1.8 * traits.z);
        float contour = (1.0 - smoothstep(-aa - 0.9, aa + 0.9, max(seam - upper, -seam - lower))) * lip;
        vec3 rouge = mix(vec3(0.94, 0.54, 0.57), vec3(0.65, 0.31, 0.33), smoothstep(-1.8, 0.6, seam));
        c = mix(c, skin * rouge, contour);
        c *= 1.0 - 0.70 * crSoft(seam, 0.91, aa) * lip;
        c *= 1.0 + 0.19 * crFalloff(vec2(x / 15.0, (seam + 3.3) / 2.0)) * fine;
        c *= 1.0 - 0.22 * crFalloff(vec2(x / 17.0, (y + 77.0) / 5.5));
        // A soft beard shadow follows the jaw, with a clear margin around the lips.
        if (identity > 0.74 && identity <= 1.0) {
            float edge = -y - 82.0 + 0.017 * x * x;
            float stubble = smoothstep(-8.0, 12.0, edge) * smoothstep(12.0, 30.0, -y);
            stubble *= smoothstep(0.85, 1.4, length(vec2(x / 24.0, (y + 66.0) / 9.0)));
            c *= 1.0 - vec3(0.44, 0.35, 0.30) * stubble;
        }
    }
    return mix(mix(skin, c, fade * face), portrait, weight);
}
`;

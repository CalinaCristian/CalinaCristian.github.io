import { SURVEY_FINISHES } from './building-wall-tones.js';

// Finishes 1–5 belong to bucharest-facades.js. The scalar travels in the
// high bits of the existing tile attribute. Surface dimensions and gloss are
// illustrative, never new measurements or changes to an OSM building colour.
const materials = {
    plaster:6, stucco:6, concrete:7, brick:8, masonry:9, wood:10, metal:11,
    granite:12, glass:13, mirror:14,
};

// The Bellevue photographs in research/wall-survey-seattle.json distinguish
// solid podiums, floor bands and a continuous grid. These are estimates of
// the proportions. Upper volumes and street walls have separate OSM IDs.
const bellevue = {
    w100354134: 9, w100354135: 9, w604031696: 9, // Washington Square, Hyatt
    w99949890: 6, w102915077: 7, w104581576: 7,
    w604031695: 17, w604031694: 17, // Avalon
    w604031697: 17, w366831926: 17, w366831918: 17, // Bellevue Place
    w1215907937: 17, w1215907936: 17, w1223378663: 17, // Avenue
    w99451060: 17, w604028611: 17, w604028603: 18,
    w604028622: 18, w604028614: 18, // Washington Square towers
    w99253497: 18, w99043577: 18, // Elements
    w1474780191: 18, w38224225: 18, w38224226: 18, // Bravern
    w33725918: 18, w604028597: 18, w243990028: 18,
};

export function materialFinish(b, sourceId, city) {
    const material = b.material || SURVEY_FINISHES[sourceId];
    if (b.spec?.flags & 4 || b.reviewedFrame || b.type === 'roof' || b.style === 'shop') return 0;
    if (!material && !b.sourceColour && city === 'seattle' && b.style === 'glass' && Object.hasOwn(bellevue, sourceId))
        return bellevue[sourceId];
    if (!material) return 0;
    // The inn's white rendered exterior covers its structural brick. Match
    // spots/scenes/old-town-landmarks.js and https://www.hanulluimanuc.ro/
    if (sourceId === 'r19803024' && b.material === 'brick') return materials.plaster;
    // The Bellevue plaza review records horizontal metal cladding.
    if (sourceId === 'w418863779' && b.material === 'metal') return 16;
    if (city === 'seattle' && material === 'brick') return 15;
    return Object.hasOwn(materials, material) ? materials[material] : 0;
}

// Nominal running-bond dimensions include a mortar joint. Romanian solid
// brick (240 × 115 × 63 mm) and US modular brick are scale references only.
// https://www.wienerberger.ro/produse/zidarie-porotherm/accesorii-zidarie-si-adezivi-porotherm/porotherm-caramida-plina.html
// https://www.gobrick.com/media/file/10-dimensioning-and-estimating-brick-masonry.pdf
export const WALL_MATERIAL_GLSL = /* glsl */`
// Returns a neutral multiplier, relief in metres, roughness adjustment,
// and grain strength. All detail is in wall metres, independent of UV
// breaks at doorways, clipped faces and partial floors.
// A receding edge of render over an exposed brick wall. Only used where
// the two finishes are visible together. Keep the transition on the wall
// when the projected mortar joints become too fine to resolve.
void weatheredRender(inout vec3 colour, inout vec4 relief, vec2 p, float px) {
    float nearWall = 1. - smoothstep(.068,.23,px);
    if (nearWall <= 0.) return;
    float coarse = fdN(p * vec2(.98, 1.46));
    float flake = fdN(p * vec2(5.4, 9.6));
    float tooth = (fdN(p * 35.) - .5) * (1. - smoothstep(.009,.027,px));
    float edge = (p.y - 3.05) * .52 + (coarse - .5) * 1.46 + (flake - .5) * .51 + tooth * .27;
    float w = .013 + px * 1.7;
    float coat = smoothstep(-w,w,edge);
    float crumb = 1. - smoothstep(.014,.057+w,abs(edge));
    vec3 plaster = colour * vec3(1.39,1.97,2.13) * (.80 + .22*coarse + .18*flake + tooth*.14);
    colour = mix(colour,plaster,coat*nearWall);
    colour *= 1. - nearWall * (.24*crumb + .1*(1.-flake));
    relief.xy = mix(relief.xy,vec2(1.,.009 + tooth*.002),coat*nearWall);
    relief.y -= .003 * crumb * nearWall;
}

vec4 wallMaterial(float kind, vec2 metres, vec2 widthM, float px) {
    float fade = 1.0 - smoothstep(.05, .105, px);
    if (fade <= 0.0) return vec4(1.,0.,0.,0.);
    float shade = 0., height = 0., rough = 0., grain = 1.;
    if (kind == 8. || kind == 9. || kind == 15. || kind == 19.) {
        // Broad masonry blocks, or a brick course if brick is explicit.
        bool block = kind == 9.;
        vec2 unit = block ? vec2(.4064,.2032) : kind == 15. ? vec2(.2032,.06773) : vec2(.25,.074);
        fade *= 1. - smoothstep(.17,.48,px / unit.y);
        if (fade <= 0.) return vec4(1.,0.,0.,1.);
        vec2 p = metres / unit, fw = widthM / unit;
        p.x += .5 * mod(floor(p.y),2.);
        float bed = fdJoint(p.y,.004 / unit.y,fw.y,.35);
        float end = fdJoint(p.x,.004 / unit.x,fw.x,0.);
        float seam = max(bed,end);
        float kiln = fdH(floor(p)) - .5;
        shade = (block ? .105 : .22) * kiln - .31 * seam;
        height = .0013 * kiln - .0042 * seam;
        grain = block ? 1.24 : .92;
    } else if (kind == 7. || kind == 12.) {
        // Large concrete panels with small recessed form-tie sockets,
        // or finer, honed granite courses with narrow sealed joints.
        bool stone = kind == 12.;
        vec2 unit = stone ? vec2(.88,.44) : vec2(2.4,1.2);
        vec2 p = metres / unit, fw = widthM / unit;
        float seam = fdJoint(p.y,.0035 / unit.y,fw.y,.25) + fdJoint(p.x,.0035 / unit.x,fw.x,0.);
        shade = .09 * (fdH(floor(p)) - .5) - .26 * seam;
        height = -.004 * seam;
        if (!stone) {
            vec2 d = (fract(p * 2.) - .5) * unit * .5;
            float socket = (1. - smoothstep(.008,.015 + px,length(d))) * (1. - smoothstep(.006,.026,px));
            shade -= .29 * socket;
            height -= .004 * socket;
        }
        rough = stone ? -.35 : .02;
        grain = stone ? .82 : 1.38;
    } else if (kind == 10. || kind == 11. || kind == 16.) {
        // Long timber fibres or smooth metal sheets, with folded edges.
        bool wood = kind == 10.;
        float period = wood ? .145 : .54;
        float s = (kind == 16. ? metres.y : metres.x) / period;
        float fw = (kind == 16. ? widthM.y : widthM.x) / period;
        float seam = fdJoint(s, (wood ? .002 : .004) / period, fw, .25);
        float edge = abs(fract(s + .5) - .5);
        float fold = wood ? 0. : 1. - smoothstep(.012,.035 + px / period,edge);
        fade *= 1. - smoothstep(.21,.48,px / period);
        shade = (wood ? .17 : .058) * (fdH(vec2(floor(s),1.7)) - .5) - .32 * seam;
        height = .011 * fold - .005 * seam;
        rough = wood ? -.09 : -.46;
        grain = wood ? .81 : .16;
    } else {
        // Render has broad, softly mottled patches and fine sand grain.
        shade = (fdN(metres * vec2(.54,.71)) - .5) * .095;
        grain = .92;
    }
    return vec4(1. + shade * fade, height * fade, rough * fade, grain);
}`;

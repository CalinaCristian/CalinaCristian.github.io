// Arcul de Triumf: literal source roads/paved walks and the low public passage.
// The signal timing of the crossing and the people of both activities are authored game play (arcul-activities.js).
import { GeoBatch, offsetPolyline, inPoly, distPolyline, polylineLength, alongPolyline } from '../kit.js';
import { bucBackdrop, placeLandmark } from '../buc.js';
import { buildFarContext } from '../far-context.js';
import { roadWidth } from '../osm.js';
import { addTraffic } from '../cars.js';
import { ARC_SOURCE_PARTS, ARC_SOURCE_FLAGPOLE } from '../../landmark-arcul-source.js';
import { collideBuildings } from '../../world-collide.js';
import { arcRaceCourse, arcRoundabout, arcActiveCarriageway, arcPlaquePlacements } from './arcul-layout.js';
import { createArcActivities } from './arcul-activities.js';
import { arcChains } from './arcul-chains.js';
import { prepareStartKiosk } from './arcul-kiosk.js';
import { prepareOlympicGate } from './arcul-olympic-gate.js';
import { prepareAthleticsStand } from './arcul-grandstand.js';
import { prepareElias } from './arcul-elias.js';
import { athleticsTrack, drawAthleticsLanes } from './arcul-track.js';
import { aliaResidence, averescuStyle } from './arcul-alia.js';
import { kiseleffVillas } from './arcul-kiseleff.js';
import { addArcOffices } from './arcul-offices.js';
import { addSontu } from './arcul-sontu.js';
import { addCosr, cosrCourt } from './arcul-cosr.js';
import { prepareArcHomes } from './arcul-homes.js';
import { prepareVillage } from './arcul-village.js';
import { parkWoods, dropMedianTrees, businessSigns, thinTrees, farCanopy } from './buc-green.js';
import { osmBarriers } from '../buc-barriers.js';
import { osmPlaces } from '../buc-places.js';

// (r3, 2026-11-13) Texts of the four central inscriptions as given by Romanian Wikipedia, "Arcul de Triumf din București",
// section "Arhitectura monumentului" (accessed 2026-11-13; the article attaches no footnote to these lines). Wording and
// punctuation as there; line breaks of the carved bands are not given by the source. English renderings are ours.
const INSCRIPTIONS = [
    { face: 'south', ro: 'DUPĂ SECOLE DE SUFERINȚE CREȘTINEȘTE ÎNDURATE ȘI LUPTE GRELE PENTRU PĂSTRAREA FIINȚEI NAȚIONALE, DUPĂ APĂRAREA PLINĂ DE SACRIFICII A CIVILIZAȚIEI UMANE, SE ÎNDEPLINI DREPTATEA ȘI PENTRU POPORUL ROMÂN, PRIN SABIA REGELUI FERDINAND, CU AJUTORUL ÎNTREGII NAȚIUNI ȘI GÂNDUL REGINEI MARIA',
        en: 'After centuries of suffering borne in a Christian spirit and hard struggles to preserve the nation, after a defence of human civilisation full of sacrifice, justice was done for the Romanian people too, by the sword of King Ferdinand, with the help of the whole nation and the thought of Queen Maria.' },
    { face: 'north', ro: 'LIBERATOR DE NEAM ȘI ÎNTREGITOR DE HOTARE PRIN VIRTUTEA OSTAȘILOR SĂI VREDNICI URMAȘI AI EROILOR CREȘTINĂTĂȚII FERDINAND I DOMN ȘI REGE AL ROMÂNILOR ȘI-A FĂCUT INTRAREA LA 16 OCTOMBRIE 1922 ÎN CETATEA SA DE SCAUN A BUCUREȘTILOR DUPĂ ÎNCORONAREA LA ALBA-IULIA',
        en: 'Liberator of the nation and uniter of its borders through the valour of his soldiers, worthy heirs of the heroes of Christendom, Ferdinand I, Prince and King of the Romanians, entered his capital Bucharest on 16 October 1922 after the coronation at Alba Iulia.' },
    { face: 'east', ro: 'GLORIE CELOR CE PRIN LUMINA MINTEI ȘI PUTEREA SUFLETULUI AU PREGĂTIT UNITATEA NAȚIONALĂ',
        en: 'Glory to those who, by the light of the mind and the strength of the soul, prepared the national unity.' },
    { face: 'west', ro: 'GLORIE CELOR CE PRIN VITEJIA ȘI PRIN JERTFA LOR DE SÂNGE AU ÎNFĂPTUIT UNITATEA NAȚIONALĂ',
        en: 'Glory to those who, by their bravery and the sacrifice of their blood, achieved the national unity.' },
];

// The landmark batches the roof mast and its flag into the stonework mesh.
// The furniture pass cannot recognise this as a named flag. Exclude just its
// projected point (the extract rounds each axis to 0.1 m) from that pass.
export function excludeArcRoofPole(ctx) {
    if (!ctx.flagpoleExclude) return;
    const {lat,lon} = ARC_SOURCE_FLAGPOLE, {x,z} = ctx.ll(lat,lon), r = .051;
    ctx.flagpoleExclude = [...ctx.flagpoleExclude, [[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]]];
}

export default {
    finishTerrain: drawAthleticsLanes,
    // (edgeM: the haze that hides the edge of the content; the far context reaches 3 km from the Arc)
    env: { fogFar: 3000, edgeM: 8000, ambientCity: .25, groundAlbedo: .12 },
    async build(ctx) {
        const g=ctx.ground,d=ctx.data,sp=ctx.spot('arcul-de-triumf'),course=arcRaceCourse(d),roundabout=arcRoundabout(d);
        const arch=d.buildings.find(b=>b.id==='w217851530');
        if(!arch)throw Error('Missing literal Arc footprint');
        ctx.skipBuildings.add(arch.id);for(const q of ARC_SOURCE_PARTS)ctx.skipBuildings.add(q.id);
        const buildKiosk = prepareStartKiosk(ctx);
        const buildGate = prepareOlympicGate(ctx);
        const buildStand = prepareAthleticsStand(ctx);
        const buildElias = prepareElias(ctx);
        const buildHomes = prepareArcHomes(ctx);
        const buildVillage = prepareVillage(ctx);
        const firstRoad=d.ways.find(w=>w.id===roundabout.sourceWays[0]);
        // Share the native road painter's width estimate, without moving any
        // literal source vertex or width tag. Grade only the real public island.
        const island=offsetPolyline(roundabout.points,-roadWidth(firstRoad)/2),mid=arch.poly.reduce((a,p)=>[a[0]+p[0]/arch.poly.length,a[1]+p[1]/arch.poly.length],[0,0]);
        const floor=g.heightAt(...mid);g.flatten(island,floor,3);
        const AR=placeLandmark(ctx,'arcul',{y:floor,colliderH:30});
        if(!AR)throw Error('Missing Arc model');
        // These walks already have exact paved area polygons; a second default
        // 2.2m-wide line would widen them and paint across the gravel petals.
        for(const id of ['w1479986588','w1479986589','w1479986590'])ctx.skipWays.add(id);
        // The terrace sees past the visit's own extract: the mapped city out to 3 km as a low-detail layer
        // (far-context.js), Casa Presei Libere as its landmark model on its mapped place. The far ground lies a
        // little under the visit's terrain, which ends 900 m out.
        const FAR_Y=floor-3,TB=880;
        ctx.terrainOpts={bg:'#707c54',bgMask:'grass',innerPx:2048,innerStep:3,outerStep:16,outerPad:700,skirtY:FAR_Y,skirtColor:'#84877b'};
        {const CP=placeLandmark(ctx,'casapresei',{y:FAR_Y,collide:false}),DT=d.terrain;
            ctx.extras.farContext=await buildFarContext(ctx,{scene:'arcul-de-triumf',y:FAR_Y,groundAt:(x,z)=>Math.abs(x-AR.x)<TB&&Math.abs(z-AR.z)<TB?g.heightAt(x,z):null,
                nearTurf:new Set(d.areas.filter(a=>a.leisure==='pitch'||a.id==='w23554303').map(a=>a.id)),
                skip:(b)=>!!CP&&(b.id==='r15922160'||Math.hypot(b.p[0][0]-CP.x,b.p[0][1]-CP.z)<60),
                treeBox:{x0:DT.x0,z0:DT.z0,x1:DT.x0+(DT.nx-1)*DT.d,z1:DT.z0+(DT.nz-1)*DT.d}});
            ctx.extras.farContext.casaPresei=CP&&{x:CP.x,z:CP.z,y:FAR_Y};}
        // The aerial views show a continuous hard apron. Lay its base under
        // the mapped gravel, paving stones and the asphalt service route so
        // small gaps between those polygons don't expose the grass backdrop.
        ctx.painter.poly(island,'#aca89f','slab');
        // No generated ground-floor shopfronts here: the square is villas, embassies,
        // sports grounds and the park (Street View 2026-11-12); mapped businesses get name boards below.
        // (r3) Kiseleff lamps in the official panoramas (44.46606, 26.07864 and 44.46766, 26.07788): light grey poles with one
        // curved arm and a disc head (single-arm style kept, colour corrected); the double-arm columns of the old note were not seen.
        // The mapped access bends inside the villa court. The default 9.2 m
        // carriageway plus two pavements cut into Vila 5. The gate photograph
        // shows an unmarked drive (estimated width, see research/averescu.md).
        const drive = w => w.id === 'w908994664';
        ctx.roadOpts.width = w => ctx.roadOpts.extraWays?.includes(w) ? w.width : drive(w) && !w.width ? 5.6 : null;
        ctx.roadOpts.sides = w => drive(w) ? [null,null] : null;
        ctx.roadOpts.markings = w => !drive(w);
        bucBackdrop(ctx,{urban:false,style:averescuStyle,species:{plane:.55,linden:.3,chestnut:.15},doubleCentre:true,lampStyle:'cobra',lampColor:'#9a9fa4',lampH:10,lampPad:30,
            treeLod:{cap:3200,max:420},lampOpts:{spacing:34,kinds:['primary','secondary']},streetTreeOpts:{spacing:8.5,prob:.92,kinds:['primary','secondary','tertiary']}});
        excludeArcRoofPole(ctx);
        aliaResidence(ctx);
        kiseleffVillas(ctx);
        addArcOffices(ctx);
        const streetSigns=addSontu(ctx);
        const museum=addCosr(ctx);
        if(museum)streetSigns.add(museum);
        buildStand?.();
        const gateApron = buildGate?.();
        buildElias();
        const parked=buildHomes();
        buildVillage();
        const track = athleticsTrack(d);
        if (track) ctx.painter.poly(track.poly,'#a75041','asphalt',track.holes);
        // (round 4, r3-buc-spots-nth-6) Round the roundabout the round-3 panorama notes (44.46767, 26.07788) show tall masts
        // with several heads, not the single-arm Kiseleff lamp: the road lamps the backdrop put along the circular carriageway
        // become eight masts on its outer verge (16 m, four heads; count, height and head layout are estimates; no lamp
        // is mapped in OSM there), clear of the approach carriageways.
        {const ring=roundabout.points,w=roadWidth(firstRoad),cx=ring.reduce((a,p)=>a+p[0],0)/ring.length,cz=ring.reduce((a,p)=>a+p[1],0)/ring.length;
            const rad=(q)=>q.reduce((a,p)=>a+Math.hypot(p[0]-cx,p[1]-cz),0)/q.length,A=offsetPolyline(ring,w/2+2.2),B=offsetPolyline(ring,-(w/2+2.2)),outer=rad(A)>rad(B)?A:B;
            const n0=ctx.lampPoints.length;ctx.lampPoints=ctx.lampPoints.filter(p=>p.noPost||distPolyline(p.x,p.z,ring).d>w/2+6);
            const road=arcActiveCarriageway(d),L=polylineLength(outer),mb=new GeoBatch(),masts=[];
            for(let k=0;k<8;k++){let best=null;for(const sh of [0,4,-4,8,-8,12,-12]){const q=alongPolyline(outer,((k+.5)/8*L+sh+L)%L);if(!road(q.x,q.z,1.2)){best=q;break;}}if(!best)continue;
                const y=g.heightAt(best.x,best.z),H=16;mb.cyl(best.x,y,best.z,.24,.6,'#8e9398','metal',10);mb.cyl(best.x,y+.6,best.z,.2,H-.6,'#9a9fa4','metal',10,.55);
                for(let j=0;j<4;j++){const a=j*Math.PI/2+Math.atan2(best.x-cx,best.z-cz)+Math.PI/4,hx=best.x+Math.sin(a)*.75,hz=best.z+Math.cos(a)*.75;mb.rod([best.x,y+H-.3,best.z],[hx,y+H-.05,hz],.05,'#9a9fa4','metal',5);mb.box(hx,y+H-.25,hz,.55,.16,.38,'#7d8288','metal',a);}
                ctx.circle(best.x,best.z,.3,H);ctx.lampPoints.push({x:best.x,z:best.z,h:H-.3,noPost:true});masts.push([+best.x.toFixed(1),+best.z.toFixed(1)]);}
            ctx.add(mb.build('roundabout-masts'));ctx.extras.arcMasts={masts,replacedRoadLamps:n0-ctx.lampPoints.length+masts.length,estimate:true};}
        for(const id of ['w1191615184','w1191615185','w1191624784','w1191624785']){const a=d.areas.find(a=>a.id===id);if(a)ctx.painter.poly(a.poly,'#b6b5ad','dirt');}
        for(const id of ['w1191615188','w1458987299']){const a=d.areas.find(a=>a.id===id);if(a)ctx.painter.poly(a.poly,'#b9b7ad','slab');}
        ctx.painter.poly(arch.poly,'#b9b5aa','slab');
        // The mapped park / garden / forest polygons are a closed mature wood on
        // both sides of Kiseleff (Street View); OSM maps the polygons, not the
        // trees, so their count and positions are an estimate kept clear of
        // every mapped way, building, pitch and playground.
        {const green=d.areas.filter(a=>a.leisure==='park'||a.leisure==='garden'||a.landuse==='forest'||a.natural==='wood').map(a=>a.poly),T=d.terrain;
            const woods=parkWoods(ctx,green,{seed:61,bounds:{x0:T.x0,z0:T.z0,x1:T.x0+(T.nx-1)*T.d,z1:T.z0+(T.nz-1)*T.d},density:(x,z)=>Math.hypot(x-AR.x,z-AR.z)<420?1/62:1/170});
            // Outside the park the villa gardens and the green wedge between Kiseleff and Bd. Prezan are just as
            // planted (Street View): a lighter estimated scatter between the mapped buildings, never on a pitch or stadium.
            const yard=[[AR.x-400,AR.z-400],[AR.x+400,AR.z-400],[AR.x+400,AR.z+400],[AR.x-400,AR.z+400]];
            const gardens=parkWoods(ctx,[yard],{seed:67,min:6.5,conifer:.14,scale:[1,1.6],density:()=>1/170,inside:(x,z)=>!green.some(p=>inPoly(x,z,p))});
            ctx.trees.push(...woods,...gardens);ctx.extras.arcParkWoods={trees:woods.length,gardenTrees:gardens.length,sourcePolygons:green.length,estimatedPositions:true};}
        // Preserve every literal tree; remove only generated trees on actual
        // roads/the public island. There is no invented far tower filler here.
        const sourceTrees=new Set(d.trees.map(t=>Math.round(t[0]*10)+','+Math.round(t[1]*10))),onRoad=arcActiveCarriageway(d);
        // (nor beside the mapped footway to the island: an estimated trunk at its kerb hid the pedestrian signal)
        const crossingWalk=d.ways.find(w=>w.id==='w1186890185')?.pts;
        ctx.trees=ctx.trees.filter(t=>sourceTrees.has(Math.round(t.x*10)+','+Math.round(t.z*10))||
            (!(gateApron&&inPoly(t.x,t.z,gateApron))&&!onRoad(t.x,t.z,.2)&&Math.hypot(t.x-AR.x,t.z-AR.z)>27&&
            !(crossingWalk&&distPolyline(t.x,t.z,crossingWalk).d<3.5)));
        // Generated street trees between the two carriageways of the approaches and on
        // the mapped splitter islands hid the arch from Kiseleff; those are open in reality.
        ctx.extras.arcMedianTreesRemoved=dropMedianTrees(ctx,{keep:t=>sourceTrees.has(Math.round(t.x*10)+','+Math.round(t.z*10))});
        // One even tree budget: the loader cap alone keeps the nearest trees and leaves a hard-edged wood.
        // (r3) far trees are cheap culled instances (farCanopy below): keep the whole estimated density.
        ctx.extras.arcTreeBudget=thinTrees(ctx,{budget:3400,far:.6,keep:t=>sourceTrees.has(Math.round(t.x*10)+','+Math.round(t.z*10)),core:(x,z)=>Math.hypot(x-AR.x,z-AR.z)<300});
        if(museum)ctx.extras.cosrCourt=cosrCourt(ctx,onRoad);
        const edge=new GeoBatch();for(let i=1;i<island.length;i++)edge.rod([island[i-1][0],floor+.07,island[i-1][1]],[island[i][0],floor+.07,island[i][1]],.08,'#bbb7ad','stone',4);
        ctx.extras.arcChains = arcChains(ctx, edge);
        ctx.add(edge.build('source-roundabout-inner-kerb'));
        // The mapped mast belongs to the monument roof: literal source node
        //11056553808 has min_height27/height31. The hero owns that same record;
        // no second14m pole or collider is invented on the public ground.
        const way=id=>d.ways.find(w=>w.id===id)?.pts||[];
        // Same28 ambient cars, source-legal directions. The old reverse copy
        // of one-way Kiseleff is replaced by another lane on the actual way.
        // The two carriageways the mapped footway to the island crosses carry stop lines at their mapped signals
        // (OSM highway=traffic_signals at 35.4, -87.4 on Bd. Prezan and -0.6, -91.1 on the circular way); the phases
        // are set by the crossing (arcul-activities.js). The Prezan lane follows the mapped one-way chain: in from
        // Bd. Mareșal Prezan, a few metres of the circular way, out on the south-west arm.
        const follow=(pts,back)=>{let len=0;for(let k=0;k<12&&len<260;k++){const e=back?pts[0]:pts.at(-1),n=d.ways.find(w=>w.oneway==='yes'&&w.lanes&&w.pts.length>1&&Math.hypot((back?w.pts.at(-1):w.pts[0])[0]-e[0],(back?w.pts.at(-1):w.pts[0])[1]-e[1])<1e-6&&!pts.includes(back?w.pts.at(-2):w.pts[1]));if(!n)break;
                const add=back?n.pts.slice(0,-1):n.pts.slice(1);len+=polylineLength(n.pts);if(back)pts.unshift(...add);else pts.push(...add);}return pts;};
        const prezanAll=follow(follow([...way('w418951539'),...way('w12823585').slice(1),...way('w1110051053').slice(1),...way('w303937055').slice(1)]),true);
        // (cars join and leave it out of sight: about 240 m before the signal to 300 m after)
        const prezan=(()=>{const at=distPolyline(35.4,-87.4,prezanAll).i;let a=at,b=at;for(let l=0;a>0&&l<240;a--)l+=Math.hypot(prezanAll[a][0]-prezanAll[a-1][0],prezanAll[a][1]-prezanAll[a-1][1]);
            for(let l=0;b<prezanAll.length-1&&l<300;b++)l+=Math.hypot(prezanAll[b+1][0]-prezanAll[b][0],prezanAll[b+1][1]-prezanAll[b][1]);return prezanAll.slice(a,b+1);})();
        const ringStop={x:-0.6,z:-91.1,cross:{x:-0.4,z:-95.4}},prezanStop={x:35.4,z:-87.4,cross:{x:24.3,z:-92.7}};
        const lanes=[{pts:roundabout.points,n:7,speed:8,stops:[{...ringStop,closed:()=>false}]},{pts:offsetPolyline(roundabout.points,-3.1),n:5,speed:7,stops:[{...ringStop,closed:()=>false}]},
            {pts:way('w281701377'),n:6,speed:12},{pts:offsetPolyline(way('w281701377'),3.2),n:6,speed:12},
            {pts:offsetPolyline(way('w229373804'),4.8),n:4,speed:12},
            {pts:prezan,n:Math.max(4,Math.round(polylineLength(prezan)/70)),speed:10,stops:[{...prezanStop,closed:()=>false}]}];
        const traffic=addTraffic(ctx,{lanes,parked,merge:true});ctx.extras.arcAmbientTraffic=traffic;
        const credits=[null,null,'Architect Petre Antonescu; sculptors Ion Jalea, Constantin Baraschi, Mac Constantinescu, Dimitrie Paciurea (1935–36).','Medallions of King Ferdinand and Queen Maria restored after 1989.',null];
        // Game interpretation plaques sit beside the mapped walks, outside the
        // actual race centreline and carriageway; they claim no surveyed signs.
        const plaqueSites=arcPlaquePlacements(course,AR,sp.plaques.length,{inside:(x,z)=>inPoly(x,z,island),activeRoad:onRoad,
            blocked:(x,z,r)=>!!collideBuildings(ctx.colliders,x,z,r,floor+.2)});
        sp.plaques.forEach((pl,i)=>{const p=plaqueSites[i];ctx.plaque(pl,p.x,p.z,p.yaw,{style:'bronze',credit:credits[i],y:floor});});
        const c=Math.cos(AR.lm.rotation),sn=Math.sin(AR.lm.rotation),local=(u,v)=>({x:AR.x+u*c+v*sn,z:AR.z-u*sn+v*c});
        // Faces named by their world direction (x east, z south): with the model's rotation the old fixed
        // local(+15.8, 0) "east" stood on the west side and vice versa.
        const long=[local(0,-6.2),local(0,6.2)].sort((p,q)=>q.z-p.z),short=[local(15.8,0),local(-15.8,0)].sort((p,q)=>q.x-p.x);
        const faces={south:long[0],north:long[1],east:short[0],west:short[1]},read=new Set();
        // (owner, 2026-11-15: "read left right bottom top is weird") the four carved texts are no longer a "read every face
        // (n/4)" task listed as four activities by compass face: each is simply readable where it is carved, named by
        // what it says, and none is offered as an activity or a tour stop (kind 'inscription', activity-offer.js)
        const NAMES={south:'the dedication over the arch',north:'King Ferdinand\'s entry, 1922',east:'"Glory to those who prepared the unity"',west:'"Glory to those who achieved the unity"'};
        for(const ins of INSCRIPTIONS){const p=faces[ins.face];ctx.interactables.push({kind:'inscription',...p,y:floor,r:2.3,label:`Read ${NAMES[ins.face]}`,use:s=>{read.add(ins.face);s.ui.toast(ins.ro,ins.en);}});}
        const activities=createArcActivities(ctx,{floor,arch:AR,local,onRoad,blocked:(x,z,r)=>!!collideBuildings(ctx.colliders,x,z,r,floor+.2),traffic:{cars:traffic.cars,lanes}});
        ctx.extras.arcBusinessSigns=businessSigns(ctx,{name:'arc-business-signs',skip:streetSigns});
        // Frame cost: only the 900 trees nearest the walkable extent stay in the stock builder (about its original budget).
        // (round 4, r3-buc-spots-nth-5) no one-lump far crowns here: Kiseleff north of the museum and the Charles de Gaulle
        // entrance, 410–460 m from the walk extents, are walkable and the lean crown read faceted there
        ctx.extras.arcFarCanopy=farCanopy(ctx,{near:900,keep:t=>sourceTrees.has(Math.round(t.x*10)+','+Math.round(t.z*10))});
        // Arrival on the park side, where the mapped footway to the island starts: the Arc is reached by crossing.
        {const k=activities.crossing.startPoint,dx=AR.x-k.x,dz=AR.z-k.z,l=Math.hypot(dx,dz);
            ctx.spawns['arcul-de-triumf']={x:k.x-dx/l*7,z:k.z-dz/l*7,heading:Math.atan2(-dx,-dz),pitch:.12};}
        const photo=way('w1571030032')[0];
        if(photo){const bearing=(Math.atan2(AR.x-photo[0],photo[1]-AR.z)*180/Math.PI+360)%360;ctx.challenge('arcul-de-triumf',{view:[AR.x,AR.z],x:photo[0],z:photo[1],heading:bearing,pitch:11,r:8,tol:20});}
        // (round 4) the mapped walls, fences and hedges this scene does not draw itself (buc-barriers.js)
        const opening = buildKiosk?.();
        osmBarriers(ctx, { opening });
        // (round 4) mapped unnamed waterfalls, viewpoints and playgrounds (buc-places.js)
        osmPlaces(ctx);
        ctx.crowdCfg={personas:{local_young:3,local_elder:1.5,tourist_de:1.5,tourist_it:1.5,kid:.6,local_parent:1},walkers:26,paths:ctx.footLines(),groups:[
            {x:40,z:-108,r:2,n:5,act:'photo',look:[AR.x,AR.z],personas:['tourist_de','tourist_it','local_young']},
            {x:-45,z:-121,r:1,n:3,act:'photo',look:[AR.x,AR.z],personas:['tourist_it','tourist_de']},
            {x:AR.x+6,z:AR.z-8,r:.2,n:1,act:'watch',look:[AR.x,AR.z],personas:['guard']}]};
        ctx.extras.arcSource={courseSources:course.sourceWays,courseLengthM:course.length,publicApronConnectors:course.publicApronConnectors,
            circularSourceWays:roundabout.sourceWays,sourceParts:ARC_SOURCE_PARTS.map(p=>p.id),sourceTrees:d.trees.length,plaqueSites,
            sourcePathNote:'Short transverse game-course connectors cross clear public apron; no new OSM way or paving footprint is added.'};
        ctx.sound('traffic',AR.x,AR.z,120,1.2);ctx.sound('wind',AR.x,AR.z,60,.4);ctx.sound('birds',60,-160,90,.5);
    },
};

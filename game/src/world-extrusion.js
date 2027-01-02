// ============================================================================
//  WORLD BUILDING EXTRUSION — walls, roofs, shopfronts and facade detail of every building record
//  (moved out of world.js' buildWorld, spec 22: the same statements, run as one step of the build)
// ============================================================================
import { emitOvalDormers } from './reviewed-dormers.js';
import { emitSomoiogSite } from './floreasca-site.js';
import { districtRails } from './unirii-glass.js';
import { districtMarket } from './coltei-market.js';
import { primusFront } from './primus-front.js';
import { nonShopWindowBands } from './facade-window-bands.js';
import { officeFrame } from './reviewed-office-frame.js';
import { hangarFront } from './seatac-hangar.js';
import { emitA14Wall } from './seatac-a14.js';
import { emitBowLake } from './seatac-bow-lake.js';
import { emitSeatacService } from './seatac-service-buildings.js';
import { emitCoolingRims, westPlinthVents } from './seatac-cooling.js';
import { emitSeatacTank } from './seatac-tank.js';
import { emitInternationalPlace } from './seatac-international-place.js';
import { emitMausoleumWall, emitMemorialWall, memorialRoof } from './seatac-memorial.js';
import { emitBellevuePergola } from './bellevue-pergola.js';
import { emitKeyBank } from './keybank.js';
import { emitPlazaEast } from './plaza-east.js';
import { emitBellevueLowRise } from './bellevue-low-rise.js';
import { emitOneMain } from './one-main.js';
import { emitPavilion, pavilionPlaza } from './retail-pavilion.js';
import { emitColumbelor } from './columbelor-west.js';
import { emitMirceaSite } from './mircea-site.js';
import { emitPopaReturn } from './popa-soare-return.js';
import { emitPopaSoare, popaSoareRoof } from './popa-soare.js';
import { emitLaneHouse, laneHouses } from './bobeica-securei.js';
import { emitMantuleasa } from './mantuleasa.js';
import { emitJoinedCorner, emitMihaileanu, joinedCorners } from './joined-corners.js';
import { emitBrio } from './bellevue-brio.js';
import { emitSymetra } from './bellevue-symetra.js';
import { fitWashingtonSquare, emitWashingtonSquare } from './bellevue-washington-square.js';
import { fitKeyCenter, emitKeyCenter } from './bellevue-key-center.js';
import { fitBravern, emitBravern } from './bellevue-bravern.js';
import { emitAvenueCourt } from './bellevue-avenue.js';
import { emitAxinte } from './axinte-fronts.js';
import { emitFloreascaSouth } from './floreasca-south.js';
import { floreascaNorthWall } from './floreasca-north.js';
import { emitRobescu } from './robescu.js';
import { robescuYard } from './robescu-corner.js';
import { drawScauneDrive, scauneDrivePlan } from './scaune-house.js';
import { drawIoanPiata, drawIoanCourt, ioanPiataPlan } from './ioan-piata.js';
import { emitBaratiaGate, baratiaGatePlan, arcadeLettering } from './baratia-gate.js';
import { drawCoposu } from './coposu-turret.js';
import { choralApron, drawChoralTemple } from './templul-coral.js';
import { yardFront, yardFitsWalls, yardElevation } from './mosilor-yard.js';
import { baiaFront, emitBaia } from './baia-corner.js';
import { burgheleaHouse } from './burghelea.js';
import { romulusHouse } from './romulus.js';
import { stefanVilla } from './stefan-villa.js';
import { rieberGates } from './romulus-arches.js';
import { actualMarketPlan, drawActualMarket } from './actual-market.js';
import { golescuFront } from './golescu.js';
import { daciaWall } from './dacia.js';
import { chileFront } from './chile-front.js';
import { barbuWall, mozartStrip } from './mozart-verdi.js';
import { pucciniHouse, pucciniRoof, pucciniEnd, pucciniFour, rahmaninovDormers } from './puccini.js';
import { andreescuHouse } from './andreescu.js';
import { antonacheHouse, antonacheLocalTone } from './antonache.js';
import { protopopescuHouse, protopopescuSite } from './protopopescu.js';
import { chopinHouse, pinulAlbPlot } from './chopin-15a.js';
import { cinemaDeck, lahovariPlan, lahovariTone, lahovariWall } from './lahovari-cinema.js';
import { veronaCourt, veronaPaving, veronaRoof, veronaWall } from './verona-court.js';
import { emitChileHomes } from './chile-six.js';
import { timusCorner } from './timus-corner.js';
import { ammanWall, ammanRoof } from './amman.js';
import { emitPatrichiVillas } from './patrichi-villas.js';
import { alexandrescuSite, drawAlexandrescuSite } from './alexandrescu-site.js';
import { emitAlexandrescuCourt } from './alexandrescu-east.js';
import { daciaCourtWall } from './dacia-court.js';
import { zamfir } from './zamfir.js';
import { emitUniriiElevation } from './unirii-elevations.js';
import { emitRobescu18 } from './robescu-18.js';
import { emitStreetFront } from './reviewed-street-fronts.js';
import { emitPiperaClassroom, piperaHallRoof } from './pipera-halls.js';
import { emitAviatieiFront } from './pipera-aviatiei.js';
import { kineticFront } from './pipera-kinetic.js';
import { emergencyRoof, emitEmergencyWall } from './floreasca-hospital.js';
import { emitExotique } from './exotique.js';
import { emitCasaMosilor } from './casa-mosilor.js';
import { emitGion } from './gion.js';
import { emitDn1Front, orchardRoof, marastiRoof } from './otopeni-dn1-front.js';
import { emitElectrecord } from './electrecord-front.js';
import { emitBoardingRamp, emitBoardingWalkway } from './seatac-walkway.js';
import { emitSkybridgeHotel } from './seatac-skybridge.js';
import { emitHilton } from './seatac-hilton.js';
import { emitConcourseA3 } from './seatac-concourse-a.js';
import { emitConcourseBStairs } from './seatac-concourse-b.js';
import { valetDetails, valetOffice, valetPosts } from './seatac-valet.js';
import { emitHallVents, emitPiperaWall } from './pipera-yard.js';
import { emitPetricaniWall } from './pipera-east.js';
import { isPlazaBridge, plazaWalls } from './pipera-plaza.js';
import { emitPiperaStand } from './pipera-stand.js';
import { emitPiperaClub, dressPitchRoof, pitchPosts } from './pipera-sports.js';
import { emitFloreascaOffice, emitGarageFront, emitFloreascaBalconies, emitVianuFront, emitFloreasca45, emitAghires } from './floreasca-offices.js';
import { emitOtopeniChecks, emitOtopeniFrame } from './otopeni-frame.js';
import { emitDn1Screen, dn1YardRoof } from './otopeni-yard.js';
import { marasestiRoof } from './otopeni-marasesti.js';
import { emitBasarabWash } from './basarab-wash.js';
import { emitLuther, emitOrhideea } from './grozavesti-high.js';
import { fitOrhideea, orhideeaDeck, orhideeaWingRoof, orhideeaScreenWall } from './grozavesti-orhideea-towers.js';
import { carolCourt, carolLights } from './grozavesti-carol.js';
import { grozavestiEntrance, emitGrozavestiEntrance } from './grozavesti-entrances.js';
import { apacaTenants, grozavestiFront, emitGrozavestiFront } from './grozavesti-apaca.js';
import { emitIdmPlatform } from './grozavesti-idm.js';
import { emitGrozavestiTerraces } from './grozavesti-terraces.js';
import { augustinaRoof, augustinaSite } from './grozavesti-augustina.js';
import { afluentuluiGarage, afluentuluiStrip } from './grozavesti-afluentului.js';
import { emitDespina } from './grozavesti-despina.js';
import { emitBogdanSide } from './grozavesti-bogdan-upper.js';
import { emitFluviului } from './grozavesti-fluviului.js';
import { emitBricoYard } from './grozavesti-brico.js';
import { emitOrhideeaShell, emitGrozavestiServiceRoof, campusAnnexRoof } from './grozavesti-orhideea-yard.js';
import { emitLucaciu, emitLucaciu49 } from './lucaciu-house.js';
import { constantinescuGate } from './constantinescu.js';
import { emitUniriiStreetFront } from './unirii-street-fronts.js';
import { emitUniriiEast, linkCovrigi } from './unirii-east.js';
import { uniriiCanopyFascia } from './unirii-platform.js';
import { emitVineri } from './sfanta-vineri.js';
import { campusRoofLights, emitGrozavestiDecks, emitGrozavestiWall } from './grozavesti-fronts.js';
import { emitTitulescu } from './titulescu.js';
import { enescuPlan, enescuRoof, emitEnescuWall } from './enescu.js';
import { emitRomanaRoofs } from './romana-rooflines.js';
import { emitMendeleevWall } from './romana-returns.js';
import { emitAlexandrescu } from './alexandrescu-court.js';
import { emitUrseanuFront, urseanuGate } from './urseanu.js';
import { calarasiFence, calarasiYards, emitCalarasiYard, emitCalarasiEntrance, emitCalarasiWall } from './calarasi-gates.js';
import { emitCourtyardWall, emitCourtyardDormers } from './unirii-courtyards.js';
import { clamp, distPointSeg, makeRng, pointInPolygon } from './util.js';
import { triangulate } from './triangulate.js';
import { canopyGeometry } from './building-canopies.js';
import { MeshBuilder, rgb, shadeRgb } from './geobuild.js';
import { aircraftBody } from './building-aircraft.js';
import { clipPassageWall } from './building-passages.js';
import { carParkLevels, carParkOf, emitCarParkWall } from './car-parks.js';
import { fasciaQuads, fuelLookFor, fuelStationRow } from './fuel-look.js';
import { emitWorshipOpenings, worshipHasTowerTag, worshipTowerPlan, emitWorshipTowers } from './worship.js';
import { emitFineDetail } from './building-fine-detail.js';
import { bucharestFacade } from './bucharest-facades.js';
import { materialFinish } from './facade-materials.js';
import { WALL_TONES } from './building-wall-tones.js';
import { bulugeaFront, emitBulugeaFront } from './floreasca-villa.js';
import { emitAgoraFront } from './floreasca-agora.js';
import { dinamoRoof, emitDinamoWall } from './dinamo-north.js';
import { emitMozartWall } from './floreasca-mozart.js';
import { barbuFront, emitBarbuFront } from './barbu-fronts.js';
import { emitBizetRoof } from './bizet-roofs.js';
import { emitGaribaldi, garibaldiHouse } from './garibaldi-houses.js';
import { TILE, TILE_GRID, VILLA_PAL, Y, brandStyle, mixRgb, polysCross, props, signedArea } from './world-shared.js';

import { districtShopfronts, shopDisplayId, districtTenants } from './district-shopfront.js';
import { fitRouteFront, emitRouteFront, vianuReturn } from './route-fronts.js';
export { shopDisplayId };
export function buildExtrusion(ctx) {
    const {
        ARCH, addDetail, addFacadeSign, addNearDetail, addSignQuad, bGrid, bRecs, builderEpoch,
        buildingAt, carParkOutlines, cellOf, city, clipBuildingDetails, collision, convexRing, data,
        distId, edgesInBox, insetRing, isPark, lazyRoofMesh, nearestEdge, obbPoly, onRibbon,
        palette, polyDist, polyOnRibbon, prefetchedRoof, propColl, raisedTop, roofCols, roofProfileAudit,
        roofSignatureMatch, signs, str, streetFacing,
    } = ctx;
    let { wallTris } = ctx; // (updated here, handed back: see the return)
    // Projecting balcony assemblies need the final sign spans, including
    // vacant units fitted after extrusion. Each building has its own RNG.
    // addDetail does not consume it and addNearDetail is its last consumer.
    const balconies = [];
    function dressing(emit, b, target, ...args) {
        const draw = () => {
            // Capture the exact appended range at emission time. A cell can
            // already contain later buildings and boards when a job runs.
            const start = { ic: target.ic, vc: target.vc };
            emit(b, target, ...args);
            clipBuildingDetails(target, start, b);
        };
        if (b.style === 'bloc' && (emit === addNearDetail || b.h > 40 || (b.flags & 32))) balconies.push(draw);
        else draw();
    }
    const display = districtTenants(data, str, (i,x,z)=>bRecs[i]?.tenantParts ? ctx.buildingIndex(i,x,z) : i);
    const shops = districtShopfronts();
    if (city.id === 'seattle' && distId === 'bellevue') {
        fitWashingtonSquare(bRecs,data);
        fitKeyCenter(bRecs,data);
        fitBravern(bRecs,data);
    }
    if (city.id==='bucharest' && distId==='grozavesti') {
        fitOrhideea(bRecs,data);
        wallTris += carolCourt(bRecs,data,cellOf,collision,propColl,obbPoly,onRibbon);
    }
    if (distId==='romana') urseanuGate(bRecs,cellOf,propColl,obbPoly);
    const cinema=distId==='romana' && lahovariPlan(bRecs,WALL_TONES,data.buildingSourceTags,onRibbon);
    if(cinema)wallTris+=cinemaDeck(cellOf(624,342).solid,propColl,ctx.treeClear);
    const verona=distId==='romana' && veronaCourt(bRecs,data,WALL_TONES,polyOnRibbon);
    if(verona)wallTris+=veronaPaving(cellOf(710,595).solid,verona,propColl);
    const calarasi = distId === 'unirii' && city.id === 'bucharest';
    const tower = calarasi && baratiaGatePlan(bRecs);
    if (tower) {
        wallTris += emitBaratiaGate(tower,cellOf(...tower.base.c).solid,collision);
        tower.house.arcadeLettering=arcadeLettering;
    }
    const ioan = calarasi && ioanPiataPlan(bRecs);
    if (ioan) {
        const m=cellOf(...ioan.base.c).solid;
        wallTris += drawIoanPiata(ioan,m,collision);
        const start=m.ic, gate=drawIoanCourt(m,ioan,undefined,onRibbon);
        if (gate) propColl.push(gate);
        wallTris += (m.ic-start)/3;
    }
    const scaune = calarasi && scauneDrivePlan(bRecs);
    if (scaune) {
        const [x,z] = scaune.base.c;
        wallTris += drawScauneDrive(scaune,cellOf(x,z).solid,collision);
    }
    if (calarasi) linkCovrigi(bRecs,data,str);
    if (calarasi && onRibbon) {
        wallTris += rieberGates(bRecs,cellOf,propColl,obbPoly,onRibbon);
        const market = actualMarketPlan(bRecs,onRibbon);
        if (market) {
            const c = cellOf(...market.c);
            wallTris += drawActualMarket(c.solid,market,(name,x,z,angle,w,h,y,bg,fg)=>{
                const label = signs.get(name,bg,fg,null,false,true);
                if (label) addSignQuad(c,x,z,angle,1,w,h,y,label,0);
            });
            // The photographed addition occupies the space between two ways.
            // Keep the shop and low threshold separate from both OSM volumes.
            for (const [poly,h] of [[market.ring,4.18],[market.steps,.5]]) {
                const [x,z]=[0,1].map(i=>poly.reduce((s,p)=>s+p[i],0)/poly.length);
                const hw=Math.max(...poly.map(p=>Math.abs(x-p[0]))),hd=Math.max(...poly.map(p=>Math.abs(z-p[1])));
                collision.push({x,z,hw,hd,r:Math.hypot(hw,hd),poly,angle:0,minH:0,h,estimated:true});
            }
        }
    }
    const rails = calarasi && ctx.group && districtRails(ctx.group, bRecs, collision);
    if (rails) wallTris += rails.triangles;
    const yards = calarasi && calarasiYards(bRecs,data,onRibbon);
    const popa = calarasi && popaSoareRoof(bRecs);
    if (calarasi) calarasiFence(bRecs,cellOf,propColl,obbPoly,onRibbon);
    const burns=city.id==='bucharest' && alexandrescuSite(bRecs,data,distId,polyOnRibbon);
    if(burns)wallTris+=drawAlexandrescuSite(cellOf(...burns.c).solid,burns,collision);
    for (const b of bRecs) {
        if (burns && burns.replaced.has(b)) continue;
        if (b.skip || tower && tower.members.has(b) || ioan && ioan.members.has(b) || scaune && scaune.members.has(b) || rails && rails.records.has(b)) continue;
        const c = cellOf(b.c[0], b.c[1]);
        const mb = c.solid;
        if(distId==='floreasca' && b.sourceId==='w39348475' && !WALL_TONES[b.sourceId] && b.poiSign==null &&
            pinulAlbPlot(mb,b,data.buildingSourceTags?.[b.sourceId]))continue;
        if ((distId==='romana'||distId==='floreasca') &&
            (b.sourceId==='w1100942488'||b.sourceId==='w1100942487')) {
            const count=emitChileHomes(b,c,collision,WALL_TONES[b.sourceId],data.buildingSourceTags?.[b.sourceId]);
            if (count) { wallTris+=count; continue; }
        }
        if ((distId==='romana'||distId==='floreasca') &&
            (b.sourceId==='w1449310924'||b.sourceId==='w1449310925'||b.sourceId==='w1449310926')) {
            const count=emitAlexandrescuCourt(b,c,collision,WALL_TONES[b.sourceId],data.buildingSourceTags?.[b.sourceId]);
            if (count) { wallTris+=count; continue; }
        }
        if (distId==='romana' && b.sourceId==='w437256701') {
            const count=emitPatrichiVillas(b,c,collision,WALL_TONES[b.sourceId],data.buildingSourceTags?.[b.sourceId]);
            if (count) { wallTris+=count; continue; }
        }
        if (b.choralTemple) {
            const start=mb.ic;
            drawChoralTemple(mb,b.choralTemple);
            const steps=choralApron(mb,b.choralTemple,()=>.082,ctx.treeClear,onRibbon);
            wallTris+=(mb.ic-start)/3;
            for(const [poly,h] of [[b.ring,b.h],[steps,1.05]]){
                const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
                const hw=(Math.max(...xs)-Math.min(...xs))*.5,hd=(Math.max(...zs)-Math.min(...zs))*.5;
                collision.push({x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),angle:0,
                    poly,holes:[],minH:0,h,y0:0,y1:h,sourceId:b.sourceId,estimated:true});
            }
            continue;
        }
        if (b.coposuDrum) {
            const start=mb.ic;
            b.coposuLabels=drawCoposu(mb,b.ring,b.holes,b.coposuDrum,b.coposuCrown);
            wallTris+=(mb.ic-start)/3;
            for(const [poly,holes,minH,h,sourceId] of [[b.ring,b.holes,0,13,b.sourceId],[b.coposuDrum,[],13,15.2,'w658450454']]) {
                const hw=(b.x1-b.x0)*.5,hd=(b.z1-b.z0)*.5;
                collision.push({x:b.x0+hw,z:b.z0+hd,hw,hd,r:Math.hypot(hw,hd),angle:0,
                    poly,holes,minH,h,y0:minH,y1:h,sourceId,estimated:true});
            }
            continue;
        }
        if (b.replacedBy==='somoiog-site') {
            wallTris+=emitSomoiogSite(b,c.detail,collision);
            continue;
        }
        if (b.avenueCourt) {
            wallTris += emitAvenueCourt(b,mb,collision,WALL_TONES,TILE.glass,c.roof);
            continue;
        }
        if (yards && yards.has(b)) {
            const start = mb.ic;
            emitCalarasiYard(b,yards.get(b),mb,collision,obbPoly);
            wallTris += (mb.ic-start)/3;
            continue;
        }
        if (distId === 'pipera' && city.id === 'bucharest' && b.reviewedHeight) {
            const start = mb.ic;
            if (emitPiperaStand(b, c, collision, obbPoly) || emitPiperaClub(b, c, collision, obbPoly)) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (distId === 'grozavesti' && b.sourceId === 'w803126217') {
            const start = mb.ic;
            if (emitBasarabWash(b, mb, collision, obbPoly, ctx.treeClear)) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (calarasi && b.sourceId === 'w236368849') {
            const start = mb.ic;
            if (emitCalarasiEntrance(b, mb, collision, obbPoly)) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (distId === 'otopeni' && (b.sourceId==='w545777374' || b.sourceId==='w1506649801' || b.sourceId==='w1097438890' || b.sourceId==='w545777384')) {
            const start = mb.ic;
            emitDn1Screen(b,mb,c.detail,ctx);
            wallTris += (mb.ic-start)/3;
        }
        if (distId === 'otopeni' && b.sourceId === 'w413830324') {
            const start = mb.ic;
            if (emitOtopeniFrame(b, mb, collision, obbPoly, c.detail)) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (distId === 'seatac' && city.id === 'seattle' && b.sourceId === 'w1167169467') {
            const start = mb.ic;
            if (emitConcourseA3(b, c, collision, data.buildingSourceTags?.[b.sourceId], WALL_TONES[b.sourceId])) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (distId === 'seatac' && city.id === 'seattle' && b.sourceId === 'w1166103696') {
            const start = mb.ic;
            if (emitConcourseBStairs(b, c, collision, data.buildingSourceTags?.[b.sourceId])) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (distId === 'seatac' && city.id === 'seattle' && b.sourceId === 'r5186200') {
            const start = mb.ic;
            if (emitHilton(b, c, collision, WALL_TONES[b.sourceId], (x,z,angle)=>{
                const title = signs?.get('Hilton','#e7d4bc','#303941');
                if (title) addSignQuad(c,x,z,angle,1,6.8,2.1,14.02,title,0);
            })) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (distId === 'seatac' && city.id === 'seattle' && b.sourceId === 'w246328436') {
            const start = mb.ic;
            if (emitSkybridgeHotel(b, c, collision, WALL_TONES[b.sourceId], TILE.glass)) {
                wallTris += (mb.ic-start)/3;
                continue;
            }
        }
        if (b.aircraft) {
            const body = aircraftBody(b.ring, b.h);
            if (!body) continue;
            const col = rgb(b.colour || '#8b9390'), dark = shadeRgb(col, .7), ring = b.ring;
            const {pts,tris} = triangulate(ring,b.holes);
            if (tris.length) c.roof.flatPoly(pts,tris,body.wingTopM,col,.1,-1);
            for (const tri of tris) mb.face3(...tri.map(i=>[pts[i][0],body.wingBaseM,pts[i][1]]),dark,[0,-1,0]);
            for(let i=0;i<ring.length;i++){const a=ring[i],p=ring[(i+1)%ring.length],L=Math.hypot(p[0]-a[0],p[1]-a[1]);if(L>.01)mb.wall(a[0],a[1],p[0],p[1],body.wingBaseM,body.wingTopM,(p[1]-a[1])/L,-(p[0]-a[0])/L,col);}
            for(const f of body.faces)mb.face3(...f,col);
            c.detail.face3(...body.tail,col);c.detail.face3(...body.tail.slice().reverse(),dark);
            const box={x:b.c[0],z:b.c[1],r:Math.max(...ring.map(p=>Math.hypot(p[0]-b.c[0],p[1]-b.c[1]))),sourceId:data.buildingIds?.[b.i],aircraft:true,estimated:true,angle:0};
            collision.push({...box,poly:ring,holes:b.holes,minH:body.wingBaseM,h:body.wingTopM,y1:body.wingTopM});
            collision.push({...box,poly:body.footprint,holes:[],minH:body.bodyBaseM,h:body.bodyTopM,y1:body.bodyTopM});
            collision.push({...box,poly:body.tailFootprint,holes:[],minH:b.h*.48,h:b.h,y1:b.h});
            for(const [x,z] of body.gear){mb.box(x,.13,z,.22,Math.max(.05,body.bodyBaseM-.13),.18,0,dark);propColl.push({x,z,r:.16,hw:.11,hd:.09,angle:0,poly:null,h:body.bodyBaseM,prop:true,kind:'aircraft-gear',sourceId:box.sourceId,estimated:true});}
            continue;
        }
        if (b.boardingRamp && b.boardingRamp === b.ring && !b.assembly && !b.passageSolids && !b.overlapCut) {
            const start = mb.ic;
            emitBoardingRamp(b, c, collision, b.sourceColour || WALL_TONES[b.sourceId] || b.colour || '#8fa9a1', signs, addSignQuad, TILE.glass);
            wallTris += (mb.ic - start) / 3;
            continue;
        }
        if (b.canopy?.boardingWalkway) emitBoardingWalkway(b, mb, propColl, obbPoly);
        if (b.canopy?.pergola) {
            const start = mb.ic;
            emitBellevuePergola(b, mb, Y.side, ctx);
            wallTris += (mb.ic-start)/3;
            continue;
        }
        if (b.canopy) {
            // Explicitly reviewed open roof: preserve its full mapped plan and its vertical collision band.
            // Dimension/support provenance stays in data.buildingCanopies; estimates are not OSM clearance tags.
            const ring = b.ring, roofCol = rgb(b.roofColour || '#a7a8a2');
            // (r3) a fuel canopy's brand: the source POI on it, else the canopy review row's OSM brand; look per station (fuel-look.js)
            const fuelPoi = data.pois.find(r => r[6] === b.i && data.poiKinds[r[0]] === 'fuel' && (str(r[4]) || str(r[3]))), fuelText = fuelPoi ? (str(fuelPoi[4]) || str(fuelPoi[3])) : (b.canopy.brand || (fuelStationRow(city.id + '-' + distId, data.buildingIds?.[b.i])?.brand) || ''); // (r3-look-3: a reviewed canopy row names the brand of an untagged canopy)
            const fuelLk = fuelText ? fuelLookFor(fuelText, fuelStationRow(city.id + '-' + distId, data.buildingIds?.[b.i])) : null;
            // The open terrace east of the veterinary shop has a green edge and a dark frame.
            // See route-profiles.md, Pipera. Keep its mapped roof colour and clear opening.
            const terrace = distId === 'pipera' && b.sourceId === 'w1284446115';
            const sideCol = rgb(fuelLk?.soffit || (terrace ? '#493c32' : '#d6d5ce'));
            const canopy = canopyGeometry(b, triangulate), sourceRoof = canopy.native;
            const canopyAudit = roofProfileAudit.canopies ||= { native: [], legacyFlat: [] };
            canopyAudit[sourceRoof ? 'native' : 'legacyFlat'].push({ sourceId: data.buildingIds?.[b.i] || b.i, shape: sourceRoof ? b.roofProfile.shape : 'flat', totalM: b.h, eavesM: canopy.eavesM, minimumM: b.minH });
            const cached = sourceRoof && data.buildingRoofSurfaces?.[b.i];
            const valid = cached?.sources?.every(s => { const source = bRecs[s.i]; return source && !source.skip && roofSignatureMatch(source)(s.signature); });
            if (cached) { if (valid) roofProfileAudit.surfacesApplied++; else roofProfileAudit.surfacesRejected.push(data.buildingIds?.[b.i] || b.i); }
            const unpack = face => data.buildingRoofGeometryPoints ? face.map(i => data.buildingRoofGeometryPoints[i]) : face;
            if (sourceRoof) for (const face of valid ? cached.faces.map(unpack) : canopy.roofFaces) c.roof.face3(...face, roofCol, [0, 1, 0]);
            else c.roof.flatPoly(canopy.triangulation.pts, canopy.triangulation.tris, b.h, roofCol, .1, -1);
            for (const face of canopy.underside) mb.face3(...face, sideCol, [0, -1, 0]);
            // (fidelity pass 2026-11-12, Pipera Petrom w241976323 / Lukoil w547396767) a mapped fuel canopy with an OSM brand has its
            // fascia in the brand's colours and the brand name on its two longest faces; no pumps / pylon are guessed
            const fuelBrand = fuelLk ? fuelLk.sign : fuelText ? brandStyle(fuelText) : null;
            const fasciaCol = fuelLk ? rgb(fuelLk.fascia) : fuelBrand ? rgb(fuelBrand[0]) : terrace ? rgb('#24423e') : sideCol;
            if (b.canopy.valet) valetDetails(b, canopy.walls, c, signs, addSignQuad);
            else for (const wall of canopy.walls) for (const q of fasciaQuads(wall, fuelLk)) mb.face4(...q.v, q.col ? rgb(q.col) : fasciaCol, wall.normal);
            if (fuelBrand && canopy.eavesM - b.minH >= 0.3) {
                const fs = signs.get((fuelLk?.text || fuelText).slice(0, 18), fuelBrand[0], fuelBrand[1], fuelBrand[2]), sh = Math.min(0.75, (canopy.eavesM - b.minH) * 0.84);
                if (fs) for (const wall of canopy.walls.map(wl => ({ wl, L: Math.hypot(wl.vertices[1][0] - wl.vertices[0][0], wl.vertices[1][2] - wl.vertices[0][2]) })).sort((p, q) => q.L - p.L).slice(0, 2)) {
                    const [p0, p1] = wall.wl.vertices, n = wall.wl.normal, sw = Math.min(wall.L * 0.8, sh * fs.aspect);
                    (b.brandBoardFaces ||= []).push({ nx: n[0], nz: n[2] }); // (the POI pass adds no second board on these faces)
                    addSignQuad(c, (p0[0] + p1[0]) / 2 + n[0] * 0.03, (p0[2] + p1[2]) / 2 + n[2] * 0.03, Math.atan2(n[0], n[2]), 1, sw, sw / fs.aspect, b.minH + (canopy.eavesM - b.minH - sw / fs.aspect) / 2, fs, 0.02);
                }
            }
            if (valid) for (const wall of cached.walls) mb.face3(...unpack(wall.vertices), sideCol, wall.normal);
            else if (sourceRoof) for (const [i, wall] of sourceRoof.walls.entries()) mb.face4(...wall, sideCol, sourceRoof.wallNormals[i]);
            // Structural supports are an explicit authoring estimate, placed only where their complete square is clear.
            const width = b.canopy.supportWidthM || 0.35, supports = [];
            const postPlan = b.canopy.valet ? valetPosts() : b.canopy.posts ??
                (distId === 'pipera' && city.id === 'bucharest' ? pitchPosts(b) : undefined);
            if (b.canopy.estimateSupports) for (const p of postPlan || ring) {
                let [x,z] = p;
                if (!postPlan) {
                    const dx = b.c[0] - x, dz = b.c[1] - z, L = Math.hypot(dx, dz); if (L < 1.2) continue;
                    x += dx / L; z += dz / L;
                }
                if (supports.some(q => Math.hypot(q[0] - x, q[1] - z) < 3)) continue;
                const fp = obbPoly({ x, z, hw: width / 2, hd: width / 2, angle: 0 });
                if (!fp.every(q => pointInPolygon(q[0], q[1], ring) && !b.holes.some(h => pointInPolygon(q[0], q[1], h))) || polyOnRibbon(fp)) continue;
                let blocked = false;
                bGrid.each(x - width, z - width, x + width, z + width, o => { if (o !== b && !o.skip && (fp.some(q => pointInPolygon(q[0], q[1], o.ring)) || o.ring.some(q => pointInPolygon(q[0], q[1], fp)) || polysCross(fp, o.ring))) blocked = true; });
                if (blocked) continue;
                const base = b.canopy.carport ? Y.parking : Y.side;
                const postColour = fuelLk?.column || (terrace ? '#3d3029' : b.canopy.carport ? '#e5e5dc' : '#b8b9b4');
                mb.box(x, base, z, width, Math.max(0.01, b.minH - base), width, 0, rgb(postColour));
                propColl.push({ x, z, r: width * Math.SQRT1_2, hw: width / 2, hd: width / 2, angle: 0, poly: fp, h: b.minH, prop: true, kind: 'canopy-support', sourceId: data.buildingIds?.[b.i], estimated: true });
                supports.push([x, z]);
            }
            b.canopySupports = supports.length;
            if (distId === 'pipera' && city.id === 'bucharest' && sourceRoof)
                dressPitchRoof(b, c, sourceRoof.heightAt);
            if (b.canopy.carport) {
                const { x0,x1,z0,pitch } = b.canopy.carport;
                const y = Y.parking+.018, paint = rgb('#bbb9ab');
                mb.flatPoly(canopy.triangulation.pts, canopy.triangulation.tris, y, rgb('#44454a'), .1, -1);
                for (let j=0; j<=10; j++) {
                    const z = z0+j*pitch, h = y+.016;
                    mb.face4([x0+.16,h,z-.04],[x0+.16,h,z+.04],[x1-.3,h,z+.04],[x1-.3,h,z-.04],paint,[0,1,0]);
                }
            }
            if (b.canopy.valet) valetOffice(b, mb, Y.side, obbPoly, polyOnRibbon, propColl);
            if (b.canopy.idm) emitIdmPlatform(b, mb, c, signs, addSignQuad);
            collision.push({ x: b.c[0], z: b.c[1], r: Math.max(...ring.map(p => Math.hypot(p[0] - b.c[0], p[1] - b.c[1]))), poly: ring, holes: b.holes, sourceId: data.buildingIds?.[b.i], minH: b.minH, h: b.h, ...(sourceRoof ? { y0: b.minH, y1: b.h, roofHeightAt: sourceRoof.heightAt } : {}), angle: 0, hw: (b.x1 - b.x0) / 2, hd: (b.z1 - b.z0) / 2, canopy: true });
            continue;
        }
        const surface = b.sourceSurface || b.assemblySurface;
        const seedI = b.overlapCut ? b.derivedFrom : b.i; // (the pieces of a cut building keep its one colour and style)
        const brng = makeRng(seedI * 7919 + 13);
        const carParkOutline = carParkOutlines.length ? carParkOutlines.find(o => o.i === (b.derivedFrom ?? b.i)) || carParkOutlines.find(o => o.skip && b.c[0] >= o.x0 && b.c[0] <= o.x1 && b.c[1] >= o.z0 && b.c[1] <= o.z1 && pointInPolygon(b.c[0], b.c[1], o.ring)) : null;
        const carPark = carParkOutline ? carParkOf(data.buildingIds?.[carParkOutline.i], data.buildingSourceTags) : null; // (fidelity pass r2) open parking decks: car-parks.js
        const AR = !carPark && !b.roofProfile && !b.assembly && !b.sourceSurface && !b.holes.length && !b.passages?.length && b.arch && ARCH ? ARCH.emit(b, c, makeRng(seedI * 7919 + 17)) : null; // archetype roofs do not yet support courtyards
        // (2026-11-08) Bucharest villas keep the interwar facade tiles but the villa quarter's warmer plasters (cream, ochre,
        // pale yellow, salmon, off-white, sage — Floreasca / Dorobanți), not the interwar blocks' greys
        const pal = (b.villa && VILLA_PAL) || palette[b.style] || palette.plain;
        const sourceId = data.buildingIds?.[b.derivedFrom ?? b.i], tags = data.buildingSourceTags?.[sourceId];
        const eastPlatform = sourceId==='w1166302497' && distId==='seatac' && city.id==='seattle' && b.style==='plain' &&
            b.roof==='flat' && b.h<4 && !b.minH && !b.assembly && !b.overlapCut && !(b.flags & 1);
        const coolingBase = eastPlatform || (distId==='seatac' && (sourceId==='w1166302499' || sourceId==='w1166302498'));
        const memorial = b.seatacMemorial && memorialRoof(b);
        const mausoleum = b.mausoleum === b.ring && !surface && !b.assembly && !b.passages?.length;
        let modelledEntry = coolingBase && !b.minH && !(b.flags & 1), officeWalls = false, modelledEaves = false;
        const courtyard = calarasi && (sourceId === 'w1173271586' || sourceId === 'w1072534890' || sourceId === 'w245117553');
        const local = city.id === 'bucharest' && !carPark && !AR ? bucharestFacade(distId, sourceId, b, tags) : null;
        // Keep the same four RNG draws for every building, including fixed finishes. Bay widths, balconies and
        // roof details later in this stream must not change when a facade is researched.
        const palPick = rgb(pal[Math.floor(brng() * pal.length)]);
        // The same façade can appear as more than one ring or district copy.
        // Apply the recorded tone before any random palette or glass fallback.
        // Partial observations never provide a whole-building finish.
        const southBand = sourceId==='w39348395' || sourceId==='w39348394' || sourceId==='w39349690';
        const localTone = southBand || antonacheLocalTone(sourceId) || protopopescuSite(sourceId) ||
            sourceId==='w39348955' || sourceId==='w1453379409' || lahovariTone(sourceId) ||
            sourceId==='w162494226' || sourceId==='w162494263' ||
            sourceId==='w1176895996' || sourceId==='w1176895997' ||
            sourceId==='w787816882' || sourceId==='w647568722' || sourceId==='w1035290129';
        const fixedColour = b.sourceColour || (!localTone && sourceId!=='w256329810' && sourceId!=='w39348926' && sourceId!=='w437256701' && sourceId!=='w1449310924' && WALL_TONES[sourceId]) || (b.reviewedColour && b.colour) || local?.colour;
        let wallCol = palPick;
        if (fixedColour) wallCol = rgb(fixedColour);
        else if (b.colour && (b.style !== 'glass' || b.reviewedColour)) {
            const tc = rgb(b.colour), mx = Math.max(...tc), mn = Math.min(...tc), sat = mx ? (mx - mn) / mx : 0;
            // (fidelity pass, Hanul lui Manuc: OSM building:colour=white came out ochre) a literal source colour tag is not a
            // research estimate: it wins outright wherever the raw source tags are retained (data.buildingSourceTags)
            const literalColour = !!b.reviewedColour || !!tags?.['building:colour'];
            wallCol = literalColour || sat > 0.3 || mx < 120 ? tc : mixRgb(tc, palPick, 0.85); // (research estimates: tone only)
        }
        const j = 0.9 + brng() * 0.16, w = (brng() - 0.5) * 0.08;
        if (!fixedColour) { // per-building hue / value jitter on estimates only
            wallCol = [clamp(Math.round(wallCol[0] * j * (1 + w)), 0, 255), clamp(Math.round(wallCol[1] * j), 0, 255), clamp(Math.round(wallCol[2] * j * (1 - w)), 0, 255)];
            if (b.style !== 'glass') { const l = (wallCol[0] + wallCol[1] + wallCol[2]) / 3, k = 1.35; wallCol = wallCol.map(v => clamp(Math.round(l + (v - l) * k), 0, 255)); } // (AgX desaturates pale plasters)
        }
        if (b.cv && !fixedColour) wallCol = shadeRgb(rgb('#f4f1ea'), 1);
        if (calarasi && !fixedColour && !tags?.['building:colour'] && b.minH===2.7) {
            const fascia = uniriiCanopyFascia(b);
            if (fascia) wallCol = rgb(fascia);
        }
        // A dark source colour alone is not evidence of glass.
        const lum = (0.2126 * wallCol[0] + 0.7152 * wallCol[1] + 0.0722 * wallCol[2]) / 255;
        let darkGlass = false;
        if (!fixedColour && lum < 0.05) { wallCol = lum > 0.004 ? shadeRgb(wallCol, 0.07 / lum) : [17, 19, 22]; darkGlass = true; }
        const variant = brng() < 0.5 ? 8 : 0;
        const partialGlass = sourceId==='w245414382' && !b.material;
        const finish = local?.finish || (carPark || AR || partialGlass ? 0 : materialFinish(b, sourceId, city.id));
        let baseTile = local?.tile ?? ((darkGlass ? TILE.glass : (TILE[b.style] ?? 7)) + variant);
        // An estimated curtain wall has no opaque pixels on which to show a
        // mapped solid finish. Use the regular window grid for that case only.
        if (finish === 13 || finish === 14 || finish === 17 || finish === 18) {
            baseTile = TILE.glass + variant;
        } else if (finish >= 6) {
            if (baseTile % 8 === TILE.glass) baseTile = TILE.bloc + variant;
            // Small mapped solid components (such as Unirii's metal piers)
            // have neither usable rooms nor a source floor count.
            if (baseTile === 15 || (b.area < 4 && !b.levels && !(b.flags & 1))) baseTile = TILE.plain;
        }
        // Keep the existing vertex format: low four bits select the atlas cell, upper bits its trim treatment.
        const tile = baseTile + finish * 16;
        let floorH = b.style === 'bloc' ? 2.9 : b.style === 'glass' ? 3.6 : b.style === 'eclectic' || b.style === 'church' ? 3.7 : 3.2;
        if (b.levels > 0 && b.style !== 'church') floorH = clamp(((b.roofProfile?.eavesM ?? b.h) - Math.max(0, b.minH)) / b.levels, 2.6, 5.5); // real floor count from building:levels
        const bayW = (b.style === 'glass' ? 2.4 : b.style === 'house' ? 3.6 : 3.3) * (0.88 + brng() * 0.24);
        const ring = b.ring;
        const ccw = signedArea(ring) > 0; // counter-clockwise (x right, z up) → outward normal = (dz, -dx)
        const h = b.roofProfile?.eavesM ?? b.h, y0 = b.minH > 0 ? b.minH : Math.min(0.18, h);
        // (after round 6) whole storeys: the wall holds an integer number of window rows, so the top row is never sliced
        // by the eaves / roof line. Church facades use the same atlas and need whole rows too.
        if (h - y0 > 2) { const n = Math.max(1, Math.round((h - y0) / floorH)); floorH = (h - y0) / n; }
        const front = b.reviewedHeight && !AR && !carPark && city.id === 'bucharest' ? fitRouteFront(b, ccw, h) : -1;
        const garibaldi = distId === 'floreasca' && !AR && !carPark && garibaldiHouse(b);
        const barbu = distId === 'floreasca' && !AR && !surface && !carPark && barbuFront(b);
        const grozEntrance = distId === 'grozavesti' && !AR && !carPark && grozavestiEntrance(b);
        const grozFront = distId === 'grozavesti' && !AR && !carPark && grozavestiFront(b);
        const shop = (b.flags & 1) && b.minH <= 0 && (h > 6 || (front >= 0 && b.gfh && b.levels > 1)) &&
            !carPark && b.style !== 'church' && !b.reviewedNoShopfront && !b.covrigiUnit;
        const shopTile = TILE.shop, displayId = display.get(b.i) ?? shopDisplayId(b.name);
        const mosilor = calarasi && !shop && !AR && !carPark && !b.minH && !b.passages?.length &&
            !b.holes?.length && !b.overlapCut && yardFront(b.sourceId,ring,b.h,true);
        const fitYard = mosilor && yardFitsWalls(mosilor,surface?.walls,y0,h,0);
        const grozTenants = grozFront==='shop' ? apacaTenants(b,data,displayId) : displayId;
        if (display.has(b.i) && !AR && !carPark && baseTile % 8 === TILE.interwar)
            shops.windows.set(b, { bayW, tile: baseTile });
        for (const a of AR?.shops || []) shops.wall(b, a.k, a.nx, a.nz, a.y, a.h, a.s0, a.tile, a.lo, a.hi, displayId, true);
        if (shop && !b.shopFaces) b.shopFaces = streetFacing(b, signedArea(b.ring) > 0); // (district worlds: shopfronts on the street faces only)
        const cinemaFace=cinema && cinema.has(b);
        const veronaFace=verona && verona.members.has(b);
        if(cinemaFace && shop && sourceId==='w781198789')b.shopFaces[12]=false;
        if (shop && b.shopFaces && b.shopFaceAt) { // (building-review row `shopFaceAt`: the reviewed shop opens on the face nearest its OSM node only; r3-look-12)
            const p = city.proj(b.shopFaceAt[0], b.shopFaceAt[1]); let kBest = -1, dBest = Infinity;
            for (let k = 0; k < b.ring.length; k++) { const a = b.ring[k], q = b.ring[(k + 1) % b.ring.length], dd = distPointSeg(p.x, p.z, a[0], a[1], q[0], q[1]).d; if (dd < dBest) { dBest = dd; kBest = k; } }
            b.shopFaces = b.shopFaces.map((v, k) => !!v && k === kBest);
        }
        if ((sourceId === 'w319776848' || sourceId === 'w583614938') && b.reviewedHeight) b.gfh = 3.15;
        if(sourceId==='w1229725857' && distId==='romana' && shop && !surface && !AR) {
            const start=mb.ic;
            const ground=golescuFront(b,mb,y0,wallCol);
            if(ground){
                b.gfh=ground;
                wallTris+=(mb.ic-start)/3;
                modelledEaves=officeWalls=true;
            }
        }
        const yShop = y0 + (b.gfh || 4.2);
        // Retain the shop layout, display, lighting and sign assignment on the ground floor.
        const baia = calarasi && shop && !surface && !AR && !b.holes?.length && !b.passages?.length &&
            !b.overlapCut && !b.minH && (b.gfh||4.2)===4.2 && baiaFront(sourceId,ring,b.h,h,null,0,true);
        if(baia){
            const start=mb.ic;
            emitBaia(mb,baia,ring,0,yShop,wallCol);
            wallTris+=(mb.ic-start)/3;
            modelledEaves=officeWalls=true;
        }
        const pitched = b.roof === 'gabled' || b.roof === 'pyramid';
        let wallTop = h;
        // (2026-11-08, owner: "this building still has weird windows at the roof") the facade tile repeats one window row per
        // storey from the top of the shopfront: the storeys above a shop must also be whole, or the last row is sliced by the roof
        if (shop && b.style !== 'church' && h - yShop > 2) { const n = Math.max(1, Math.round((h - yShop) / floorH)); floorH = (h - yShop) / n; }
        let perim = 0, builtRoof = null;
        const enescu = distId==='romana' && !surface && !AR && !carPark && fixedColour && enescuPlan(b);
        const yard = calarasi && (sourceId === 'w221865774' || sourceId === 'w162494335');
        const join = calarasi && joinedCorners[sourceId];
        const lane = calarasi && laneHouses[sourceId];
        const sharedHip = popa && popa.get(b);
        // Shared outlines retain each roof in both packs along Căderea Bastiliei.
        if ((distId === 'romana' || distId === 'floreasca') && b.reviewedHeight && !surface && !AR && !carPark) {
            const start = mb.ic;
            builtRoof = emitRomanaRoofs(b, mb, c.detail, wallCol, shop ? yShop : 0);
            if (builtRoof) {
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic - start) / 3;
                if (shop) wallTop = yShop;
            }
        }
        if (distId==='floreasca' && fixedColour && b.reviewedHeight && !surface && !AR && !carPark && !shop && !builtRoof) {
            const start=mb.ic;
            builtRoof=zamfir(b,mb,wallCol,y0);
            if (builtRoof) {
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        if (distId==='floreasca' && fixedColour && !surface && !AR && !carPark && !shop && !builtRoof) {
            const start=mb.ic;
            builtRoof=sourceId==='w422575442' ? pucciniHouse(mb,b,wallCol,y0) : andreescuHouse(mb,b,wallCol,y0);
            if (builtRoof) {
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        if (distId==='floreasca' && !surface && !AR && !carPark && !builtRoof && WALL_TONES[sourceId]) {
            const start=mb.ic;
            builtRoof=!shop && protopopescuSite(sourceId) ? protopopescuHouse(mb,b,WALL_TONES[sourceId],y0)
                : !shop && (sourceId==='w1499433869'||sourceId==='w39348955'||sourceId==='w159308369')
                ? chopinHouse(mb,b,WALL_TONES[sourceId],y0,tags)
                : antonacheHouse(mb,b,wallCol,WALL_TONES[sourceId],y0,shop?yShop:0);
            if(builtRoof) {
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
                if(shop)wallTop=yShop;
            }
        }
        if(veronaFace && !builtRoof){
            const start=mb.ic;
            builtRoof=veronaRoof(mb,b,WALL_TONES[sourceId],wallCol);
            if(builtRoof){
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        const retainedShops = builtRoof && shop;
        let modelledSign = false;
        if (distId === 'pipera' && (sourceId === 'w542333646' || sourceId === 'w1284446116' || sourceId === 'w176791387') &&
            fixedColour && !AR && !carPark && !shop && !surface) {
            const start = mb.ic;
            builtRoof = emitAviatieiFront(b,mb,c.detail,wallCol,(name,x,z,angle,w,y,rise,bg)=>{
                if (b.poiSign!=null && name!=='PET-SHOP') {
                    b.aviatieiPlaque={x,z,nx:Math.sin(angle),nz:Math.cos(angle),width:w,height:rise,centreY:y,lettering:name,bg};
                    return;
                }
                const label=signs.get(name,bg,'#ffffff',null,false,true);
                if (label) addSignQuad(c,x,z,angle,1,w,rise,y,label,0);
            });
            if (builtRoof) {
                modelledSign = modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic-start)/3;
            }
        }
        if (calarasi && b.reviewedHeight && fixedColour && !AR && !carPark && !shop && !builtRoof) {
            const start=mb.ic;
            builtRoof=(!surface && (burgheleaHouse(b,mb,wallCol,y0) || romulusHouse(b,mb,wallCol,y0) || stefanVilla(b,mb,wallCol,y0))) ||
                emitUniriiEast(b,mb,c.detail,bRecs,wallCol);
            if (builtRoof) {
                if (builtRoof.plaque) b.covrigiPlaque=builtRoof.plaque;
                modelledEntry = officeWalls = modelledEaves = modelledSign = true;
                wallTris += (mb.ic-start)/3;
            }
        }
        if (calarasi && !AR && !carPark && !shop && !builtRoof &&
            (sourceId==='w1576034831' || sourceId==='w256329810')) {
            const start=mb.ic;
            builtRoof=sourceId==='w1576034831' ? emitMirceaSite(b,mb,c.detail,tags) :
                emitPopaReturn(b,mb,c.detail,wallCol,WALL_TONES[sourceId],tile,tags);
            if(builtRoof){
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        if(distId==='unirii' && sourceId==='w787816882' && !shop && !surface && !AR && !carPark && !builtRoof) {
            const start=mb.ic;
            builtRoof=emitExotique(b,mb,c.detail,WALL_TONES[sourceId]);
            if(builtRoof){
                b.exotiquePlaque=builtRoof.plaque;
                b.reviewedNoShopfront=true;
                shops.windows.delete(b);
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        // Fetițelor 11 has an inventory height but no visible paint. Behind
        // no. 17 the roof is visible but the existing height remains an estimate.
        const mosilorCorner = calarasi && (sourceId==='w162456253' || sourceId==='w1173133013' ||
            sourceId==='w1173133012' || sourceId==='w187078739');
        if (calarasi && (b.reviewedHeight || mosilorCorner || sourceId==='w230196591' || sourceId==='w1480407699' || sourceId==='w263459435') &&
            (fixedColour || sourceId==='w1480407697') && !AR && !carPark && !shop && !builtRoof &&
            (!surface || mosilorCorner || sourceId==='w1480407691' || sourceId==='w1480407692' || sourceId==='w263459432' || sourceId==='w263459435')) {
            const start = mb.ic;
            builtRoof = emitUniriiStreetFront(b,mb,c.detail,wallCol,bRecs,collision);
            if (builtRoof) {
                if (sourceId==='w263459432') robescuYard(b,mb,collision,onRibbon,c.detail);
                if (sourceId==='w245117604') constantinescuGate(b,bRecs,mb,collision,onRibbon,ctx.treeClear);
                if (mosilorCorner) for (const {x,z,y,angle,label,width,height,bg,fg} of builtRoof.lettering || []) {
                    const lettering=signs.get(label,bg,fg,null,false,true);
                    if (lettering) addSignQuad(c,x,z,angle,1,Math.min(width,lettering.aspect*height),height,y,lettering,0);
                }
                if (builtRoof.guestPlaque && b.poiSign!=null) b.guestPlaque=builtRoof.guestPlaque;
                if (builtRoof.plaque && b.name && (b.flags & 2) && b.poiSign==null) {
                    const {x,z,angle,y}=builtRoof.plaque;
                    const plaque=signs.get(b.name,'#24303b','#ffffff',null,false,true);
                    if (plaque) {
                        addSignQuad(c,x,z,angle,1,Math.min(1.12,plaque.aspect*.195),.195,y,plaque,.116);
                        modelledSign=true;
                    }
                }
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic-start)/3;
            }
        }
        if (distId === 'unirii' && sourceId === 'w309155252' && fixedColour && !surface && !AR && !carPark && !shop) {
            const start = mb.ic;
            builtRoof = emitLucaciu49(b,mb,wallCol);
            if (builtRoof) {
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic-start)/3;
            }
        }
        if (distId === 'grozavesti' && sourceId === 'w1097527674' && !surface && !AR && !carPark && !display.get(b.i)) {
            const start = mb.ic;
            builtRoof = emitLuther(b,bRecs,mb,wallCol);
            if (builtRoof) {
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic-start)/3;
            }
        }
        if (b.squareFacade || b.keyCenter || b.bravern) {
            const start = mb.ic;
            builtRoof = b.bravern ? emitBravern(b,mb) :
                b.keyCenter ? emitKeyCenter(b,mb,wallCol) : emitWashingtonSquare(b,mb,wallCol);
            modelledEntry = officeWalls = modelledEaves = true;
            wallTris += (mb.ic - start) / 3;
        }
        if (distId === 'bellevue' && sourceId === 'w210294281' && !surface && !AR && !carPark && !shop) {
            const start = mb.ic;
            builtRoof = emitSymetra(b,bRecs,mb,wallCol,(x,z,angle)=>{
                const title = signs.get('Symetra','#364e60','#f8fbfa');
                if (title) addSignQuad(c,x,z,angle,1,11.2,2.8,93.1,title,.08);
            });
            if (builtRoof) {
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic - start) / 3;
            }
        }
        if (distId==='grozavesti' && b.reviewedHeight && !AR && !carPark && !shop) {
            campusRoofLights(b,c.roof);
            if (!surface) {
                const start = mb.ic;
                builtRoof = emitGrozavestiDecks(b,mb,c.detail,wallCol);
                if (builtRoof) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                }
            }
        }
        if (distId === 'grozavesti' && sourceId === 'w77954940' && !surface && !AR && !carPark) {
            const start = mb.ic;
            builtRoof = emitVineri(b, mb, c.detail, wallCol);
            if (builtRoof) {
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic - start) / 3;
            }
        }
        if (b.seatacService === ring && !surface && !AR && !carPark && !shop && !b.overlapCut) {
            const start = mb.ic;
            builtRoof = emitSeatacService(b,mb,wallCol,propColl);
            modelledEntry = officeWalls = modelledEaves = true;
            wallTris += (mb.ic-start)/3;
        }
        if (b.bowLake === ring && !surface && !AR && !carPark && !shop && !b.overlapCut) {
            const start = mb.ic;
            builtRoof = emitBowLake(b, mb, c.detail, wallCol, ctx);
            modelledEntry = officeWalls = modelledEaves = true;
            wallTris += (mb.ic - start) / 3;
        }
        if (distId === 'seatac' && city.id === 'seattle' && sourceId === 'w1036137850' && !surface && !AR && !carPark) {
            const start = mb.ic;
            builtRoof = emitSeatacTank(b, mb, c.detail, wallCol);
            if (builtRoof) {
                modelledEntry = officeWalls = modelledEaves = true;
                wallTris += (mb.ic - start) / 3;
            }
        }
        if (distId==='bellevue' && sourceId==='w1214423753' && !surface && !AR && !carPark && shop && !displayId) {
            const start=mb.ic;
            builtRoof=emitPavilion(b,mb,c.detail,shops.bays,wallCol);
            if (builtRoof) {
                pavilionPlaza(c.ground,data,polyOnRibbon);
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        if ((b.brioRing || yard || join || lane || sharedHip) && !surface && !AR && !carPark) {
            const start = mb.ic;
            if (sharedHip) {
                emitPopaSoare(b,mb,c.detail,wallCol);
                builtRoof = sharedHip;
            } else if (lane) builtRoof = emitLaneHouse(b,mb,c.detail,wallCol);
            else if (join) builtRoof = emitJoinedCorner(b,mb,c.detail,wallCol);
            else builtRoof = yard ? emitColumbelor(b,mb,c.detail,wallCol) : emitBrio(b,mb,wallCol);
            if (builtRoof) {
                modelledEntry = officeWalls = true;
                wallTris += (mb.ic-start)/3;
            }
        }
        if (distId==='grozavesti' && (sourceId==='w1331454040' || sourceId==='w1331454039') &&
            !surface && !AR && !carPark && !shop && !builtRoof && fixedColour) {
            const start=mb.ic;
            builtRoof=emitOrhideeaShell(b,mb,wallCol);
            if (builtRoof) {
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        let afluentuluiRoof;
        if (distId==='grozavesti' && (sourceId==='w1453379409' || sourceId==='w1453379408') &&
            !surface && !AR && !carPark && !shop && !builtRoof) {
            const start=mb.ic;
            if (sourceId==='w1453379409') builtRoof=afluentuluiGarage(b,mb,c.detail,wallCol,y0,WALL_TONES[sourceId]);
            else afluentuluiRoof=afluentuluiStrip(b,mb,wallCol,y0);
            if (builtRoof || afluentuluiRoof) {
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        if (distId==='grozavesti' && !AR && !carPark && !shop && !builtRoof && !afluentuluiRoof &&
            ((!surface && fixedColour) || augustinaSite(sourceId,fixedColour))) {
            const start=mb.ic;
            const grozRoof=(!surface && fixedColour && (sourceId==='w539570308' || sourceId==='w539570304'
                ? emitDespina(b,mb,c.detail,wallCol,y0)
                : emitGrozavestiTerraces(b,mb,c.detail,wallCol,y0))) ||
                augustinaRoof(b,mb,c.detail,wallCol,y0,(x,y,z,angle)=>{
                    const label=signs.get('NON STOP','#9e2434','#f6efea',null,false,true);
                    if (label) addSignQuad(c,x,z,angle,1,1.54,.312,y,label,0);
                });
            if (grozRoof) {
                builtRoof = grozRoof;
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-start)/3;
            }
        }
        const plaza = distId === 'pipera' && isPlazaBridge(b) && !surface && !AR && !carPark;
        if (plaza) {
            wallTris += plazaWalls(b, mb, c.detail, wallCol);
            modelledEntry = officeWalls = modelledEaves = true;
        }
        const plazaEast = distId==='bellevue' && sourceId==='w33725872' && !surface && !carPark && !AR && fixedColour &&
            emitPlazaEast(b,mb,c.detail,wallCol,{ground:c.ground,polyOnRibbon,lettering(name,x,z,angle,w,y,rise,bg){
                const label=signs.get(name,bg,'#ffffff',null,false,true);
                if(label) addSignQuad(c,x,z,angle,1,w,rise,y,label,0);
            }});
        const lowRise = distId==='bellevue' && !surface && !carPark && !AR && fixedColour &&
            emitBellevueLowRise(b,mb,c.detail,wallCol);
        const international = distId==='seatac' && city.id==='seattle' && !surface && !carPark && !AR && fixedColour &&
            emitInternationalPlace(b,mb,c.detail,wallCol,shops);
        if (plazaEast || lowRise || international) {
            wallTris+=plazaEast || lowRise || international;
            modelledEntry=officeWalls=modelledEaves=true;
        }
        if (!AR && (!builtRoof || retainedShops) && !plaza && !plazaEast && !lowRise && !international) for (let k = 0; k < ring.length; k++) { // (archetype buildings: walls from archetypes.js)
            // A surveyed wing may use only the beginning of one OSM edge for its shop.
            if (builtRoof?.shopEnd && builtRoof.shopEnd.k !== k) continue;
            if (afluentuluiRoof && k<3) continue;
            const [ax, az] = ring[k], [bx, bz] = builtRoof?.shopEnd?.point || ring[(k + 1) % ring.length];
            const L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
            if (wallTop <= y0) continue;
            // outward normal: for signedArea<0 (counter-clockwise on screen with z down) the right-hand normal points out
            let nx = (bz - az) / L, nz = -(bx - ax) / L;
            if (!ccw) { nx = -nx; nz = -nz; }
            const [gc, gr] = TILE_GRID[baseTile] || [1, 1];
            if(cinemaFace || veronaFace) {
                const start=mb.ic;
                if(cinemaFace ? lahovariWall(mb,b,k,y0,h,WALL_TONES[sourceId]) :
                    veronaWall(mb,b,k,WALL_TONES[sourceId],wallCol)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (fitYard && k>=mosilor.start && k<mosilor.start+mosilor.points.length-1) {
                const before=mb.ic;
                const poly=yardElevation(mb,b.sourceId,ring,k,y0,0,h,wallCol);
                if(poly){
                    const [a,z]=poly;
                    const x=(a[0]+z[0])/2, cz=(a[1]+z[1])/2;
                    const hw=Math.hypot(z[0]-a[0],z[1]-a[1])/2;
                    collision.push({x,z:cz,poly,r:hw+.22,hw,hd:.09,angle:Math.atan2(a[1]-z[1],z[0]-a[0]),
                        minH:0,h:2.53,y0:0,y1:2.53,sourceId:b.sourceId+'-gate'});
                }
                modelledEntry=officeWalls=modelledEaves=true;
                wallTris+=(mb.ic-before)/3;
                perim+=L;
                continue;
            }
            if (barbu) {
                const start=mb.ic;
                if (emitBarbuFront(mb,c.detail,b,barbu,k,wallCol,y0)) {
                    modelledEntry=officeWalls=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (carPark) { // spandrel / open-band decks on the unchanged source wall faces (passages stay open)
                const cp = b.carParkCols ||= (() => { const lv = carParkLevels(carPark, b.levels, wallTop - y0), con = b.sourceColour ? wallCol : carPark.wallColour ? rgb(carPark.wallColour) : (fixedColour || b.colour) ? wallCol : rgb('#b9b6ae'), lou = rgb(carPark.louvreColour || '#4b5058'); (roofProfileAudit.carParks ||= []).push({ sourceId: data.buildingIds?.[b.derivedFrom ?? b.i], levels: lv.levels, levelsSource: lv.source, baseM: y0, topM: wallTop, facade: carPark.facade || 'open' }); return { levels: lv.levels, base: y0, top: wallTop, concrete: con, dark: rgb('#2c2e31'), pier: shadeRgb(con, 1.06), facade: carPark.facade || 'open', louvre: lou, slat: shadeRgb(lou, 1.35) }; })();
                for (const face of clipPassageWall([ax, az], [bx, bz], surface ? surface.walls[k] : [{ t0: 0, t1: 1, y0, y1: wallTop }], b.passages || []))
                    emitCarParkWall(mb, ax + (bx - ax) * face.t0, az + (bz - az) * face.t0, ax + (bx - ax) * face.t1, az + (bz - az) * face.t1, face.y0, face.y1, cp.base, cp.top, cp.levels, nx, nz, cp);
                perim += L; continue;
            }
            // (after round 6) whole window bays per wall, restarting at every corner: windows were sliced at the corners of
            // narrow houses (the bays ran on round the perimeter); a wall too short for a bay shows plain wall
            const nbay = Math.round(L / bayW), u0 = k * 5, u1 = nbay > 0 ? u0 + nbay / gc : u0 + 0.02 / gc;
            const sourceWall=surface?.walls[k], wholeSourceWall=sourceWall?.length===1&&sourceWall[0].t0===0&&sourceWall[0].t1===1&&Math.abs(sourceWall[0].y0-y0)<1e-7&&Math.abs(sourceWall[0].y1-wallTop)<1e-7;
            if (distId==='floreasca' && b.reviewedHeight && !shop && fixedColour &&
                !AR && (!surface || wholeSourceWall) && sourceId?.startsWith('w545983')) {
                const start=mb.ic;
                if (floreascaNorthWall(mb,b,k,wallCol,y0,wallTop)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if ((distId==='romana'||distId==='floreasca') && b.reviewedHeight && fixedColour && !shop && !AR && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (ammanWall(mb,b,k,wallCol,y0,wallTop)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if ((sourceId==='w1100942498'||sourceId==='w373440298') && (distId==='romana'||distId==='floreasca') && fixedColour &&
                !shop && !AR && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (timusCorner(mb,b,k,wallCol,y0,wallTop)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (sourceId==='w1476650480' && distId==='romana' && fixedColour && !shop && !AR && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (daciaCourtWall(mb,b,k,wallCol,y0,wallTop)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (sourceId==='w39349691' && distId==='floreasca' && !fixedColour && !shop && !surface && !AR && !carPark) {
                const start=mb.ic;
                if (pucciniFour(mb,b,k,wallCol,y0,wallTop)) {
                    wallTris+=(mb.ic-start)/3;
                    officeWalls=modelledEaves=true;
                    perim+=L;
                    continue;
                }
            }
            if (sourceId==='w39348926' && distId==='floreasca' && !fixedColour && !shop && !surface && !AR && !carPark &&
                pucciniEnd(mb,b,k,wallCol,WALL_TONES[sourceId],y0,wallTop)) {
                wallTris+=4;
                perim+=L;
                continue;
            }
            if (distId==='floreasca' && fixedColour && !shop && !surface && !AR && !carPark &&
                (sourceId==='w39349661'||sourceId==='w545174772'||sourceId==='w245495539')) {
                const start=mb.ic;
                if (barbuWall(mb,b,k,wallCol,y0,wallTop)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (sourceId==='w472154313' && (distId==='romana'||distId==='floreasca') &&
                !shop && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (chileFront(mb,b,k,wallCol,y0,wallTop)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            const grozLetter = grozEntrance || grozFront==='unit' || grozFront==='bogdan' ||
                (distId==='grozavesti' && sourceId==='w458458368' && k===1) ? (name,u,y,width,rise,depth,bg,fg,blade=0)=>{
                const label=signs.get(name,bg,fg,null,false,true);
                if (!label) return;
                const x=ax+(bx-ax)*u/L, z=az+(bz-az)*u/L;
                if (blade) addSignQuad(c,x+nx*depth,z+nz*depth,Math.atan2(bx-ax,bz-az),blade,width,rise,y,label,0);
                else addSignQuad(c,x,z,Math.atan2(nx,nz),1,width,rise,y,label,depth);
            } : null;
            if (grozFront) {
                const start = mb.ic;
                if (emitGrozavestiFront(b,grozFront,mb,c.detail,{ax,az,bx,bz,nx,nz,L,k,y0,h,perim},
                    sourceWall,wallCol,shops,grozTenants,shopTile+(seedI%2)*8,grozLetter)) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'grozavesti' && (b.assembly || b.orhideeaScreen) && sourceWall) {
                const start = mb.ic;
                const emit=b.orhideeaScreen ? orhideeaScreenWall : emitOrhideea;
                if (emit(b,mb,{ax,az,bx,bz,nx,nz,L,y0,k},sourceWall,wallCol)) {
                    modelledEntry = officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    continue;
                }
            }
            if (distId==='unirii' && sourceId==='w1065602540' && b.reviewedHeight && !shop &&
                !b.assembly && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (emitLucaciu(b,mb,{ax,az,bx,bz,L,nx,nz,y0,h,k},wallCol)) {
                    modelledEntry=officeWalls=modelledEaves=true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (distId==='grozavesti' && !shop && !surface && fixedColour && b.reviewedNoShopfront) {
                const start=mb.ic;
                const edge={ax,az,bx,bz,L,nx,nz,y0,h};
                if (emitBogdanSide(b,k,mb,c.detail,edge,wallCol) ||
                    emitBricoYard(b,k,mb,c.detail,edge,wallCol) ||
                    emitFluviului(b,k,mb,c.detail,edge,wallCol,grozLetter)) {
                    modelledEaves=officeWalls=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (distId==='grozavesti' && (b.reviewedHeight || sourceId==='w458458369') && !shop && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (emitGrozavestiWall(b,k,mb,c.detail,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol)) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (calarasi && sourceId==='w187078745' && b.reviewedHeight && shop &&
                !b.passages?.length && !b.assembly && !b.overlapCut && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const fitted = emitMantuleasa(mb,c.detail,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol,(lo,hi,top,sign)=>{
                    b.mantuleasaPlaque = sign;
                    const cell = shopTile + (seedI % 2) * 8;
                    shops.wall(b,k,nx,nz,y0,top-y0,-lo,cell,lo,hi,displayId);
                    return cell;
                });
                if (fitted) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (calarasi && sourceId==='w1072964814' && !shop && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitMihaileanu(b,k,mb,c.detail,wallCol)) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'bellevue' && ((sourceId === 'w360094864' && ring.length===9 && b.levels===9) ||
                (sourceId === 'w192567185' && b.levels===10)) &&
                b.roofProfile?.shape==='flat' && fixedColour && !b.sourceColour && !shop &&
                !b.passages?.length && !b.assembly && !b.overlapCut && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const edge = {ax,az,bx,bz,L,nx,nz,y0,h};
                const fitted = sourceId==='w360094864' ?
                    emitKeyBank(mb,c.detail,edge,wallCol,(name,x,z,w,y)=>{
                        const title=signs.get(name,fixedColour,'#182322',null,false,true);
                        if(title) addSignQuad(c,x,z,Math.atan2(nx,nz),1,w,name==='10655' ? .46 : .85,y,title,0);
                    },{ground:c.ground,polyOnRibbon}) : emitOneMain(mb,c.detail,edge,wallCol,shops.bays);
                if (fitted) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'seatac' && (sourceId === 'w1167133007' || sourceId === 'w1167133008') &&
                fixedColour && !b.sourceColour && !shop && !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitA14Wall(mb,c.detail,sourceId,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol)) {
                    modelledEntry = officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (memorial || mausoleum) {
                const start = mb.ic;
                const edge = {ax,az,bx,bz,L,nx,nz,y0,h};
                if (mausoleum) emitMausoleumWall(mb,edge,wallCol,rgb(b.roofColour),sourceId);
                else emitMemorialWall(mb,c.roof,edge,wallCol,rgb(b.roofColour),b.c);
                modelledEntry = officeWalls = true;
                wallTris += (mb.ic-start)/3;
                perim += L;
                continue;
            }
            if (calarasi && (courtyard || sourceId === 'w178837519' || sourceId === 'w236368856' || sourceId === 'w236368847' || sourceId === 'w236368860') &&
                !shop && !b.passages?.length && !b.assembly && !b.overlapCut && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const emitWall = courtyard ? emitCourtyardWall : emitCalarasiWall;
                if (emitWall(mb,c.detail,b,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol)) {
                    modelledEntry = officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (coolingBase && sourceId==='w1166302499' && !shop && !b.minH && (!surface || wholeSourceWall))
                westPlinthVents(c.detail,{ax,az,bx,bz,L,nx,nz,h},wallCol);
            if (distId==='unirii' && sourceId==='w264417973' && b.roofProfile?.heightSource==='ARCEN inventory estimate' &&
                !b.sourceColour && !b.reviewedNoShopfront && !b.passages?.length && !b.assembly && !b.overlapCut && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                const plaque=primusFront(mb,c.detail,shops.bays,{ax,az,bx,bz,nx,nz,L,y0,h},wallCol,displayId);
                if (plaque) {
                    b.primusPlaque=plaque;
                    officeWalls=modelledEntry=modelledEaves=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (distId==='unirii' && sourceId==='w1069684982' && shop && b.reviewedHeight &&
                !b.marketPlaque && !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                const plaque=districtMarket(mb,shops.bays,{ax,az,bx,bz,nx,nz,L,y0,h},wallCol);
                if (plaque) {
                    b.marketPlaque=plaque;
                    officeWalls=true;
                    modelledEntry=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (distId === 'otopeni' && sourceId === 'w703958634' && fixedColour && !shop && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitOtopeniChecks(mb, b, { ax, az, bx, bz, L, nx, nz, y0, h }, wallCol)) {
                    modelledEntry = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            if (sourceId === 'w197737747' && distId === 'unirii' && b.reviewedHeight && !b.sourceColour &&
                !shop && !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitElectrecord(mb,c.detail,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol)) {
                    // A horizontal procedural soffit cuts through the attic windows.
                    if (L>14) modelledEaves = true;
                    modelledEntry = officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'otopeni' && fixedColour && !shop && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitDn1Front(mb,c.detail,b,{ax,az,bx,bz,L,nx,nz,y0,h:wallTop},wallCol,shops.bays)) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (b.reviewedHeight && fixedColour && !b.sourceColour &&
                (distId === 'unirii' || distId === 'floreasca' || distId === 'romana') &&
                !shop && !b.passages?.length && !b.assembly && !b.overlapCut && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const emitWall = sourceId === 'w263312825' ? emitRobescu18 : emitStreetFront;
                if (emitWall(mb,c.detail,sourceId,{ax,az,bx,bz,L,nx,nz,y0,h,tile},wallCol)) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (((distId === 'romana' && sourceId === 'w1476640703') ||
                (calarasi && (sourceId === 'w187078740' || sourceId === 'w309155265' || sourceId === 'w242107755' ||
                sourceId === 'w269823335' || sourceId === 'w269823330' || sourceId === 'w187078744' ||
                sourceId === 'w263312819' || sourceId === 'w187078779' || sourceId === 'w1080925393'))) &&
                b.roofProfile?.heightSource === 'ARCEN inventory estimate' && !shop && !b.sourceColour &&
                !b.passages?.length && !b.assembly && !b.overlapCut && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const emitWall = sourceId === 'w242107755' ? emitGion :
                    sourceId === 'w187078740' || sourceId === 'w309155265' ? emitRobescu : emitUniriiElevation;
                if (emitWall(mb,c.detail,sourceId,{ax,az,bx,bz,L,nx,nz,y0,h,tile},wallCol,propColl)) {
                    if (sourceId === 'w1080925393') b.signY = 5;
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if ((distId === 'floreasca' || distId === 'romana') && b.reviewedHeight && !b.sourceColour && !shop &&
                !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const face = {ax,az,bx,bz,L,nx,nz,y0,h};
                const south = emitFloreascaSouth(mb, c.detail, b, face, wallCol);
                if (south || (nz > .99 && emitAxinte(mb, c.detail, sourceId, face, wallCol))) {
                    if (south) modelledEaves = true;
                    modelledEntry = officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (((distId === 'romana' && (sourceId === 'w559463175' || sourceId === 'w305136042')) ||
                ((distId === 'romana' || distId === 'floreasca') && sourceId === 'w372247951')) &&
                !b.sourceColour && !shop && !b.assembly && !b.passages?.length && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitAlexandrescu(mb,c.detail,b,{ax,az,bx,bz,nx,nz,L,h,y0},wallCol,(x,z,y,w,r,bg)=>{
                    if (b.poiSign!=null || !(b.flags & 2) || !b.name) return;
                    const label=signs.get(b.name,bg,'#ffffff',null,false,true);
                    if (label) {
                        addSignQuad(c,x,z,Math.atan2(nx,nz),1,w,r,y,label,0);
                        modelledSign = true;
                    }
                })) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (distId==='romana' && !shop && fixedColour && !b.minH && (!surface || wholeSourceWall) &&
                (sourceId==='w171045127' || sourceId==='w161116568')) {
                const start=mb.ic;
                if (emitMendeleevWall(b,k,mb,c.detail,wallCol,y0)) {
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (distId === 'romana' && b.reviewedHeight && !shop && !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start=mb.ic;
                if (emitUrseanuFront(mb,c.detail,b,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol)) {
                    modelledEntry=true;
                    wallTris+=(mb.ic-start)/3;
                    perim+=L;
                    continue;
                }
            }
            if (distId === 'floreasca' && !b.sourceColour && !shop && !b.passages?.length &&
                !b.assembly && (!surface || wholeSourceWall) && sourceId?.startsWith('w39348')) {
                const start = mb.ic;
                if (emitMozartWall(mb,c.detail,b,{ax,az,bx,bz,nx,nz,L,h,y0},wallCol)) {
                    modelledEntry = officeWalls = true;
                    if (sourceId==='w39348398' || sourceId==='w39348401') modelledEaves = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'floreasca' && b.reviewedHeight && !b.sourceColour && !shop &&
                !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const face = {ax,az,bx,bz,nx,nz,L,h,y0};
                if (emitDinamoWall(mb,c.detail,b,face,wallCol)) {
                    modelledEntry = officeWalls = modelledEaves = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
                if (emitFloreasca45(mb,c.detail,sourceId,face,wallCol,(name,x,z,w,y)=>{
                    const title = signs.get(name,sourceId==='w245414387'?'#20467a':'#172628','#f1ede4');
                    if (title) addSignQuad(c,x,z,Math.atan2(nx,nz),1,w,Math.min(.27,w/title.aspect),y,title,0);
                }) || emitFloreascaBalconies(mb,c.detail,sourceId,face,wallCol) ||
                    emitVianuFront(mb,c.detail,sourceId,face,wallCol)) {
                    officeWalls = true;
                    modelledEntry = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            if (garibaldi && !shop && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                if (emitGaribaldi(mb,c.detail,b,garibaldi,k,{ax,az,bx,bz,nx,nz,L,h,y0},wallCol)) {
                    modelledEntry = officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    perim += L;
                    continue;
                }
            }
            if (sourceId === 'w162494250' && distId === 'floreasca' && shop && b.reviewedHeight &&
                !b.sourceColour && !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const fitted = emitAghires(mb, c.detail, {ax,az,bx,bz,nx,nz,L,h,y0,yShop}, wallCol, (lo,hi,sign) => {
                    b.aghiresPlaque = sign;
                    const cell = shopTile + (seedI % 2) * 8;
                    shops.wall(b,k,nx,nz,y0,yShop-y0,-lo,cell,lo,hi,displayId);
                    return cell;
                });
                if (fitted) {
                    officeWalls = modelledEntry = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            let fittedOffice = false;
            if (distId==='romana' && !surface && (sourceId==='w378139122'||sourceId==='w206361373')) {
                const start=mb.ic, above=shop&&(!b.shopFaces||b.shopFaces[k]);
                fittedOffice=daciaWall(b,k,mb,wallCol,above?yShop:y0,above);
                if(fittedOffice){
                    modelledEaves=officeWalls=true;
                    wallTris+=(mb.ic-start)/3;
                    if(!above){modelledEntry=true;perim+=L;continue;}
                }
            }
            if (enescu) {
                const start = mb.ic, upper = shop && b.shopFaces[k];
                fittedOffice = emitEnescuWall(mb,c.detail,sourceId,k,{ax,az,bx,bz,L,nx,nz,y0:upper ? yShop : y0,h},wallCol);
                if (fittedOffice) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    if (!upper) { perim += L; continue; }
                }
            }
            if (grozEntrance) {
                const start = mb.ic, aboveShop = shop && b.shopFaces[k];
                fittedOffice = emitGrozavestiEntrance(b,mb,c.detail,{ax,az,bx,bz,nx,nz,L,h,k,y0:aboveShop ? yShop : y0},sourceWall,wallCol,grozLetter);
                if (fittedOffice) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic-start)/3;
                    if (!aboveShop) { perim += L; continue; }
                }
            } else if (distId === 'grozavesti' && b.reviewedHeight && !surface && fixedColour) {
                const start = mb.ic, aboveShop = shop && (!b.shopFaces || b.shopFaces[k]);
                fittedOffice = emitTitulescu(b,k,mb,c.detail,{ax,az,bx,bz,nx,nz,L,h,y0:aboveShop ? yShop : y0},wallCol,
                    (name,[x,y,z],nx,nz,w,rise)=>{
                        const label = signs.get(name,'#737a7c','#f7f5ed',null,false,true);
                        if (label) addSignQuad(c,x,z,Math.atan2(nx,nz),1,w,rise,y,label,0);
                    });
                if (fittedOffice) {
                    officeWalls = true;
                    wallTris += (mb.ic-start)/3;
                    if (!aboveShop) { perim += L; continue; }
                }
            }
            if (!fittedOffice && (k === front || (front >= 0 && vianuReturn(b,front,k,ccw,nx,nz,L)))) {
                const start = mb.ic;
                let fittedGround = false;
                fittedOffice = emitRouteFront(mb,c.detail,sourceId,{ax,az,bx,bz,nx,nz,L,h,y0:shop ? yShop : y0,base:y0},wallCol,
                    (lo,hi,top,trade)=>{
                        const cell = shopTile + (seedI % 2) * 8;
                        shops.wall(b,k,nx,nz,y0,top-y0,-lo,cell,lo,hi,displayId || shopDisplayId(trade));
                        fittedGround = true;
                        return cell;
                    });
                if (fittedOffice) {
                    officeWalls = modelledEntry = true;
                    wallTris += (mb.ic - start)/3;
                    if (!shop || fittedGround) { perim += L; continue; }
                }
            }
            if (!fittedOffice && distId === 'unirii' && sourceId === 'w1078908511' && b.reviewedHeight &&
                !b.sourceColour && !b.passages?.length && !b.assembly && !b.overlapCut &&
                (!surface || (b.sourceSurface && wholeSourceWall))) {
                const start = mb.ic, aboveShop = shop && (!b.shopFaces || b.shopFaces[k]);
                fittedOffice = emitCasaMosilor(mb,c.detail,b,{ax,az,bx,bz,nx,nz,L,h,y0:aboveShop ? yShop : y0},wallCol);
                if (fittedOffice) {
                    officeWalls = modelledEaves = modelledEntry = true;
                    wallTris += (mb.ic-start)/3;
                    if (!aboveShop) { perim += L; continue; }
                }
            }
            if ((sourceId === 'w236118733' || sourceId === 'w236119091') && !shop && !surface && !AR && !carPark) {
                const start = mb.ic;
                if (emitEmergencyWall(mb, c.detail, b, { ax, az, bx, bz, nx, nz, L, y0, h }, wallCol)) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'pipera' && sourceId === 'w256525670' && b.reviewedHeight && !shop && !surface) {
                const start = mb.ic;
                if (emitPiperaClassroom(mb, c.detail, b, { ax, az, bx, bz, nx, nz, L, y0, h }, wallCol)) {
                    officeWalls = modelledEntry = modelledEaves = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            if (distId === 'floreasca' && b.reviewedHeight && !b.sourceColour && !b.passages?.length && !b.assembly && !surface &&
                (sourceId === 'w245345975' || sourceId === 'w183889434' || sourceId === 'w245414403')) {
                const start = mb.ic, aboveShop = shop && (!b.shopFaces || b.shopFaces[k]);
                const face = { ax, az, bx, bz, nx, nz, L, y0: aboveShop ? yShop : y0, h };
                fittedOffice = sourceId === 'w245414403'
                    ? !shop && emitGarageFront(mb, c.detail, face, wallCol)
                    : emitFloreascaOffice(mb, c.detail, sourceId, face, wallCol);
                officeWalls ||= fittedOffice;
                wallTris += (mb.ic - start) / 3;
                if (fittedOffice && !aboveShop) { perim += L; continue; }
            }
            const highDistrict = distId === 'pipera' && b.levels === 22 && (sourceId === 'w1334249234' || sourceId === 'w1334249235' || sourceId === 'w1334249236' || sourceId === 'w1334249237');
            const artifex = distId === 'grozavesti' && sourceId === 'w105581534' && b.reviewedHeight;
            if ((distId === 'pipera' && b.reviewedHeight || highDistrict || artifex) && !b.sourceColour && (!shop || b.shopFaces?.[k] === false) &&
                !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                const start = mb.ic;
                const edge = { ax, az, bx, bz, nx, nz, L, y0, h };
                const petricani = distId === 'pipera' && emitPetricaniWall(mb, c.detail, sourceId, edge, wallCol);
                if (petricani || emitPiperaWall(mb, c.detail, sourceId, edge, wallCol)) {
                    if (petricani) modelledEntry = officeWalls = true;
                    if (sourceId === 'w547396740' || sourceId === 'w547396750') modelledEntry = true;
                    if (sourceId === 'w547396719') {
                        modelledEntry = modelledEaves = true;
                        if (nx > .99) {
                            const label = signs.get('SPALATORIE AUTO', '#d2d4d5', '#225385', null, false, true);
                            if (label) addSignQuad(c, (ax+bx)/2, (az+bz)/2, Math.atan2(nx,nz), 1, 4.35, .45, 3.65, label, .042);
                        }
                    }
                    if (artifex || nz > .8 && L >= 12 && (sourceId === 'w823098859' || sourceId === 'w823098863')) modelledEntry = true;
                    wallTris += (mb.ic - start) / 3;
                    perim += L;
                    continue;
                }
            }
            if (b.reviewedFrame && !b.sourceColour && !b.passages?.length && !b.assembly && (!surface || wholeSourceWall)) {
                officeFrame(c.detail, b.reviewedFrame, ax, az, bx, bz, nx, nz, y0, wallTop, b.levels, nbay);
            }
            if (sourceId === 'w53199586' && distId === 'seatac' && !b.passages?.length && (!surface || wholeSourceWall))
                hangarFront(mb, ax, az, bx, bz, nx, nz, y0, wallTop, wallCol);
            if (surface && (!b.sourceSurface || !wholeSourceWall) || b.passages?.length) {
                const faces=clipPassageWall([ax,az],[bx,bz],surface?surface.walls[k]:[{t0:0,t1:1,y0,y1:wallTop}],b.passages||[]);
                if (!k && distId === 'pipera' && sourceId === 'w1289605671' && fixedColour && !shop && !surface &&
                    data.pois.some(p => p[6] === b.i && str(p[3]) === 'kinetic')) {
                    const start = mb.ic;
                    b.kineticPlaque = kineticFront(b, mb, c.detail, { faces,bayW,gc,gr,floorH,tile }, wallCol, onRibbon);
                    if (b.kineticPlaque) {
                        wallTris += (mb.ic-start)/3;
                        continue;
                    }
                }
                if (sourceId === 'w34832556' && distId === 'floreasca' && !surface) {
                    const start = mb.ic;
                    if (emitAgoraFront(mb, c.detail, b, { ax, az, bx, bz, nx, nz, L, y0, h, faces }, wallCol)) {
                        wallTris += (mb.ic - start) / 3;
                        perim += L;
                        continue;
                    }
                }
                for (const face of faces) {
                    const lerp = t => [ax + (bx - ax) * t, az + (bz - az) * t];
                    const a = lerp(face.t0), p = lerp(face.t1);
                    if (b.sourceSurface && !b.assembly && shop && !(b.shopFaces && !b.shopFaces[k])) {
                        const split=Math.min(face.y1,yShop);
                        if (face.y0 <= y0 + .001 && split >= yShop - .001)
                            shops.wall(b, k, nx, nz, y0, yShop - y0, perim, shopTile + (b.i % 2) * 8, L * face.t0, L * face.t1, displayId);
                        if(split>face.y0)mb.wall(a[0],a[1],p[0],p[1],face.y0,split,nx,nz,distId?mixRgb(wallCol,[255,255,255],.45):rgb('#ffffff'),(perim+L*face.t0)/16,(perim+L*face.t1)/16,(face.y0-y0)/(yShop-y0),(split-y0)/(yShop-y0),shopTile+(b.i%2)*8);
                        const lower=Math.max(face.y0,yShop);
                        if(face.y1>lower)mb.wall(a[0],a[1],p[0],p[1],lower,face.y1,nx,nz,wallCol,u0+(u1-u0)*face.t0,u0+(u1-u0)*face.t1,(lower-yShop)/(floorH*gr),(face.y1-yShop)/(floorH*gr),tile);
                    } else if (shop) {
                        // (2026-11-15, owner: "windows in roof", w156815215) with a shop the storey height above was
                        // re-fitted from the shop datum (yShop), so a wall cut round a passage must also count its window
                        // rows from yShop: counted from y0 the top row ran into the eaves
                        for (const band of nonShopWindowBands(face.y0,face.y1,y0,yShop,floorH,gr))
                            mb.wall(a[0],a[1],p[0],p[1],band.y0,band.y1,nx,nz,wallCol,u0+(u1-u0)*face.t0,u0+(u1-u0)*face.t1,band.v0,band.v1,tile);
                    } else mb.wall(a[0],a[1],p[0],p[1],face.y0,face.y1,nx,nz,wallCol,u0+(u1-u0)*face.t0,u0+(u1-u0)*face.t1,(face.y0-y0)/(floorH*gr),(face.y1-y0)/(floorH*gr),tile);
                }
                if(b.sourceSurface&&!b.assembly)perim += L;
                continue;
            }
            if (sourceId === 'w245418765' && distId === 'floreasca' && bulugeaFront(b, L, nz)) {
                const start = mb.ic;
                b.salonPlaque = emitBulugeaFront(mb, c.detail, { ax, az, bx, bz, nx, nz, L, h, y0 }, wallCol);
                wallTris += (mb.ic - start) / 3;
                perim += L;
                continue;
            }
            if (shop && !(b.shopFaces && !b.shopFaces[k])) { // (researched shopfronts: street faces only)
                shops.wall(b, k, nx, nz, y0, yShop - y0, perim, shopTile + (seedI % 2) * 8, 0, L, displayId);
                // (district worlds: the shopfront's frame / piers take a light tint of the building's plaster, so a unit in
                //  an old house reads as windows in a rendered wall, not an aluminium curtain)
                mb.wall(ax, az, bx, bz, y0, yShop, nx, nz, mixRgb(wallCol, [255, 255, 255], 0.45), perim / 16, (perim + L) / 16, 0, 1, shopTile + (seedI % 2) * 8);
                if (!fittedOffice && wallTop > yShop) mb.wall(ax, az, bx, bz, yShop, wallTop, nx, nz, wallCol, u0, u1, 0, (wallTop - yShop) / (floorH * gr), tile);
                // night light spill on the sidewalk in front of the shop window (additive decal, 0 by day)
                if (L > 2.5) {
                    const mx = (ax + bx) / 2, mz = (az + bz) / 2, D = 3.0;
                    const ne = nearestEdge(mx + nx * 3, mz + nz * 3, (e) => !e.virtual && e.type !== 'service', 30);
                    // only shopfronts on a street (its carriageway within ≈ 12 m: a sidewalk), never fronts on a square / plaza
                    const wallToRoad = ne ? Math.max(0, ne.d + 3 - (((mx + nx * 3 - ne.cx) * ne.edge.nx + (mz + nz * 3 - ne.cz) * ne.edge.nz) >= 0 ? ne.edge.wR : ne.edge.wL)) : Infinity;
                    if (ne && wallToRoad < 12 && !buildingAt(mx + nx * 1.5, mz + nz * 1.5) && !isPark(mx + nx * 2, mz + nz * 2)) {
                        const sb = c.spill || (builderEpoch.n++, c.spill = new MeshBuilder()), w0 = [255, 255, 255], yS2 = (raisedTop(mx + nx * 1.5, mz + nz * 1.5) !== null ? Y.road + Y.kerb : Y.side) + 0.02;
                        // inset 0.3 m at both ends; stop at the kerb (never on the carriageway)
                        const ux = (bx - ax) / L, uz = (bz - az) / L, p0x = ax + ux * 0.3, p0z = az + uz * 0.3, p1x = bx - ux * 0.3, p1z = bz - uz * 0.3;
                        let d = Math.min(D, wallToRoad - 0.4); const offRoad = (dd) => { for (const f of [0, 0.25, 0.5, 0.75, 1]) { const px = p0x + (p1x - p0x) * f + nx * dd, pz = p0z + (p1z - p0z) * f + nz * dd; if (onRibbon(px, pz, 0.25)) return false; } return true; }; while (d > 0.8 && !offRoad(d)) d -= 0.4;
                        if (d > 0.8) {
                            const i0 = sb.v(p0x, yS2, p0z, 0, 1, 0, 0.5, 1, w0), i1 = sb.v(p1x, yS2, p1z, 0, 1, 0, 0.5, 1, w0);
                            const i2 = sb.v(p1x + nx * d, yS2, p1z + nz * d, 0, 1, 0, 0.5, 1 - d / D, w0), i3 = sb.v(p0x + nx * d, yS2, p0z + nz * d, 0, 1, 0, 0.5, 1 - d / D, w0);
                            sb.triUp(i0, i1, i2); sb.triUp(i0, i2, i3);
                        }
                    }
                }
            } else if (shop) {
                for (const band of nonShopWindowBands(y0,wallTop,y0,yShop,floorH,gr))
                    mb.wall(ax,az,bx,bz,band.y0,band.y1,nx,nz,wallCol,u0,u1,band.v0,band.v1,tile);
            } else if (baseTile % 8 === TILE.shop && wallTop <= 6 && !b.reviewedNoShopfront) {
                // Low one-storey retail buildings have no separate shop band.
                // Fit their existing four-unit strip at the same scale as a row.
                const phase = shops.lowWall(b, k, nx, nz, y0, wallTop - y0, perim, baseTile, L, displayId);
                mb.wall(ax, az, bx, bz, y0, wallTop, nx, nz, wallCol, phase / 16, (phase + L) / 16, 0, 1, tile);
            } else if (southBand && !fixedColour && distId==='floreasca' &&
                mozartStrip(mb,b,k,wallCol,WALL_TONES[sourceId],y0,wallTop,u0,u1,(wallTop-y0)/(floorH*gr),tile)) {
                wallTris+=sourceId==='w39349690'?18:10;
            } else mb.wall(ax,az,bx,bz,y0,wallTop,nx,nz,wallCol,u0,u1,0,(wallTop-y0)/(floorH*gr),tile);
            if (!shop && L > 2 && b.style !== 'glass' && b.style !== 'house' && wallTop > 6) mb.wall(ax + nx * 0.04, az + nz * 0.04, bx + nx * 0.04, bz + nz * 0.04, y0, y0 + 0.9, nx, nz, shadeRgb(wallCol, 0.68)); // darker plinth
            wallTris += shop && !fittedOffice ? 4 : 2;
            perim += L;
        }
        if (b.style === 'church' && !builtRoof && !AR && !carPark && !b.passages?.length) emitWorshipOpenings(mb, ring, ccw, y0, wallTop, wallCol);
        if (!officeWalls && !AR && !carPark && !b.salonPlaque && !b.assembly && !b.passages?.length) {
            dressing(addDetail, b, h > 40 ? mb : c.detail, brng, wallCol, h, y0, shop, yShop, floorH, ccw);
        }
        for (const [holeIndex, hole] of b.holes.entries()) {
            const ccwHole = signedArea(hole) > 0;
            for (let i = 0; i < hole.length; i++) {
                const a = hole[i], p = hole[(i + 1) % hole.length], length = Math.hypot(p[0] - a[0], p[1] - a[1]);
                if (length < 0.05) continue;
                const sign = ccwHole ? -1 : 1, nx = sign * (p[1] - a[1]) / length, nz = -sign * (p[0] - a[0]) / length;
                const [columns, rows] = TILE_GRID[baseTile] || [1, 1];
                for(const face of clipPassageWall(a,p,surface?.holeWalls?.[holeIndex]?.[i]||[{t0:0,t1:1,y0,y1:wallTop}],b.passages||[])){
                    const lo=[a[0]+(p[0]-a[0])*face.t0,a[1]+(p[1]-a[1])*face.t0],hi=[a[0]+(p[0]-a[0])*face.t1,a[1]+(p[1]-a[1])*face.t1];
                    if (b.carParkCols) emitCarParkWall(mb, lo[0], lo[1], hi[0], hi[1], face.y0, face.y1, b.carParkCols.base, b.carParkCols.top, b.carParkCols.levels, nx, nz, b.carParkCols); else {
                        // (2026-11-15) courtyard walls count their window rows from the same datum as the outer walls
                        // (yShop above a shop, else y0), so the top row ends at the eaves, not sliced by the roof edge
                        const hu1 = Math.max(1, Math.round(length / bayW)) / columns;
                        if (shop) for (const band of nonShopWindowBands(face.y0, face.y1, y0, yShop, floorH, rows)) mb.wall(lo[0], lo[1], hi[0], hi[1], band.y0, band.y1, nx, nz, wallCol, 0, hu1, band.v0, band.v1, tile);
                        else mb.wall(lo[0], lo[1], hi[0], hi[1], face.y0, face.y1, nx, nz, wallCol, 0, hu1, (face.y0 - y0) / (floorH * rows), (face.y1 - y0) / (floorH * rows), tile);
                    }
                }
            }
        }
        // (2026-11-08, owner: the Piața Floreasca service lane ran into a blank wall) where a large named building's own
        // service lane meets its wall: a dark portal (loading bay / building passage) with a concrete frame
        if ((b.flags & 64) && !b.passages?.length) edgesInBox(b.x0 - 2, b.z0 - 2, b.x1 + 2, b.z1 + 2, (e) => {
            if (e.type !== 'service' || e.virtual) return;
            for (let k = 0; k < ring.length; k++) {
                const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % ring.length], L = Math.hypot(bx - ax, bz - az); if (L < 3) continue;
                const d1x = e.b.x - e.a.x, d1z = e.b.z - e.a.z, d2x = bx - ax, d2z = bz - az, den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-6) continue;
                const t = ((ax - e.a.x) * d2z - (az - e.a.z) * d2x) / den, u = ((ax - e.a.x) * d1z - (az - e.a.z) * d1x) / den;
                if (t < 0 || t > 1 || u < 0 || u > 1) continue;
                const px = e.a.x + d1x * t, pz = e.a.z + d1z * t, ux = d2x / L, uz = d2z / L;
                let nx = uz, nz = -ux; if (!ccw) { nx = -nx; nz = -nz; }
                const hw = Math.min(L / 2 - 0.3, Math.max(e.wR, e.wL) + 0.9), hp = Math.min(4.3, h - y0 - 0.8); if (hw < 1.2 || hp < 2.4) continue;
                const p0x = px - ux * hw + nx * 0.06, p0z = pz - uz * hw + nz * 0.06, p1x = px + ux * hw + nx * 0.06, p1z = pz + uz * hw + nz * 0.06;
                mb.wall(p0x, p0z, p1x, p1z, y0, y0 + hp, nx, nz, rgb('#1d1f22'));                                            // the opening
                (b.portals ||= []).push({ px, pz, hw: hw + 0.35, top: y0 + hp + 0.45 }); // (signs over it go above the lintel)
                c.solid.box(px + nx * 0.18, y0 + hp, pz + nz * 0.18, 0.35, 0.45, hw * 2 + 0.7, Math.atan2(ux, uz), shadeRgb(wallCol, 0.75)); // lintel
                for (const sg of [-1, 1]) c.solid.box(px + ux * sg * (hw + 0.17) + nx * 0.18, y0, pz + uz * sg * (hw + 0.17) + nz * 0.18, 0.35, hp, 0.35, Math.atan2(ux, uz), shadeRgb(wallCol, 0.75));
            }
        });
        // roof (own mesh / material: world.vegetation.roofMaterials, so weather can tint it, e.g. snow)
        if (afluentuluiRoof) builtRoof=afluentuluiRoof;
        const rmb = c.roof;
        const flatRoofCol = b.roofColour ? rgb(b.roofColour) : rgb(roofCols.flat[Math.floor(brng() * roofCols.flat.length)]);
        const pitchCol = b.roofColour ? rgb(b.roofColour) : rgb(roofCols.pitched[Math.floor(brng() * roofCols.pitched.length)]);
        const quad4 = ring.length === 4 || (ring.length === 5 && Math.hypot(ring[0][0] - ring[4][0], ring[0][1] - ring[4][1]) < 0.3);
        if (surface) for (const underside of surface.underside) {
            const { pts, tris } = triangulate(underside);
            for (const tri of tris) mb.face3(...tri.map(i => [pts[i][0], b.minH, pts[i][1]]), shadeRgb(wallCol, 0.75), [0, -1, 0]);
        }
        if (distId==='grozavesti' && sourceId==='w191048842' && !surface && !AR && !carPark && !builtRoof && !shop)
            builtRoof=campusAnnexRoof(b);
        if (distId === 'pipera' && !surface && !builtRoof && !shop) builtRoof = piperaHallRoof(b);
        if (distId === 'otopeni' && sourceId === 'w1097438888' && !surface && !builtRoof && !shop) builtRoof = orchardRoof(b);
        if (distId === 'otopeni' && sourceId === 'w312546982' && !surface && !builtRoof && !shop) builtRoof = marastiRoof(b,mb,wallCol);
        if (distId === 'otopeni' && sourceId === 'w1506649801' && !surface && !builtRoof && !shop) builtRoof = dn1YardRoof(b);
        if (distId === 'otopeni' && sourceId === 'w312547035' && !surface && !builtRoof && !shop) builtRoof = marasestiRoof(b, mb);
        if (sourceId === 'w236118733' && !surface && !builtRoof && !shop) builtRoof = emergencyRoof(b);
        if ((sourceId==='w183889453'||sourceId==='w183889450') && (distId==='romana'||distId==='floreasca') && !surface && !builtRoof && !shop)
            builtRoof = ammanRoof(b,mb,wallCol);
        if (distId==='floreasca' && !surface && !builtRoof && !shop &&
            (sourceId==='w245414396' || sourceId==='w1100942781')) builtRoof = dinamoRoof(b,mb);
        if (distId==='floreasca' && sourceId==='w39348926' && !surface && !builtRoof && !shop)
            builtRoof = pucciniRoof(b,mb);
        if (enescu && !builtRoof) builtRoof = enescuRoof(b,enescu);
        if (!builtRoof && b.orhideeaDeck) builtRoof=orhideeaDeck(b);
        if (!builtRoof && b.orhideeaWing) builtRoof=orhideeaWingRoof(b,rmb);
        // (spec 10 load budget) a valid prepared roof surface is drawn from the pack; the roof mesh is then only read by the
        // collider's roofHeightAt, so it is computed on its first use there (from the same ring, holes and profile)
        const roofLazy = b.roofProfile ? lazyRoofMesh(b, ring) : null;
        const cached = b.roofProfile && !memorial && !builtRoof ? data.buildingRoofSurfaces?.[b.i] : undefined, valid = cached?.sources?.every(s => { const source = bRecs[s.i]; return source && !source.skip && roofSignatureMatch(source)(s.signature); });
        let fineRoofFaces = null, bizetRoof = false;
        const sourceRoof = builtRoof || memorial || (b.roofProfile ? (valid ? { heightAt: (...a) => roofLazy().heightAt(...a) } : prefetchedRoof(b, roofLazy) ?? roofLazy()) : null);
        if (sourceRoof) {
            if (cached) { if (valid) roofProfileAudit.surfacesApplied++; else roofProfileAudit.surfacesRejected.push(data.buildingIds?.[b.i] || b.i); }
            const unpack = face => data.buildingRoofGeometryPoints ? face.map(i => data.buildingRoofGeometryPoints[i]) : face;
            const visibleFaces = valid ? cached.faces.map(unpack) : sourceRoof.faces;
            fineRoofFaces = visibleFaces;
            // Replace only the old automated roof estimate. Keep any explicit OSM colour.
            const roofTint = b.roofProfile.shape !== 'flat' ? pitchCol :
                eastPlatform && !b.sourceRoofColour && b.roofColour==='#97928b' ? rgb('#dfdad3') : flatRoofCol;
            for (let j=0;j<visibleFaces.length;j++) rmb.face3(...visibleFaces[j], sourceRoof.colours?.[j] ?? roofTint, [0, 1, 0]);
            if (valid) for (const face of cached.walls) mb.face3(...unpack(face.vertices), wallCol, face.normal);
            else for (const [i, face] of sourceRoof.walls.entries()) {
                mb.face4(...face, sourceRoof.wallColours?.[i] ?? wallCol, sourceRoof.wallNormals[i]);
            }
            if (distId==='floreasca' && (sourceId==='w39348384' || sourceId==='w39348400') && !surface && !builtRoof)
                bizetRoof = emitBizetRoof(rmb,b,sourceRoof,pitchCol);
            if (distId==='grozavesti' && (sourceId==='w247015174' || sourceId==='w314810189') &&
                !surface && !AR && !carPark && !shop && !builtRoof)
                emitGrozavestiServiceRoof(b,rmb);
            if (distId==='grozavesti' && sourceId==='w80036986' && !surface && !builtRoof)
                carolLights(b,rmb,sourceRoof);
            if (distId==='floreasca' && sourceId==='w39349693' && !surface && !builtRoof)
                rahmaninovDormers(rmb,b,sourceRoof);
            if (courtyard && !shop && !b.assembly && !b.overlapCut) emitCourtyardDormers(b, mb, rmb, pitchCol);
            if (b.dormers === 'oval') emitOvalDormers({ ring, eavesM: b.roofProfile.eavesM, heightAt: (x, z) => sourceRoof.heightAt(x, z), cols: { wall: wallCol, slate: pitchCol, glass: rgb('#2b3036') }, // (reviewed-dormers.js, building-review row `dormers`)
                box: (x, y, z, w, hh, d, rot, col) => mb.box(x, y, z, w, hh, d, rot, col), ellipsoid: (x, y, z, rot, sx, sy, sz, col) => rmb.geo(props().sphere, x, y, z, rot, sx, sy, sz, col) });
            if (!surface && b.minH > 0) {
                const underside = triangulate(ring, b.holes);
                for (const tri of underside.tris) mb.face3(...tri.map(i => [underside.pts[i][0], b.minH, underside.pts[i][1]]), shadeRgb(wallCol, 0.75), [0, -1, 0]);
            }
        } else if (surface && b.roof === 'flat') {
            for (const roof of surface.roof) {
                const { pts, tris } = triangulate(roof);
                if (tris.length) rmb.flatPoly(pts, tris, h, flatRoofCol, 0.1, -1);
            }
        } else if (b.holes.length) {
            // Preserve the source courtyard before applying any generic roof style:
            // neither a centroid fan nor rooftop clutter may bridge its opening.
            const { pts, tris } = triangulate(ring, b.holes);
            if (tris.length) rmb.flatPoly(pts, tris, h, b.roofColour ? rgb(b.roofColour) : flatRoofCol, 0.1, -1);
        } else if (AR && !AR.roof) { /* (archetypes.js: flat roof, parapet, plant) */ } else if ((b.roof === 'hipped' || b.roof === 'skillion') && quad4 && convexRing(ring)) {
            let [p0, p1, p2, p3] = ring;
            if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) [p0, p1, p2, p3] = [p1, p2, p3, p0];
            const P = (p, y = h) => [p[0], y, p[1]];
            const outOf = (pts) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, cz = pts.reduce((s, p) => s + p[2], 0) / pts.length; return [cx - b.c[0], cy - h + 0.01, cz - b.c[1]]; };
            const depth = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
            if (b.roof === 'hipped') {
                const rise = clamp(depth * 0.32, 1.2, 5);
                const m12 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], m30 = [(p3[0] + p0[0]) / 2, (p3[1] + p0[1]) / 2];
                const len = Math.hypot(m12[0] - m30[0], m12[1] - m30[1]) || 1, ux = (m12[0] - m30[0]) / len, uz = (m12[1] - m30[1]) / len;
                const inset = Math.min(depth / 2, len * 0.45);
                const r1 = [m12[0] - ux * inset, h + rise, m12[1] - uz * inset], r0 = [m30[0] + ux * inset, h + rise, m30[1] + uz * inset];
                rmb.face4(P(p0), P(p1), r1, r0, pitchCol, outOf([P(p0), P(p1), r1, r0]));
                rmb.face4(P(p2), P(p3), r0, r1, pitchCol, outOf([P(p2), P(p3), r0, r1]));
                rmb.face3(P(p1), P(p2), r1, shadeRgb(pitchCol, 0.92), outOf([P(p1), P(p2), r1]));
                rmb.face3(P(p3), P(p0), r0, shadeRgb(pitchCol, 0.92), outOf([P(p3), P(p0), r0]));
            } else { // skillion: one slope rising toward p2–p3
                const rise = clamp(depth * 0.18, 0.8, 3);
                rmb.face4(P(p0), P(p1), P(p2, h + rise), P(p3, h + rise), pitchCol, [0, 1, 0]);
                const nb = [p3[0] - p0[0], 0, p3[1] - p0[1]];
                mb.face4(P(p2), P(p3), P(p3, h + rise), P(p2, h + rise), wallCol, nb); // (skillion upstand: plain)
                mb.face3(P(p1), P(p2), P(p2, h + rise), wallCol, outOf([P(p1), P(p2)]));
                mb.face3(P(p3), P(p0), P(p3, h + rise), wallCol, outOf([P(p3), P(p0)]));
            }
        } else if (b.roof === 'gabled' && ring.length === 4) {
            let [p0, p1, p2, p3] = ring;
            if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) [p0, p1, p2, p3] = [p1, p2, p3, p0];
            const rise = clamp(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 0.35, 1.2, 4.5);
            const r1 = [(p1[0] + p2[0]) / 2, h + rise, (p1[1] + p2[1]) / 2], r0 = [(p3[0] + p0[0]) / 2, h + rise, (p3[1] + p0[1]) / 2];
            const P = (p) => [p[0], h, p[1]];
            const mid = [b.c[0], h + rise * 0.5, b.c[1]];
            const outOf = (pts) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, cz = pts.reduce((s, p) => s + p[2], 0) / pts.length; return [cx - mid[0], cy - mid[1] + 0.01, cz - mid[2]]; };
            rmb.face4(P(p0), P(p1), r1, r0, pitchCol, outOf([P(p0), P(p1), r1, r0]));
            rmb.face4(P(p2), P(p3), r0, r1, pitchCol, outOf([P(p2), P(p3), r0, r1]));
            mb.face3(P(p1), P(p2), r1, wallCol, outOf([P(p1), P(p2), r1])); // (gable end: plain plaster — the window tile put windows in the roof triangle)
            mb.face3(P(p3), P(p0), r0, wallCol, outOf([P(p3), P(p0), r0]));
        } else if ((pitched || b.roof === 'hipped') && ring.length <= 10 && convexRing(ring)) {
            const rise = clamp(Math.sqrt(b.area) * 0.32, 1.2, 6);
            const apex = [b.c[0], h + rise, b.c[1]];
            for (let k = 0; k < ring.length; k++) {
                const a = ring[k], bb = ring[(k + 1) % ring.length];
                const pa = [a[0], h, a[1]], pb = [bb[0], h, bb[1]];
                rmb.face3(pa, pb, apex, pitchCol, [(a[0] + bb[0]) / 2 - b.c[0], 0.5, (a[1] + bb[1]) / 2 - b.c[1]]);
            }
        } else if ((pitched || b.roof === 'hipped') && insetRing(ring, b.area)) {
            // (2026-11-08, owner: "multiple roofs seem incomplete") an L / T / U footprint: the centroid fan crossed itself
            // (holes, backwards faces). A hip roof that rises from the eaves to an inset copy of the outline, flat between.
            const inner = insetRing(ring, b.area), d = inner.d, rise = d * 0.62;
            for (let q = 0; q < ring.length; q++) {
                const a0 = ring[q], a1 = ring[(q + 1) % ring.length], i0 = inner.p[q], i1 = inner.p[(q + 1) % ring.length];
                const ex = a1[0] - a0[0], ez = a1[1] - a0[1], el = Math.hypot(ex, ez) || 1, sg = signedArea(ring) > 0 ? 1 : -1;
                rmb.face4([a0[0], h, a0[1]], [a1[0], h, a1[1]], [i1[0], h + rise, i1[1]], [i0[0], h + rise, i0[1]], q % 2 ? pitchCol : shadeRgb(pitchCol, 0.94), [sg * ez / el, 1.2, -sg * ex / el]);
            }
            const { pts, tris } = triangulate(inner.p);
            if (tris.length) rmb.flatPoly(pts, tris, h + rise, shadeRgb(pitchCol, 0.9), 0.1, -1);
        } else if ((pitched || b.roof === 'hipped') && !insetRing(ring, b.area)) {
            // A very short/re-entrant source edge can prevent a valid mitred
            // inset. Subdivide the footprint triangulation and lift its interior
            // by distance to the true eaves; all shared edges stay watertight.
            const { pts, tris } = triangulate(ring);
            const P = p => [p[0], h + Math.min(6, polyDist(p[0], p[1], ring) * 0.62), p[1]];
            for (const tri of tris) {
                const points = tri.map(i => pts[i]), centre = [points.reduce((s, p) => s + p[0], 0) / 3, points.reduce((s, p) => s + p[1], 0) / 3];
                for (let j = 0; j < 3; j++) {
                    const a = points[j], z = points[(j + 1) % 3], mid = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
                    rmb.face3(P(a), P(mid), P(centre), pitchCol, [0, 1, 0]);
                    rmb.face3(P(mid), P(z), P(centre), pitchCol, [0, 1, 0]);
                }
            }
        } else {
            const mansard = ((b.roof === 'mansard' && b.area < 6000) || (b.roof === 'flat' && !(b.flags & 16) && b.style === 'eclectic' && b.area > 120 && b.area < 2500 && h > 10)) && insetRing(ring, b.area);
            if (mansard) { // slate mansard roof: sloped ring up to an inset flat top
                const inner = mansard.p, rise = Math.min(2.6, mansard.d * 1.2), sg = signedArea(ring) > 0 ? 1 : -1;
                const slate = b.roofColour ? rgb(b.roofColour) : rgb(brng() < 0.5 ? '#4b4f57' : '#5a4a41');
                for (let q = 0; q < ring.length; q++) {
                    const a0 = ring[q], a1 = ring[(q + 1) % ring.length], i0 = inner[q], i1 = inner[(q + 1) % ring.length];
                    const ex = a1[0] - a0[0], ez = a1[1] - a0[1], len = Math.hypot(ex, ez) || 1;
                    rmb.face4([a0[0], h, a0[1]], [a1[0], h, a1[1]], [i1[0], h + rise, i1[1]], [i0[0], h + rise, i0[1]], slate, [sg * ez / len, 1.2, -sg * ex / len]);
                }
                const { pts, tris } = triangulate(inner);
                if (tris.length) rmb.flatPoly(pts, tris, h + rise, shadeRgb(slate, 0.85), 0.1, -1);
            } else {
            const { pts, tris } = triangulate(ring);
            if (tris.length) rmb.flatPoly(pts, tris, h, b.style === 'glass' && !b.roofColour ? rgb('#3b4a57') : flatRoofCol, 0.1, -1);
            }
            // parapet line + rooftop clutter on large flat roofs
            if (b.area > 250 && h > 9 && b.style !== 'house') {
                const s = Math.sqrt(b.area) * 0.18;
                const x = b.c[0] + (brng() - 0.5) * s, z = b.c[1] + (brng() - 0.5) * s, w = clamp(s, 2, 7), d = clamp(s * 0.8, 2, 6), angle = brng() * 3;
                if (pointInPolygon(x, z, ring) && polyDist(x, z, ring) > Math.hypot(w, d) / 2) mb.box(x, h, z, w, 2.2, d, angle, shadeRgb(flatRoofCol, 1.15));
            }
            if (b.roof === 'dome') { const r = clamp(Math.sqrt(b.area) * 0.28, 3, 14); rmb.geo(props().sphere, b.c[0], h, b.c[1], 0, r, r * 0.9, r, rgb(b.style === 'church' ? '#7a8a8f' : '#8c9aa3')); }
        }
        if (b.roofProfile && b.style === 'church' && sourceRoof && !builtRoof) { // (r3-look-11: Orthodox naos / pronaos towers on estimated church roofs, worship.js)
            const sid = data.buildingIds?.[b.derivedFrom ?? b.i], plan = worshipTowerPlan(b, sid, (x, z) => { try { return sourceRoof.heightAt(x, z); } catch { return null; } });
            const wa = roofProfileAudit.worshipTowers ||= { churches: 0, towers: 0, skipped: {} };
            if (plan.towers.length) { wa.churches++; wa.towers += emitWorshipTowers(mb, rmb, plan, wallCol, tile, rgb, sid, b.roofColour); } else { wa.skipped[plan.reason] = (wa.skipped[plan.reason] || 0) + 1; (wa.unknownIds ||= []).length < 40 && plan.reason === 'rite:unknown' && wa.unknownIds.push(sid); }
        }
        if (!b.roofProfile && b.style === 'church' && b.area > 120 && !b.holes.length && worshipHasTowerTag(data.buildingSourceTags?.[data.buildingIds?.[b.derivedFrom ?? b.i]])) { // (a cupola only where the source tags a tower / dome) // a generic centroid cupola cannot span a courtyard
            const r = clamp(Math.sqrt(b.area) * 0.12, 1.5, 4);
            mb.box(b.c[0], h, b.c[1], r * 2, r * 2.4, r * 2, 0, wallCol, tile);
            mb.geo(props().sphere, b.c[0], h + r * 2.4, b.c[1], 0, r * 1.05, r * 1.4, r * 1.05, rgb('#6f8f86'));
        }
        if (!officeWalls && !b.salonPlaque && !b.assembly && !b.passages?.length && h >= 5 && b.style !== 'church' && !AR && !carPark && !(b.flags & 32)) {
            dressing(addNearDetail, b, c.detail, brng, wallCol, h, y0, shop, yShop, floorH, bayW, ccw, flatRoofCol, local);
        }
        // roof edges, chimneys and the street entrance (building-fine-detail.js): the `fine` layer, medium and higher tiers only
        if (!modelledEaves && !memorial && !mausoleum && !builtRoof && !b.salonPlaque && !b.assembly && !surface && !b.passages?.length && h >= 2.6 && b.style !== 'church' && !AR && !carPark && !(b.flags & 32) && !b.cv) {
            const st = b.style, prof = b.roofProfile?.shape, lowProfile = b.roofProfile && b.h - h < 0.05;
            const pitchedRoof = b.roofProfile ? !!sourceRoof && !lowProfile && /^(gabled|hipped|pyramidal|half-hipped)$/.test(prof) : !b.holes.length && (b.roof === 'gabled' || b.roof === 'pyramid' || b.roof === 'hipped');
            const flatRoof = b.roofProfile ? prof === 'flat' || lowProfile : b.roof === 'flat' || b.holes.length > 0;
            const start = { ic: c.fine.ic, vc: c.fine.vc };
            const fine = emitFineDetail(c.fine, b, { ccw, eavesM: h, baseM: y0, wallCol, roofCol: pitchCol, pitched: pitchedRoof, US: city.id === 'seattle',
                coping: flatRoof && st !== 'glass' && (st === 'house' || st === 'plain' || h < 6), roofFaces: fineRoofFaces, gabledQuad: !b.roofProfile && b.roof === 'gabled' && ring.length === 4,
                roofTopM: b.roofProfile ? b.h : h + clamp(Math.sqrt(b.area) * 0.3, 1.2, 5), chimneys: !barbu && !bizetRoof && (st === 'house' || st === 'interwar' || st === 'eclectic') && h <= 16 && b.area > 45 && b.area < 700,
                door: !modelledEntry && b.minH <= 0 && st !== 'glass' && st !== 'shop' && b.area >= 30, bayW, shopFaces: shop ? (b.shopFaces || ring.map(() => true)) : null, streetFaces: streetFacing(b, ccw),
                rng: makeRng(seedI * 7919 + 29), blocked: (x, z) => !!buildingAt(x, z), polyDist });
            const fa = roofProfileAudit.fineDetail ||= { eaves: 0, coping: 0, chimneys: 0, doors: 0 };
            fa.eaves += fine.eaves; fa.coping += fine.coping; fa.chimneys += fine.chimneys; fa.doors += fine.door;
            clipBuildingDetails(c.fine, start, b);
        }
        // collision
        collision.push({ x: b.c[0], z: b.c[1], r: Math.max(...ring.map(([x, z]) => Math.hypot(x - b.c[0], z - b.c[1]))), poly: ring, holes: b.holes, passageSolids: builtRoof?.bands ?? b.passageSolids, sourceId: data.buildingIds?.[b.derivedFrom ?? b.i], derived: b.derivedFrom !== undefined, minH: b.minH, angle: 0, hw: (b.x1 - b.x0) / 2, hd: (b.z1 - b.z0) / 2, h: sourceRoof ? b.h : h, ...(sourceRoof ? { y0: b.minH, y1: b.h, roofHeightAt: sourceRoof.heightAt } : {}), poi: b.cv || undefined });
        if (sourceId === 'w1064205117' && distId === 'seatac' && city.id === 'seattle' && sourceRoof && !surface)
            emitCoolingRims(b, rmb, wallCol, collision[collision.length - 1], c.detail);
        if (distId === 'pipera' && sourceId === 'w38282995' && sourceRoof && b.reviewedHeight && !b.assembly && !b.overlapCut)
            emitHallVents(rmb, b, collision[collision.length - 1]);
        // facade sign
        // (2026-11-12: none on OSM building=construction — Automatica Ford, way/39348916, is a wrapped building site, its historic name is not a sign)
        // (fidelity pass: the Unirea car park was signed "Spălătorie Unirea Etaj 7") a business named for an upper floor is not the building's street sign
        if ((b.flags & 2) && b.name && (b.cvSign || b.area < 20000) && !AR?.signed && !modelledSign && b.poiSign == null && str(data.buildingInfo?.[b.i * 5] ?? -1) !== 'construction' && !/\betaj(ul)?\s*[1-9]/i.test(b.name)) addFacadeSign(b, h, shop, wallCol);
    }
    return {
        shops,
        finishBalconies() {
            for (const draw of balconies) draw();
            balconies.length = 0;
        },
        wallTris: wallTris,
    };
}

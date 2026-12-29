// Heights of buildings visible in two visits. See research/shared-centre.md.
// A survey may cover several bodies on one OSM outline. Use the street
// profile identified in the notes, preserving any source height or parts.
const oldTown='buc-old-town', park='cismigiu', palace='buc-parliament';
function site(pin,h,floors,roofShape,k,n,other,ax,az,bx,bz,home=false) {
    return { catalogue:pin, h, floors, roofShape, k, home, other,
        accepts(scene,b) {
            if (scene!==oldTown && scene!==other || b.k!==k || b.poly?.length!==n ||
                b.part || b.hasParts || b.minH!=null || b.minLv!=null || b.h!=null || b.lv!=null ||
                b.roof || b.roofTags || b.roofH!=null || b.estimatedRoof || b.estimatedHeight!=null ||
                b.estimatedLevels!=null) return false;
            const [x,z]=b.poly[0];
            return scene===oldTown ? x===ax && z===az : x===bx && z===bz;
        }
    };
}

export const SHARED_CENTRE = {
    w1151081656: site(2641,5,1,'hipped','yes',4,park,-337.5,-211.9,323.3,421.5), // Lipscani 9
    w1151081657: site(2606,9,2,'hipped','yes',4,park,-354.3,-269.9,306.5,363.4), // Domnița Anastasia 9
    w1151081658: site(2599,11,3,'hipped','yes',5,park,-360.7,-273.1,300.2,360.3), // Domnița Anastasia 11
    w1151081659: site(2592,6,2,'hipped','yes',5,park,-365.5,-274.1,295.4,359.3), // Brezoianu 8
    w1151081660: site(2490,18,4,'hipped','public',18,park,-223.1,-371.5,437.8,261.9), // Regina Elisabeta 29–31
    w1151081661: site(2495,14,3,'hipped','apartments',5,park,-305.9,-369.8,354.9,263.6), // Regina Elisabeta 33
    w1151081662: site(2497,24,8,'hipped','apartments',6,park,-318.1,-369.6,342.8,263.8), // Regina Elisabeta 35
    w1151081663: site(2500,13,3,'hipped','apartments',7,park,-332.7,-369.3,328.1,264.1), // Regina Elisabeta 37
    w1151081664: site(2502,13,4,'hipped','apartments',7,park,-346.8,-369.1,314.1,264.3), // Regina Elisabeta 39
    w1151202107: site(6152,10,3,'flat','yes',7,palace,-543.9,25.4,172.8,-413.5,true), // Vigilenței 1
    w1153352862: site(6108,3,1,'hipped','yes',4,palace,-321.9,286.8,394.8,-152.1), // Poenaru Bordea 2
    w1474146132: site(6041,13,4,'hipped','yes',6,palace,-483.3,267.7,233.3,-171.2,true), // Vânători 17
    w167231773: site(2610,25,9,'flat','apartments',7,park,-279,-306.2,381.8,327.2), // Eforiei 4–6
    w172051234: site(6159,6,2,'hipped','apartments',11,palace,-509.9,9.9,206.7,-429), // Sapienței 5–7
    w172051244: site(5677,10,3,'hipped','yes',11,palace,-551.5,20.1,165.1,-418.8,true), // Vigilenței 2–4
    w172051640: site(6128,10,3,'hipped','apartments',7,palace,-414.2,83.8,302.4,-355.2), // Poliției 3–5
    w172051642: site(6132,12,3,'hipped','yes',8,palace,-414.1,103.8,302.5,-335.1,true), // Poliției 5A
    w197738361: site(5931,10,2,'hipped','apartments',6,palace,-409.2,307.1,307.4,-131.9), // Sfinții Apostoli 44
    w594739463: site(5659,10,2,'hipped','house',4,palace,-409.5,361.4,307.1,-77.5), // Paul Orleanu 10
    w594739465: site(5858,10,3,'hipped','house',10,palace,-398.3,377.7,318.3,-61.2), // Paul Orleanu 8
    w594739467: site(5859,5,1,'hipped','house',6,palace,-386,353.9,330.7,-85), // Paul Orleanu 6A
    w76903342: site(5871,15,4,'hipped','yes',13,palace,-535.9,-29.3,180.7,-468.3,true), // Sapienței 6
    w76904580: site(5873,12,2,'hipped','yes',4,palace,-478,-16.9,238.6,-455.8), // Sapienței 4
    w79427454: site(2605,7,2,'hipped','yes',8,park,-354.3,-269.9,306.5,363.4), // Domnița Anastasia 7
};

// With no reliable survey, use the same type fallback as the adjacent
// visit. A coordinate hash would depend on which origin we started from.
export const UNMEASURED_OVERLAP = new Set([
    'r3086252','w1151081653','w1151081654','w1151202104','w1151202106',
    'w1234998210','w1456429009','w1456429010','w1473696219','w1473842924','w1473842925',
    'w1473938287','w1473951914','w1474146131','w1474146133','w1474146134','w161107842',
    'w163639757','w167231747','w167231761','w167231770','w167231775','w167231779',
    'w172051233','w172051236','w197560883','w197738512','w198264174','w198264204',
    'w198264234','w206047854','w244022294','w40819728','w53238148','w659661203',
    'w659661205',
]);

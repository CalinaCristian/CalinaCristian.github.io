// Catalog București street profiles. See research/old-town-inventory.md.
// This guard ties each review to the recorded footprint. A future extract
// can supply a roof, height or level count independently of the review.
function site(catalogue,h,floors,roofShape,k,n,x,z,parts) {
    return { catalogue,h,floors,roofShape,k,parts,
        matches(b) {
            return b.poly?.length===n && b.poly[0][0]===x && b.poly[0][1]===z &&
                b.roofH==null && !b.roofTags && !b.estimatedRoof && (!b.roof || b.roof===roofShape);
        }
    };
}

const agricola = [
    ...Array.from({length:12},(_,i)=>'w'+(657593276+i)), 'w657593291','w657599601',
    'w657642863','w657642865','w657642867','w657642869',
];
const bratianu39 = Array.from({length:8},(_,i)=>'w'+(658283881+i));

export const OLD_TOWN_PROFILES = {
    // Str. Nicolae Tonitza. The two courtyards share an iron fence, not a shop floor.
    w657648664: site(10909,6,2,'hipped','apartments',13,-173,142.2,[
        'w657648665','w657648666','w657648667','w657648668']),
    w657642920: site(15236,10,3,'hipped','yes',13,-176.2,100.4),
    w1456412452: site(15235,6,2,'hipped','yes',21,-149.6,130.1,[
        'w657642922','w657642924','w657642925','w657642926','w657642927',
        'w657642928','w657642929','w657642930','w657642931']),
    w658220781: site(14076,4,1,'hipped','yes',8,223,97.4), // Str. Covaci 16
    w658220790: site(13756,10,4,'hipped','yes',5,223,97.4), // Str. Covaci 14
    w658220784: site(14078,10,3,'hipped','yes',9,239.6,121.6,['w658220785','w658220787','w658220788']), // Șepcari 22
    w658204352: site(6939,13,4,'hipped','yes',7,287.6,68.3), // Str. Șepcari 10
    w658204355: site(6940,22,7,'hipped','yes',4,282,74.7), // Str. Șepcari 12–14
    w1456412455: site(11124,23,9,'hipped','yes',80,-186.1,107.4), // Calea Victoriei 2
    w657593275: site(10450,22,8,'hipped','yes',64,-122,168.9,agricola), // Splaiul Independenței 2k
    w658273535: site(6811,10,3,'skillion','apartments',5,282.7,-187.4), // Bd. I.C.Brătianu 14
    w1544405222: site(6806,28,9,'flat','house',35,294.6,99.4), // Bd. I.C. Brătianu 44 (scara A, B, C)
    w1473257050: site(6810,19,6,'flat','apartments',14,282.7,-187.4), // Bd. I.C.Brătianu 12
    w658267320: site(6818,31,10,'flat','apartments',29,308.1,214.3), // Bd. I.C.Brătianu 44 bis
    w229432024: site(6821,31,10,'flat','apartments',13,259.1,-287.9), // Bd. I.C.Brătianu 6
    w1448367604: site(6801,25,8,'hipped','apartments',11,360.1,186.2), // Bd. I.C. Brătianu 35
    w1524375502: site(6803,34,11,'flat','apartments',46,381.6,237.7,bratianu39), // Bd. I.C. Brătianu 39 (corp 1)
    w1370908329: site(11137,21,7,'flat','yes',7,-181.2,-206.7), // Calea Victoriei 17
    w1456390110: site(9994,24,9,'hipped','yes',7,-106.7,-259.3), // Calea Victoriei 22-24
    w1456390102: site(9658,18,5,'hipped','yes',42,-70.7,-293.1), // Str. Doamnei 4
    w32335381: site(9657,17,5,'hipped','yes',27,117.2,-282), // Str. Doamnei 11
    w1473273642: site(6898,8,3,'hipped','yes',26,240.6,-205.2), // Str. Doamnei 22
    r14317768: site(2512,18,5,'hipped','yes',95,76.3,-383.4), // Bd. Regina Elisabeta 5
    w1069684979: site(12846,7,3,'hipped','yes',5,391.9,-269.2), // Str. Colței 16
    w1069684980: site(12847,7,2,'hipped','yes',4,395.9,-270), // Str. Colței 18
    w1069684981: site(12848,6,2,'hipped','yes',4,399.4,-270.6), // Str. Colței 20
    w1069684983: site(12850,7,3,'hipped','yes',5,408.2,-271.8), // Str. Colței 24
    w1069679905: site(4088,16,5,'hipped','yes',13,408.7,-294.4), // Str. Slănic 2
    w1069679911: site(4085,10,3,'hipped','yes',4,424.7,-321.7), // Str. Slănic 10B
    w1069679912: site(4057,9,3,'hipped','yes',22,428.3,-327.9), // Str. Colței 7
    w1111615334: site(3475,16,6,'hipped','apartments',8,551,-129.2), // Calea Moșilor 80
    w1111615337: site(3476,8,2,'hipped','apartments',15,620.6,-130.1), // Calea Moșilor 82
    w1111615338: site(3477,6,2,'hipped','apartments',9,569.5,-158.3), // Calea Moșilor 84
    w657441143: site(11128,19,8,'hipped','yes',14,-137.6,-74.5), // Calea Victoriei 12A
    w1069684984: site(12851,7,2,'hipped','yes',5,412.9,-272.7), // Str. Colței 26
    w1069684998: site(13000,9,3,'hipped','yes',7,418.1,-232.3), // Str. Pătrașcu Vodă 7
    w658281423: site(6869,7,2,'hipped','yes',7,462.3,148.5), // Str. Bărăției 46-46B
    w658281424: site(6870,8,3,'hipped','yes',4,467.8,150.7), // Str. Bărăției 48
    w657568241: site(9636,19,6,'hipped','yes',30,-29,98.5,[
        'w1476179703','w1476179707','w1476179710','w1476179711','w1476179715','w1476179716',
        'w1476179720','w1476179721','w1479080369'
    ]), // Str. Franceză 9
    w1456790593: site(14532,13,4,'hipped','yes',16,43.7,-81.7,[
        'w657982415','w657982416','w657982417','w657982419','w657982420'
    ]), // Str. Smârdan 13
    r19931924: site(14533,26,8,'hipped','yes',16,48.2,-105,[
        'w657982422','w657982423','w657982424','w657982425'
    ]), // Str. Lipscani 29
    w1475160890: site(14531,22,7,'hipped','yes',14,49.1,-107.7,[
        'w657982412','w657982413','w657982414'
    ]), // Str. Smârdan 11
    r19924322: site(9661,18,5,'hipped','yes',19,-97,-97.9), // Str. Lipscani 16
    w1475160884: site(14530,10,4,'hipped','yes',16,43.1,-116.2,[
        'w657982410','w657982411'
    ]), // Str. Smârdan 9
    w1475160889: site(14477,10,3,'hipped','yes',14,93.7,-72.6,[
        'w657982475','w657982476','w657982478','w657982480','w657982482'
    ]), // Str. Lipscani 41
    w658171517: site(19478,10,4,'hipped','yes',4,136.8,-54), // Str. Lipscani 44
    w1476369523: site(9688,7,2,'hipped','yes',7,-129.9,88.8), // Str. Franceză 20
    w658171537: site(19481,10,3,'hipped','yes',6,144.4,-26.1), // Str. Lipscani 52
    w1435257674: site(17570,8,3,'hipped','yes',9,29.1,141), // Str. Franceză 46
    r19931887: site(14526,11,4,'hipped','yes',20,49.5,-140.3,[
        'w657982394','w657982395','w657982396','w657982397','w657982398','w657982399',
        'w657982400','w657982401','w657982402','w657982403','w657982404','w657982406',
        'w657982407'
    ]), // Str. Smârdan 5
    w657430483: site(9699,10,3,'hipped','yes',12,-142.4,79.4,[
        'w657430484','w657430485','w657430486','w657430487'
    ]), // Str. Ion C. Filitti 11
    w657430477: site(9692,10,3,'hipped','yes',8,-156.4,57,[
        'w657430478'
    ]), // Str. Franceză 12
    w1456790590: site(14522,13,5,'hipped','yes',26,59.5,-159.5,[
        'w657982387','w657982388','w657982389','w657982390','w657982391','w657982392',
        'w657982393'
    ]), // Str. Smârdan 3
    w1480458918: site(9697,20,6,'hipped','yes',14,-160.6,90,[
        'w657430473','w657430474','w657430475'
    ]), // Str. Ion C. Filitti 7
    w657642897: site(15233,10,4,'hipped','yes',19,-147.9,102.5,[
        'w657642898','w657642899','w657642900','w657642901','w657642902','w657642903',
        'w657642904','w657642907'
    ]), // Str. Ion C. Filitti 8
    r19817073: site(13910,19,7,'hipped','yes',25,95,204.7,[
        'w658253579','w658253580','w658253581','w658253582','w658253583','w658253584',
        'w658253585','w658253586','w658253587','w658253589','w658253590','w658253591'
    ]), // Str. Halelor 1
    r13411665: site(14518,19,7,'hipped','yes',27,107.4,-155.4,[
        'w657976541','w657976542','w657976543','w657976544','w657976545','w657976546',
        'w657976547','w657976548','w657982385','w657982386'
    ]), // Str. Doamnei 12
    w1449376513: site(13828,8,2,'hipped','yes',14,114.9,183.3,[
        'w658253613','w658253614','w658253615'
    ]), // Str. Franceză 56
    w1456911902: site(14228,5,2,'hipped','yes',4,218.9,-27.9), // Str. Gabroveni 47
    w1449376520: site(13913,12,4,'hipped','yes',21,124,211.1,[
        'w658253606','w658253607','w658253608','w658253609','w658253610','w658253611',
        'w658253612'
    ]), // Str. Halelor 5
    w1456808468: site(6382,16,5,'flat','yes',26,263.7,-2.8,[
        'w658180874','w658180876'
    ]), // Str. Lipscani 90
    w1151202082: site(10018,13,4,'hipped','yes',4,-290.8,-144.4), // Str. Mihai Vodă 1
    w1069685022: site(6862,19,7,'flat','yes',18,336.8,-187.1), // Str. Băniei 1
    w1069685020: site(6864,10,4,'flat','yes',5,358.5,-190.4), // Str. Băniei 5
    w1448367606: site(6935,16,5,'flat','yes',8,373.9,197.5), // Str. Patriei 23
    w1069684963: site(6891,16,6,'flat','yes',5,342.2,-260.8), // Str. Colței 8
    w1524459266: site(13443,10,3,'hipped','yes',6,432.2,47.4,[
        'w658516692','w658516693','w658516695','w658516696'
    ]), // Calea Moșilor 38
    w1524459263: site(13449,10,3,'hipped','yes',16,449.7,35.6,[
        'w658516710','w658516711','w658516713','w658516714','w658516715'
    ]), // Calea Moșilor 44
    w1069684994: site(12996,7,2,'hipped','yes',7,386.2,-232.6), // Str. Pătrașcu Vodă 3
    w1069684985: site(12912,7,3,'hipped','yes',5,392.7,-261.5), // Str. Mavrogheni 13
    w1071303636: site(4072,10,3,'hipped','yes',9,473.5,-281.8), // Str. G-ral Ion Emanoil Florescu 3
    w1173133005: site(4076,8,2,'hipped','yes',5,552.8,-368.4), // Str. Ivo Andric 1
};

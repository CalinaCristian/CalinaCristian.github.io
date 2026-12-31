// ARCEN addresses grouped in single OSM outlines. See research/route-profiles.md.
// Both district packs have the same vertex order. The Romană outline and the
// Floreasca first vertex identify the parcel before any roof subdivision.
// A decimal is a fraction along an edge. Interior junctions are shared by
// every adjacent face. Heights include the roof, rises are visual estimates.
export const bastilieiPlans = {
    w546500254: {
        address:'Ciprian Porumbescu 4 and 6',
        outline:[[262.57,-413.72],[264.97,-398.22],[280.15,-400.56],[277.75,-416.07]],
        floreasca:[-738.54,1375.5],
        style:'interwar',
        wings:[
            {pin:7561, points:[0.52,1,2,2.48], h:10, rise:1.43, rows:2, roof:'#89736a'},
            {pin:7564, points:[2.48,3,0,0.52], h:13, rise:2.34, rows:3, roof:'#796458', wall:'#a59a85'},
        ],
    },
    w245083610: {
        address:'Constantin Coandă 26–30 and Vasile Alecsandri 11',
        outline:[[208.34,-301.09],[207.73,-296.28],[205.56,-295.08],[205.56,-285.93],[206.17,-277.15],[215.93,-278.47],[218.58,-281.96],[242.91,-282.56],[243.16,-304.58],[228.46,-301.33],[228.75,-298.57],[220.77,-297.89],[220.15,-303.86]],
        floreasca:[-792.76,1488.14],
        joins:{A:[6,11,.565], B:['A',7.42,.374]},
        wings:[
            {pin:7849, points:[12.5,0,1,2,3,4,4.52], h:5, rise:1.04, rows:1, roof:'#975844', wall:'#d8944d'},
            {pin:7853, points:[4.52,5,6,'A',11,12,12.5], h:6, rise:1.49, rows:1, roof:'#a05b41'},
            {pin:7858, points:['B',7.42,8,9,10], h:7, rise:1.64, rows:1, roof:'#878987', wall:'#cabba1'},
            {pin:7859, points:[10,11,'A','B'], h:3, rise:0.34, rows:0, roof:'#93897b', wall:'#d49642'},
            {pin:7868, points:[6,7,7.42,'B','A'], h:10, rise:1.91, rows:2, roof:'#9e5d49', wall:'#d3b184'},
        ],
    },
    w583612399: {
        address:'Căderea Bastiliei 26',
        outline:[[446.25,-97.63],[432.39,-97.21],[419.73,-94.96],[420.29,-90.74],[420.67,-87.84],[432.73,-89.64],[446.35,-90.07]],
        floreasca:[-554.91,1691.6],
        wings:[
            {pin:8074, points:[1,2,3,4,5], h:8, rise:1.26, rows:2, roof:'#736760', wall:'#e4dfd8'},
            {pin:8081, points:[5,6,0,1], h:3, rise:0.44, rows:1, roof:'#817975'},
        ],
    },
    w583612405: {
        address:'Căderea Bastiliei 32 and the second building at 30',
        outline:[[419.18,-120.02],[424.74,-120.39],[424.53,-123.79],[437.43,-124.62],[438.29,-111.37],[419.81,-110.18],[419.33,-117.69]],
        floreasca:[-581.98,1669.2],
        wings:[
            {pin:8244, points:[4.36,5,6,0,1,2,2.48], h:10, rise:2.21, rows:2, roof:'#a5593d'},
            {pin:8750, points:[2.48,3,4,4.36], h:8, rise:1.43, rows:2, roof:'#ad6646', wall:'#c69970'},
        ],
    },
    w583614937: {
        address:'Căderea Bastiliei 38 and 40',
        outline:[[410.44,-155.51],[432.52,-163.05],[431.96,-166.36],[441.05,-169.43],[442.41,-165.93],[445.39,-167.42],[446.89,-161.46],[449.88,-162.74],[450.94,-157.64],[436.87,-153.81],[436.02,-156.78],[412.57,-148.69]],
        floreasca:[-590.72,1633.72],
        wings:[
            {pin:8255, points:[1,2,3,4,5,6,7,8,9,10], h:5, rise:0.94, rows:1, roof:'#865748'},
            {pin:8256, points:[10,11,0,1], h:6, rise:1.41, rows:1, roof:'#805846'},
        ],
    },
    w546500252: {
        address:'Anasonului 6 and 8',
        outline:[[316.45,-247.64],[317.08,-235.51],[334.27,-235.88],[334.49,-242.9],[324.12,-242.53],[324.04,-247.8]],
        floreasca:[-684.68,1541.59],
        wings:[
            {pin:8326, points:[1.42,2,3,4], h:8, rise:1.03, rows:2, roof:'#878580'},
            {pin:8327, points:[4,5,0,1,1.42], h:8, rise:1.16, rows:2, roof:'#807e75'},
        ],
    },
    w546500234: {
        address:'Anasonului 10 and Căderea Bastiliei 12',
        outline:[[307.71,-263.38],[323.05,-262.96],[322.84,-253.59],[307.71,-253.59]],
        floreasca:[-693.42,1525.84],
        wings:[
            {pin:8329, points:[0.51,1,2,2.49], h:8, rise:1.43, rows:2, roof:'#a3604a'},
            {pin:8330, points:[2.49,3,0,0.51], h:10, rise:0.79, rows:3, roof:'#6f6962'},
        ],
    },
    w583614932: {
        address:'Ion Slătineanu 4 and Căderea Bastiliei 16',
        outline:[[413.22,-226.24],[428.75,-230.9],[433.84,-213.93],[437.97,-215.16],[440.56,-206.54],[429.23,-203.14],[425.93,-214.12],[421.47,-212.78],[420.92,-214.58],[417.06,-213.43]],
        floreasca:[-587.94,1562.98],
        style:'interwar',
        wings:[
            {pin:8340, points:[6,7,8,9,0,0.5], h:11, rise:1.07, rows:3, roof:'#88827e'},
            {pin:8342, points:[2,3,4,5,6], h:10, rise:1.03, rows:3, roof:'#7c7774', wall:'#c3a348'},
            {pin:8343, points:[0.5,1,2,6], h:13, rise:0, rows:5, roof:'#97948c', wall:'#dfb33f'},
        ],
    },
    w171045073: {
        address:'Căderea Bastiliei 56–60',
        outline:[[391.55,-271.14],[377.91,-269.92],[385.32,-242.93],[387.09,-243.15],[389.49,-231.79],[408.39,-236.58],[404.21,-248.04],[403.47,-250.02],[395.96,-248.05],[396.17,-250.55],[397.63,-251.38]],
        floreasca:[-609.59,1518.09],
        style:'interwar',
        wings:[
            {pin:8714, points:[1.44,2,3,4,5,6,7,8,9,10,10.45], h:22, rise:0.81, rows:7, roof:'#817e78'},
            {pin:8715, points:[10.45,0,1,1.44], h:12, rise:1.05, rows:3, roof:'#85827b', wall:'#979183'},
        ],
    },
    w1476640706: {
        address:'Căderea Bastiliei 62–66',
        outline:[[368.08,-290.03],[370.01,-283.15],[372.6,-283.58],[373.43,-280.09],[371.15,-279.67],[374.25,-269.6],[377.91,-269.92],[391.55,-271.14],[392.59,-271.24],[392.17,-282.34],[396.61,-282.85],[396.3,-289.85],[380.94,-288.31],[380.43,-291.71]],
        floreasca:[-633.06,1499.19],
        style:'interwar',
        wings:[
            {pin:8717, points:[4.32,5,6,7,8,8.46], h:18, rise:1.09, rows:5, roof:'#706d6d'},
            {pin:8720, points:[2,3,4,4.32,8.46,9], h:20, rise:0, rows:8, roof:'#9c9185', wall:'#555961'},
            {pin:8721, points:[9,10,11,12,13,0,1,2], h:20, rise:0, rows:8, roof:'#99958c', wall:'#d9d5cf'},
        ],
    },
    w583614938: {
        address:'Căderea Bastiliei 72 and 72B',
        // The business at 72B is present in the Romană pack. Its point is
        // inside the parcel, so use the midpoint of the 72B frontage.
        shopEdge:1, shopFaceAt:[44.45141,26.09559],
        outline:[[354.49,-350.51],[347.66,-349.45],[353,-330.52],[365.91,-331.47],[366.43,-338.81],[373.03,-339.02],[373.46,-333.71],[387.74,-334.55],[387.95,-340.3],[376.65,-339.88],[376.44,-343.5],[361.09,-342.85],[361.09,-346.04]],
        floreasca:[-646.65,1438.71],
        wings:[
            {pin:8724, points:[1.42,2,3,4,5,10,11], h:10, rise:1.01, rows:3, roof:'#898483', wall:'#c9c1b8'},
            {pin:8725, points:[5,6,7,8,9,10], h:7, rise:1.35, rows:2, roof:'#7e8080', wall:'#a99e92'},
            {pin:8726, points:[11,12,0,1,1.42], h:8, rise:1.86, rows:2, roof:'#924437'},
        ],
    },
    w546500262: {
        address:'Căderea Bastiliei 49 and 51',
        outline:[[336.7,-315.3],[341.31,-315.68],[340.03,-324.41],[346,-325.67],[350.55,-307.44],[337.12,-306.16]],
        floreasca:[-664.44,1473.92],
        wings:[
            {pin:8827, points:[3.5,4,5,0,1], h:5, rise:1.12, rows:1, roof:'#8c5146'},
            {pin:8829, points:[1,2,3,3.5], h:8, rise:1.71, rows:2, roof:'#908a81', wall:'#c4a472'},
        ],
    },
    w583614933: {
        address:'Căderea Bastiliei 57 and Grigore Alexandrescu 76',
        outline:[[304.5,-369.56],[306,-363.81],[312.94,-365.62],[319.42,-364.88],[321.98,-354.67],[332.85,-356.58],[329.44,-371.47],[327.31,-374.88],[324.97,-376.37],[310.69,-373.6],[311.54,-371.26]],
        floreasca:[-696.62,1419.67],
        wings:[
            {pin:8832, points:[3,4,5,5.63], h:8.2, rise:0.94, rows:2, roof:'#915443'},
            {pin:8856, points:[5.63,6,7,8,9,10,0,1,2,3], h:11, rise:1.42, rows:3, roof:'#716663', wall:'#af9d89'},
        ],
    },
};

// The district record and the collision bounds use the tallest roof. The
// per-wing faces are built only after checking the decoded OSM geometry.
export const bastilieiProfiles = Object.fromEntries(Object.entries(bastilieiPlans).map(([id,p])=>{
    const tallest=p.wings.reduce((a,b)=>a.h>=b.h ? a : b);
    return [id,{
        h:tallest.h, levels:tallest.rows, style:p.style || 'eclectic',
        ...(p.shopFaceAt && {shopFaceAt:p.shopFaceAt}),
        sourceType:'arcen', ...(tallest.rise ? {roofShape:'hipped',riseM:tallest.rise} : {roof:'flat'}),
        note:p.address+'. ARCEN '+p.wings.map(w=>w.pin).join(', ')+'. Separate roofs on one outline.',
    }];
}));

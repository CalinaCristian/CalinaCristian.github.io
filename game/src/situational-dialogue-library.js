// Original game dialogue. Culture/place references are conversational observations,
// never a claim about an actual person's identity or a current business/event.
// Stable IDs are group + row number: append rows; do not reorder published rows.
// Bucharest tone, themes and sources: game/research/bucharest-street-humour.md.
export const SITUATIONAL_DIALOGUE_VERSION = 1;
const lines = [];
function group(id, rule, rows) {
 for (let i=0;i<rows.length;i++) {
  const row=rows[i], t=Array.isArray(row)?row[0]:row, en=Array.isArray(row)?row[1]:'';
  lines.push(Object.freeze({id:`${id}.${String(i+1).padStart(2,'0')}`,t,en,...rule,
   kinds:Object.freeze([...rule.kinds]),roles:Object.freeze([...rule.roles]),relations:Object.freeze([...rule.relations]),
   ...(rule.places?{places:Object.freeze([...rule.places])}:{}),...(rule.hours?{hours:Object.freeze([...rule.hours])}:{}),
   ...(rule.facts?{facts:Object.freeze({...rule.facts})}:{}),...(rule.calendar?{calendar:Object.freeze({...rule.calendar})}:{}),
  }));
 }
}
const heard={kinds:['player-honk','npc-honk'],roles:['driver','pedestrian'],relations:['witness','recipient']};
const ambient={kinds:['ambient','greeting'],roles:['driver','pedestrian','staff'],relations:['source','conversant']};
const vehicle={kinds:['collision'],roles:['driver'],relations:['participant'],facts:{contact:true,collisionType:'vehicle'}};
const witness={kinds:['collision'],roles:['driver','pedestrian','staff'],relations:['witness'],facts:{contact:true,collisionType:'vehicle'}};
const waiting={kinds:['waiting'],roles:['driver'],relations:['source'],facts:{queued:true}};

group('buc.player.driver',{locale:'bucharest',kinds:['player-honk'],roles:['driver'],relations:['witness','recipient']},[
 ['Ce claxonezi, șefu’? Nici Waze nu știe pe unde s-o iau.','Why the horn, boss? Even Waze doesn’t know which way I should go.'],
 ['Te-am auzit. Și gândurile mele te-au auzit.','I heard you. So did my thoughts.'],
 ['Claxonează mai tare, poate se face verde!','Honk louder, maybe it’ll turn green!'],
 ['Unde te grăbești, boss? Se răcesc sarmalele?','What’s the rush, boss? Are the cabbage rolls getting cold?'],
 ['Stai liniștit, tot la același semafor ne vedem.','Relax, we’ll meet again at the very same light.'],
 ['Am văzut verdele, n-am apucat să clipesc!','I saw the green, I just didn’t get to blink!'],
 ['Zbor imediat, stai să-mi desfac aripile.','I’ll fly in a second, let me unfold my wings.'],
 ['Ai claxon de BMW și răbdare de taximetrist.','A BMW’s horn and a cabbie’s patience.'],
 ['Lasă, că și eu claxonam la vârsta ta.','Never mind, I used to honk too at your age.'],
 ['Dacă mergea cu claxonul, ajungea Bucureștiul la mare.','If honking worked, Bucharest would have reached the seaside by now.'],
]);
group('buc.player.ped',{locale:'bucharest',kinds:['player-honk'],roles:['pedestrian','staff'],relations:['witness','recipient']},[
 ['Pe zebră sunt, șefu’, nu pe pistă!','I’m on a zebra crossing, boss, not a runway!'],
 ['Claxonezi degeaba, n-am marșarier.','Honk all you like, I don’t have reverse.'],
 ['Ușurel, că nu pleacă Bucureștiul nicăieri.','Easy, Bucharest isn’t going anywhere.'],
 ['M-ai speriat de mi-a sărit covrigul din mână!','You scared the pretzel right out of my hand!'],
 ['Trec acum, că la anul iar schimbă bordurile.','I’m crossing now; next year they’ll be replacing the kerbs again.'],
 ['Pe vremea mea se claxona doar la nunți.','In my day you only honked at weddings.'],
 ['Dă-mi o clipă, am sacoșele pline.','Give me a second, my shopping bags are full.'],
 ['Ce-i, s-a dat verde la nervi?','What, did the light turn green for tempers?'],
 ['Mai încet, că trezești tot blocul!','Keep it down, you’ll wake the whole block!'],
 ['Te văd, te aud, tot pe jos merg.','I see you, I hear you, I’m still on foot.'],
]);
group('buc.npc.source',{locale:'bucharest',kinds:['npc-honk'],roles:['driver'],relations:['source']},[
 ['Verde, dom’le! Verde!','Green, sir! Green!'],
 ['Hai, că se face iar roșu și ne prinde Paștele aici!','Come on, it’ll go red again and Easter will find us still here!'],
 ['Ăsta a fost claxonul scurt. Cel lung vine cu faruri.','That was the short honk. The long one comes with flashing headlights.'],
 ['N-am nimic cu tine, am ceva cu ziua de luni.','Nothing against you, it’s Monday I have a problem with.'],
 ['Scuze, mi-a scăpat mâna pe claxon. A treia oară.','Sorry, my hand slipped onto the horn. For the third time.'],
 ['Hai, șefu’, că verdele ăsta nu ține cât postul!','Come on, boss, this green doesn’t last as long as Lent!'],
 ['La noi, claxonul e „bună ziua”.','Round here, the horn means “good day”.'],
 ['Atât am avut de zis. Restul îl zic în mașină.','That’s all I had to say. The rest I’ll say inside the car.'],
]);
group('buc.horn.witness',{locale:'bucharest',...heard},[
 ['Ăsta-i Bucureștiul: întâi claxonul, apoi „bună ziua”.','That’s Bucharest: the horn first, “good day” second.'],
 ['Cine claxonează așa are ori nuntă, ori nervi.','Anyone honking like that has either a wedding or a temper.'],
 ['Claxoane ca după meci. Cine a dat gol?','Honking like after a match. Who scored?'],
 ['Mai tare, că nu s-a auzit și la Ploiești!','Louder, they didn’t quite hear it in Ploiești!'],
 ['Mai încet, că iese administratorul de bloc!','Keep it down, or the building administrator will come out!'],
 ['Simț enorm și claxon monstruos.','“Enormous feeling and a monstrous horn”, as Caragiale almost wrote.'],
]);
group('buc.crash.driver',{locale:'bucharest',...vehicle},[
 ['Gata, facem amiabilă. Ai pix?','Right, we fill in the accident form. Got a pen?'],
 ['Nu-i nimic, se rezolvă. La noi totul se rezolvă.','It’s nothing, it’ll get sorted. Here everything gets sorted.'],
 ['Stai să pun avariile, că așa se face.','Hang on, hazard lights on, that’s how it’s done.'],
 ['Eu am asigurare. Sper că și tu.','I’ve got insurance. I hope you have too.'],
 ['Era zgâriată și înainte, dar acum are poveste.','It was scratched before, but now it has a story.'],
 ['Hai pe dreapta, că se strânge lumea ca la spectacol.','Let’s pull over, a crowd is gathering as if it’s a show.'],
 ['Merge și așa… dar hai să întrebăm un tinichigiu.','“It’ll do”… but let’s ask a panel beater.'],
 ['Te uitai în oglindă sau în telefon?','Were you looking in the mirror or at your phone?'],
 ['Cu calm, șefu’. Tabla se îndreaptă, nervii mai greu.','Easy, boss. Metal straightens out; nerves take longer.'],
 ['Știu eu un băiat care știe un băiat. Rezolvăm.','I know a guy who knows a guy. We’ll sort it.'],
]);
group('buc.crash.witness',{locale:'bucharest',...witness},[
 ['Am văzut tot. Dar nu mă puneți martor!','I saw everything. Just don’t make me a witness!'],
 ['Lăsați-i, că se înțeleg ei. Românul se descurcă.','Leave them, they’ll work it out. A Romanian always manages.'],
 ['Asta-i de amiabilă, nu de ceartă.','That’s one for the accident form, not for a row.'],
 ['S-a strâns lumea ca la urs.','A crowd has gathered as if for a show.'],
 ['Sunt toți bine? Atunci restul e tablă.','Is everyone all right? Then the rest is only metal.'],
 ['Uite, de-aia merg eu cu metroul.','See, that’s why I take the metro.'],
]);
group('buc.crash.bobita',{locale:'bucharest',kinds:['collision'],roles:['driver','pedestrian'],relations:['participant','witness'],facts:{contact:true,collisionType:'vehicle'}},[
 ['Ce-ai făcut, Bobiță?','What have you done, Bobiță?'],
]);
group('buc.crash.local',{locale:'bucharest',...vehicle},[
 ['Ce-ai făcut, Bobiță? Aici era bandă, nu pistă de popice!','What happened, Bobiță? This is a lane, not a bowling alley!'],
 ['Ușor, nea Gică! Nu se termină Bucureștiul la semaforul ăsta.','Easy, nea Gică! Bucharest doesn’t end at this traffic light.'],
 ['Ai venit cu tot cu mașină la îmbrățișat?','Did you bring the whole car in for a hug?'],
 ['N-am comandat tamponare la pachet!','I didn’t order a takeaway fender-bender!'],
 ['Boss, stăteai în spatele meu ca la coadă la covrigi!','Boss, you were as close behind me as in the queue for pretzels!'],
 ['Bine că n-aveam ciorba pe bord.','Good thing I didn’t have soup on the dashboard.'],
 ['Oprim, verificăm, respirăm. După aia ne certăm politicos.','Stop, check, breathe. Then we can argue politely.'],
 ['M-ai apropiat de centru, dar nu așa voiam.','You got me closer to the centre, but that’s not how I meant it.'],
]);
group('buc.honk.local',{locale:'bucharest',...heard},[
 ['Am auzit, boss! S-a auzit până la Obor.','I heard you, boss! They heard that all the way in Obor.'],
 ['Claxonul nu-i telecomandă de semafor!','The horn isn’t a remote control for the lights!'],
 ['Stai că n-am buton de teleportare pe Dacie.','Hang on, my Dacia doesn’t have a teleport button.'],
 ['Băi, ai claxon sau fanfară de nuntă?','Is that a horn or an entire wedding brass band?'],
 ['Ce facem aici, repetiții pentru Revelion?','Are we rehearsing for New Year’s Eve here?'],
 ['Verde se face și fără coloană sonoră.','It’ll turn green without a soundtrack too.'],
]);
group('buc.crash.person',{locale:'bucharest',kinds:['collision'],roles:['driver','pedestrian','staff'],relations:['participant','witness'],facts:{contact:true,collisionType:'pedestrian'}},[
 ['Opriți. Are nevoie cineva de ajutor?','Stop. Does anyone need help?'],
 ['Lăsați puțin spațiu, vă rog.','Please give them some space.'],
 ['Verificăm persoana mai întâi.','Check on the person first.'],
 ['Poate cineva să ceară ajutor dacă este nevoie?','Can someone call for help if needed?'],
]);
group('buc.crash.static',{locale:'bucharest',kinds:['collision'],roles:['driver','pedestrian'],relations:['participant','witness'],facts:{contact:true,collisionType:'static'}},[
 ['Stâlpul avea prioritate.','The pole had right of way.'],
 ['Ieri nu era acolo. Jur!','That wasn’t there yesterday. I swear!'],
 ['Cine a pus bordura asta nouă fix aici?','Who put this new kerb right here?'],
 ['Lasă, merge și așa. Puțin mai strâmb.','Never mind, it’ll do. Just a bit more crooked.'],
]);
group('buc.wait',{locale:'bucharest',...waiting},[
 ['Coadă ca pe vremuri, doar că acum avem aer condiționat.','A queue like the old days, only now with air conditioning.'],
 ['Până trecem noi de aici, termină ăștia și Centura.','By the time we get through, they’ll have finished the ring road too.'],
 ['Pe jos ajungeam mai repede, dar am plătit benzina.','Walking would be faster, but I’ve paid for the petrol.'],
 ['„Zece minute”, a zis Waze. Acum o oră.','“Ten minutes”, Waze said. An hour ago.'],
 ['Stăm. Că doar n-o să mergem.','We sit. It’s not as if we were going to move.'],
 ['Trei benzi și un singur gând: cine blochează intersecția?','Three lanes and one thought: who’s blocking the junction?'],
]);
group('buc.signal.green',{locale:'bucharest',...waiting,facts:{queued:true,speakerSignal:'green'}},[
 ['Verde! Hai, că ăsta ține cât o reclamă.','Green! Come on, this one lasts as long as an advert.'],
 ['S-a făcut verde. Aștept claxonul din spate, ca de obicei.','It’s green. Waiting for the horn behind me, as usual.'],
]);
group('buc.signal.red',{locale:'bucharest',...waiting,facts:{queued:true,speakerSignal:'red'}},[
 ['Roșu. Nu galben, nu „auriu”. Roșu.','Red. Not amber, not “golden”. Red.'],
 ['Iar roșu. Semaforul ăsta mă cunoaște deja.','Red again. This light knows me by now.'],
]);
group('buc.walk.signal',{locale:'bucharest',...heard,roles:['pedestrian'],facts:{speakerWalkSignal:'walk'}},[
 ['Am verde la pietoni, șefu’! Uită-te la semafor!','I’ve got the green man, boss! Look at the light!'],
 ['Verdele meu, zebra mea, răbdarea ta.','My green, my crossing, your patience.'],
 ['Am verde, frate!','I’ve got the green, mate!'],
]);
group('buc.ambient',{locale:'bucharest',...ambient},[
 ['Un covrig cald rezolvă jumate din probleme.','A warm pretzel solves half your problems.'],
 ['Ce fac? Bine, nu mă plâng… deși aș avea de ce.','How am I? Fine, can’t complain… though I could.'],
 ['Am ieșit cinci minute. Acum o oră.','I popped out for five minutes. An hour ago.'],
 ['Iar au spart strada. Anul ăsta se poartă borduri noi.','They’ve dug up the street again. New kerbs are in fashion this year.'],
 ['Închide geamul, că te trage curentul!','Shut the window, the draught will get you!'],
 ['Vorba aia: merge și așa.','As the saying goes: it’ll do.'],
 ['Bucureștiul e frumos. Mai ales când găsești loc de parcare.','Bucharest is lovely. Especially when you find a parking space.'],
 ['Am lăsat mașina pe avarii. Cinci minute, promit.','I left the car on its hazard lights. Five minutes, I promise.'],
]);
group('buc.oldtown',{locale:'bucharest',...ambient,places:['old-town','lipscani']},[
 ['În Centrul Vechi intri pentru o bere și ieși cu trei prieteni noi.','You go into Old Town for one beer and leave with three new friends.'],
 ['Pe Lipscani, tocurile și piatra cubică nu s-au împăcat niciodată.','On Lipscani, high heels and cobblestones have never made peace.'],
 ['„Încă cinci minute” în Centrul Vechi înseamnă „până dimineață”.','“Five more minutes” in Old Town means “until morning”.'],
 ['Caragiale ar fi găsit aici material pentru încă zece schițe.','Caragiale would have found material here for ten more sketches.'],
]);
group('buc.carusel',{locale:'bucharest',...ambient,places:['carusel']},[
 ['Am intrat pentru o carte. Am ieșit cu cinci și fără salariu.','I went in for one book. I came out with five and no salary.'],
 ['Aici vii pentru cărți și rămâi pentru poze.','You come here for the books and stay for the photos.'],
 ['Cititul e sănătos. Portofelul meu are altă părere.','Reading is healthy. My wallet disagrees.'],
 ['Zic că doar răsfoiesc. Așa am zis și data trecută.','I say I’m only browsing. That’s what I said last time.'],
]);
group('buc.freddo',{locale:'bucharest',...ambient,places:['freddo']},[
 ['Dansez ca la nuntă: cu suflet și fără tehnică.','I dance like at a wedding: all heart, no technique.'],
 ['Încă o melodie și plec. A treia oară zic asta.','One more song and I’m off. Third time I’ve said that.'],
 ['Dacă pun „Dragostea din tei”, nu mai răspund de mine.','If they play “Dragostea din tei”, I’m not responsible for what happens.'],
 ['Mâine am treabă. Dar mâine e mâine.','I’ve got work tomorrow. But tomorrow is tomorrow.'],
]);
group('buc.arc',{locale:'bucharest',...ambient,places:['arc-de-triumf']},[
 ['„Micul Paris”, zic unii. Parisul n-are atâtea mașini pe avarii.','“Little Paris”, some say. Paris doesn’t have this many cars on hazard lights.'],
 ['Ca la Paris, doar că în sensul giratoriu intri cu emoții.','Just like Paris, only you enter the roundabout with your heart in your mouth.'],
 ['Arcul e al nostru. Traficul din jur, tot al nostru, din păcate.','The Arch is ours. So is the traffic around it, sadly.'],
 ['De 1 Decembrie aici e parada. În rest, parada mașinilor.','On 1 December the parade is here. The rest of the year, it’s a parade of cars.'],
]);
group('buc.cismigiu',{locale:'bucharest',...ambient,places:['cismigiu']},[
 ['În Cișmigiu, pensionarii joacă table și comentează guvernul. Simultan.','In Cișmigiu, pensioners play backgammon and review the government. At the same time.'],
 ['O bancă, un covrig și un porumbel care vrea jumate.','A bench, a pretzel and a pigeon who wants half.'],
 ['Aici vin să nu fac nimic. Și mă pricep.','I come here to do nothing. And I’m good at it.'],
 ['Barca pe lac: romantism cu vâsle și ceartă pe direcție.','A boat on the lake: romance with oars and an argument about the steering.'],
]);
group('buc.pipera',{locale:'bucharest',...ambient,places:['pipera','hermes','bob-tower']},[
 ['Corporatist în Pipera: două ore în trafic, opt în ședințe.','Office life in Pipera: two hours in traffic, eight in meetings.'],
 ['Zic „call”, „deadline” și „meeting”. Bunica zice să vorbesc românește.','I say “call”, “deadline” and “meeting”. Grandma says to speak Romanian.'],
]);
group('buc.romana',{locale:'bucharest',...ambient,places:['romana']},[
 ['Ne vedem la Romană. Toată lumea se vede la Romană.','Meet you at Romană. Everybody meets at Romană.'],
 ['La Romană, peronul de metrou e mai îngust decât răbdarea mea.','At Romană, the metro platform is narrower than my patience.'],
]);
group('buc.morning',{locale:'bucharest',...ambient,hours:[5,11]},[
 ['Bună dimineața! Fără cafea nu vorbesc nici cu semaforul.','Good morning! Without coffee I don’t even talk to the traffic light.'],
 ['Cine se scoală de dimineață… stă mai mult în trafic.','The early riser… sits longer in traffic. (A twist on the proverb.)'],
]);
group('buc.night',{locale:'bucharest',...ambient,hours:[22,5]},[
 ['La ora asta mai circulă doar taxiurile și gândurile.','At this hour only taxis and thoughts are still on the move.'],
 ['Noapte bună! Mâine o luăm de la capăt, tot pe aici.','Good night! Tomorrow we start all over, right here.'],
]);
group('buc.rain',{locale:'bucharest',...ambient,weather:'rain'},[
 ['Plouă cu găleata. Fix azi am spălat mașina.','It’s bucketing down. Of course I washed the car today.'],
 ['Două picături și tot Bucureștiul merge cu zece la oră.','Two drops of rain and all of Bucharest drives at ten an hour.'],
]);
group('buc.snow',{locale:'bucharest',...ambient,weather:'snow'},[
 ['A nins. Iarna i-a luat iar prin surprindere pe ăștia.','It snowed. Winter has caught the authorities by surprise again.'],
 ['Iarna nu-i ca vara, vorba aia.','“Winter isn’t like summer”, as the saying goes.'],
]);
group('buc.hot',{locale:'bucharest',...ambient,minTemperatureC:28},[
 ['Căldură mare, monșer!','“Terrible heat, mon cher!” (Caragiale)'],
 ['E așa de cald că se topește asfaltul. Și răbdarea.','It’s so hot the asphalt is melting. So is my patience.'],
]);
group('buc.cold',{locale:'bucharest',...ambient,maxTemperatureC:2},[
 ['E un frig de crapă pietrele.','It’s cold enough to crack stones.'],
 ['Pune-ți căciula, că răcești! Așa zicea bunica.','Put your hat on or you’ll catch cold! As grandma used to say.'],
]);
group('buc.martisor',{locale:'bucharest',...ambient,calendar:{month:3,day:1}},[
 ['Un mărțișor! Se poartă până înflorește primul pom.','A mărțișor! You wear it until the first tree blossoms.'],
 ['O primăvară frumoasă! Și un mărțișor, să poarte noroc.','A lovely spring to you! And a mărțișor for luck.'],
]);
group('buc.december',{locale:'bucharest',...ambient,calendar:{month:12,day:1}},[
 ['La mulți ani de 1 Decembrie!','Happy Romanian National Day!'],
 ['De 1 Decembrie: fasole cu cârnați și drumuri bune.','For 1 December: beans with sausages and safe travels.'],
]);

group('buc.classic.honked',{locale:'bucharest',kinds:['player-honk'],roles:['driver'],relations:['witness','recipient']},[
 ['Claxonezi la mine?!','You’re honking at me?!'],
 ['Băi, nene!','Hey, mister!'],
 ['Ai luat carnetul la tombolă?','Did you win your licence in a raffle?'],
 ['Hai, că nu e Formula 1!','Easy, this isn’t Formula 1!'],
]);
group('buc.classic.npc',{locale:'bucharest',kinds:['npc-honk'],roles:['driver'],relations:['source']},[
 ['Hai, mișcă!','Come on, move!'],
 ['Ce faci, dormi?!','What are you doing, sleeping?!'],
 ['Mută căruța!','Move that cart!'],
 ['Dă-te, că întârzii!','Out of the way, I’m late!'],
 ['De ce nu merge?!','Why isn’t it moving?!'],
 ['Haaaai odată!','Come ooon already!'],
 ['Claxonez eu, poate pornește.','I’ll honk, maybe that gets it going.'],
 ['Încă 10 minute și ajung la birou… mâine.','Ten more minutes and I’m at the office… tomorrow.'],
]);
group('buc.classic.crash',{locale:'bucharest',...vehicle},[
 ['Unde ți-ai luat carnetul, la Obor?!','Where did you get your licence, at the Obor market?!'],
 ['Ce, ai cumpărat carnetul?!','What, did you buy your licence?!'],
 ['Chem poliția, să știi!','I’m calling the police, just so you know!'],
 ['Mașina e nouă, băi!','The car is new, man!'],
 ['Facem amiabila sau ce facem?','Do we fill in the accident form or what?'],
 ['Doamne ferește, ce șofer!','God help us, what a driver!'],
 ['Vezi că plătești tu, eu nu dau un leu!','You’re paying, I’m not giving a single leu!'],
 ['Te-a lovit soarele în cap?!','Did the sun get to your head?!'],
 ['Ce-ai făcut, mă?!','What have you done, man?!'],
 ['Scoate asigurarea!','Get your insurance papers out!'],
 ['Dă-te jos să vezi ce-ai făcut!','Get out and look at what you did!'],
 ['Mă, tu vezi pe unde mergi?!','Do you even look where you’re going?!'],
]);
group('buc.classic.ped',{locale:'bucharest',kinds:['player-honk'],roles:['pedestrian','staff'],relations:['witness','recipient']},[
 ['Ce claxonezi, mă?!','What are you honking for?!'],
 ['Las-o mai moale, șefu’!','Take it easy, boss!'],
 ['Vezi că trec, nu zbor!','I’m crossing, I can’t fly!'],
 ['Nebunul de la volan…','The lunatic behind the wheel…'],
 ['Și ce, să mă urc în copac?','So what, should I climb a tree?'],
 ['Doamne, ce grabă pe ei…','Lord, what a rush they’re all in…'],
]);

group('sea.player.driver',{locale:'seattle',kinds:['player-honk'],roles:['driver'],relations:['witness','recipient']},[
 'Message received. My dashboard has no reply-all button.',
 'Was that the express version of hello?',
 'The horn has excellent projection. The conversation needs work.',
 'That notification came with surround sound.',
 'I heard you. So did my entire to-do list.',
 'No need to put the sentence in all caps.',
 'One honk is plenty of punctuation.',
 'My coffee and I both noticed.',
]);
group('sea.player.ped',{locale:'seattle',kinds:['player-honk'],roles:['pedestrian','staff'],relations:['witness','recipient']},[
 'My walking speed is a feature, not a setting.',
 'That startled the next three thoughts out of my head.',
 'A wave would also have reached me.',
 'I heard the horn. I’m still looking for the subtitle.',
 'The shoes don’t have a sport mode.',
 'That was a very emphatic hello.',
 'My imaginary headphones did not help.',
 'You’ve successfully interrupted a very small daydream.',
]);
group('sea.npc.source',{locale:'seattle',kinds:['npc-honk'],roles:['driver'],relations:['source']},[
 'One note. I’m resisting the extended edition.',
 'That’s the horn’s whole vocabulary.',
 'Message sent. Returning to indoor volume.',
 'All right, the horn has made its point.',
 'Short version. No podcast attached.',
 'That was my one-syllable announcement.',
]);
group('sea.horn.witness',{locale:'seattle',...heard},[
 'That horn is auditioning for the brass section.',
 'The street just acquired a notification sound.',
 'I was enjoying the acoustic version of my walk.',
 'Somewhere, a horn is having a very brief opinion.',
 'A horn is doing all the punctuation today.',
 'A little less volume would leave room for the conversation.',
]);
group('sea.crash.driver',{locale:'seattle',...vehicle},[
 'Let’s stop and check on everyone first.',
 'One thing at a time. People, then paperwork.',
 'Let’s take a breath before we take a look.',
 'The bumper did not put that on the calendar.',
 'We can pause the schedule for this.',
 'Let’s work out what happened before we work out a story.',
 'Okay. Stop, check, then talk.',
 'The bodywork has contributed enough to this conversation.',
]);
group('sea.crash.witness',{locale:'seattle',...witness},[
 'Give them some room to stop.',
 'Check on the people first.',
 'A little space will help more than a running commentary.',
 'Let’s keep the path clear while they check.',
 'This is a good moment for fewer horns.',
 'No need to turn this into a spectator meeting.',
]);
group('sea.crash.person',{locale:'seattle',kinds:['collision'],roles:['driver','pedestrian','staff'],relations:['participant','witness'],facts:{contact:true,collisionType:'pedestrian'}},[
 'Stop. Does anyone need help?',
 'Please give them some space.',
 'Check on the person first.',
 'Can someone call for help if needed?',
]);
group('sea.crash.static',{locale:'seattle',kinds:['collision'],roles:['driver','pedestrian'],relations:['participant','witness'],facts:{contact:true,collisionType:'static'}},[
 'Let’s stop and check before doing anything else.',
 'The obstacle kept its original appointment.',
 'That’s a good place to pause the schedule.',
 'One careful look before the next decision.',
]);
group('sea.wait',{locale:'seattle',...waiting},[
 'My next appointment is with patience.',
 'I could have outlined a very short novel by now.',
 'My coffee is getting a longer commute than planned.',
 'This is technically time away from my inbox.',
 'I’m treating this as an unscheduled intermission.',
 'Plenty of time to remember what I forgot.',
]);
group('sea.signal.green',{locale:'seattle',...waiting,facts:{queued:true,speakerSignal:'green'}},[
 'Green. One at a time still works.',
 'The light changed. Patience keeps its appointment.',
]);
group('sea.signal.red',{locale:'seattle',...waiting,facts:{queued:true,speakerSignal:'red'}},[
 'Red light. A tiny meeting with the dashboard.',
 'This red light has given my thoughts a head start.',
]);
group('sea.walk.signal',{locale:'seattle',...heard,roles:['pedestrian'],facts:{speakerWalkSignal:'walk'}},[
 'I have the walk signal. I’ll take it one step at a time.',
 'The walk signal sets my pace, not the horn.',
]);
group('sea.ambient',{locale:'seattle',...ambient},[
 'My ambitious plan is a walk followed by a snack.',
 'I’m taking the scenic route through my to-do list.',
 'Coffee is an excellent excuse to leave the house.',
 'No agenda. I’m testing the concept.',
 'A short walk is my favourite progress bar.',
 'I’ve put my phone in charge of doing nothing for a minute.',
]);
group('sea.pike',{locale:'seattle',...ambient,places:['pike-place']},[
 'Pike Place is a strong argument for leaving room in the bag.',
 'I came with a shopping list. It has become a suggestion.',
 'This market gives my snack budget a personality.',
 'One stroll, several deeply considered snack decisions.',
 'I’m trying to remember whether coffee counts as a souvenir.',
 'My market strategy is one careful lap and no promises.',
]);
group('sea.center',{locale:'seattle',...ambient,places:['seattle-center']},[
 'The Space Needle makes my to-do list look pleasantly small.',
 'Seattle Center is doing a good job of distracting me from email.',
 'A monorail is a very tidy way to commit to one direction.',
 'My sightseeing plan has acquired a vertical dimension.',
]);
group('sea.waterfront',{locale:'seattle',...ambient,places:['seattle-waterfront']},[
 'The waterfront is good at making a lunch break feel official.',
 'My plan for the water is to look at it for a while.',
 'I’ve scheduled absolutely nothing on the other side of this view.',
 'A walk by the water is my preferred loading screen.',
]);
group('sea.morning',{locale:'seattle',...ambient,hours:[5,11]},[
 'Morning. My first useful thought is still brewing.',
 'Good morning. I’m starting with the walking part.',
]);
group('sea.night',{locale:'seattle',...ambient,hours:[22,5]},[
 'At this hour my ambitious plan is a smaller plan.',
 'A late walk gives the day a little room at the end.',
]);
group('sea.rain',{locale:'seattle',...ambient,weather:'rain'},[
 'The rain has joined the conversation.',
 'Rain is a good reason to keep the coffee plan simple.',
]);
group('sea.snow',{locale:'seattle',...ambient,weather:'snow'},[
 'It’s snowing. I’m giving each step its own appointment.',
 'Snow has a way of editing the day’s itinerary.',
]);
group('sea.hot',{locale:'seattle',...ambient,minTemperatureC:28},[
 'It’s hot. Water gets first place on the schedule.',
 'In this heat, my sightseeing ambitions prefer shade.',
]);
group('sea.cold',{locale:'seattle',...ambient,maxTemperatureC:2},[
 'It’s cold enough to make a warm drink sound like a plan.',
 'Cold day. I’m keeping the conversation warm.',
]);
group('sea.july',{locale:'seattle',...ambient,calendar:{month:7,day:4}},[
 'Happy Fourth. Wishing you a safe trip through the day.',
 'Fourth of July plan: good company and room to breathe.',
]);

group('bel.player.driver',{locale:'bellevue',kinds:['player-honk'],roles:['driver'],relations:['witness','recipient']},[
 'That was a very detailed one-note message.',
 'Notification received. No follow-up meeting required.',
 'The horn has joined the call without muting.',
 'My calendar heard that too.',
 'That sounded like a meeting reminder with wheels.',
 'You’ve reached the dashboard. Please leave a quieter message.',
 'A single honk can cover the whole subject line.',
 'My thoughts have all looked up from their desks.',
]);
group('bel.player.ped',{locale:'bellevue',kinds:['player-honk'],roles:['pedestrian','staff'],relations:['witness','recipient']},[
 'I’m walking. There’s no software update for faster ankles.',
 'That was a surprisingly loud calendar invite.',
 'A friendly wave also has excellent range.',
 'My shoes have declined the request to accelerate.',
 'I heard you. I’m letting my heartbeat finish its reply.',
 'That notification interrupted my offline mode.',
 'The stroll did not need a soundtrack that loud.',
 'My daydream has just left the meeting.',
]);
group('bel.npc.source',{locale:'bellevue',kinds:['npc-honk'],roles:['driver'],relations:['source']},[
 'One note. Keeping the meeting brief.',
 'That was the horn’s executive summary.',
 'Message delivered. Back to a reasonable volume.',
 'My horn has finished its presentation.',
 'No slides. Just the one sound.',
 'The horn had a very short agenda.',
]);
group('bel.horn.witness',{locale:'bellevue',...heard},[
 'Someone’s dashboard has sent a voice memo.',
 'A horn is making a point in a very large font.',
 'That was the shortest meeting I’ve heard today.',
 'The horn has bypassed the subject line.',
 'I preferred the quiet version of that update.',
 'A little more silence would fit nicely right here.',
]);
group('bel.crash.driver',{locale:'bellevue',...vehicle},[
 'Let’s stop and check on the people first.',
 'We can put the calendar on hold for this.',
 'A calm look before any conclusions.',
 'The bumper was not accepting meeting requests.',
 'One step at a time. Check first, discuss afterward.',
 'Let’s give this the time it needs.',
 'The schedule can wait while we check.',
 'That calls for a pause, not a presentation.',
]);
group('bel.crash.witness',{locale:'bellevue',...witness},[
 'Please leave them room to stop.',
 'Check on everyone before anything else.',
 'A little space is the most useful contribution.',
 'Let’s keep the way clear while they check.',
 'The commentary can wait.',
 'Fewer horns would help this conversation.',
]);
group('bel.crash.person',{locale:'bellevue',kinds:['collision'],roles:['driver','pedestrian','staff'],relations:['participant','witness'],facts:{contact:true,collisionType:'pedestrian'}},[
 'Stop. Does anyone need help?',
 'Please give them some room.',
 'Check on the person first.',
 'Can someone call for help if it’s needed?',
]);
group('bel.crash.static',{locale:'bellevue',kinds:['collision'],roles:['driver','pedestrian'],relations:['participant','witness'],facts:{contact:true,collisionType:'static'}},[
 'Let’s stop and take a careful look.',
 'The obstacle declined the invitation to move.',
 'A pause here will be more useful than a hurry.',
 'Check first. The next appointment can wait.',
]);
group('bel.wait',{locale:'bellevue',...waiting},[
 'I’ve pencilled in a brief meeting with patience.',
 'My calendar did not include this intermission.',
 'At least my inbox can’t get a word in.',
 'I have enough time to reconsider my snack strategy.',
 'This is becoming a very still walking alternative.',
 'My arrival estimate is practising creative writing.',
]);
group('bel.signal.green',{locale:'bellevue',...waiting,facts:{queued:true,speakerSignal:'green'}},[
 'Green. Still a good time for one at a time.',
 'The light changed. No need to make it a launch event.',
]);
group('bel.signal.red',{locale:'bellevue',...waiting,facts:{queued:true,speakerSignal:'red'}},[
 'Red light. Time for a small dashboard conference.',
 'This red light has a remarkably simple agenda.',
]);
group('bel.walk.signal',{locale:'bellevue',...heard,roles:['pedestrian'],facts:{speakerWalkSignal:'walk'}},[
 'I have the walk signal. One step at a time.',
 'The crossing signal has already sent my invitation.',
]);
group('bel.ambient',{locale:'bellevue',...ambient},[
 'I’m taking a meeting with the outside world.',
 'Today’s plan has a generous margin for wandering.',
 'My out-of-office reply is a short walk.',
 'A break with no slides is still a very good break.',
 'I’m trying the scenic version of doing nothing.',
 'My next deliverable is a snack.',
]);
group('bel.downtownpark',{locale:'bellevue',...ambient,places:['downtown-park']},[
 'Downtown Park: my favourite meeting without a conference link.',
 'One lap is a pleasantly measurable ambition.',
 'I’ve given this park walk a very flexible deadline.',
 'A park is an excellent place to forget the word deliverable.',
 'My to-do list can wait outside the circle for a minute.',
 'The best part of this walk is that nobody needs the minutes.',
]);
group('bel.meydenbauer',{locale:'bellevue',...ambient,places:['meydenbauer-bay']},[
 'Meydenbauer Bay is an excellent reason to put the phone away.',
 'My plan for the bay is to give it my undivided attention.',
 'A waterfront pause does not need an executive summary.',
 'I’ve left some room in the afternoon for looking at the water.',
 'This is a good place for a very small ambition.',
 'My favourite status update is a quiet walk by the bay.',
]);
group('bel.lincoln',{locale:'bellevue',...ambient,places:['lincoln-square']},[
 'At Lincoln Square my errands tend to become a whole itinerary.',
 'My shopping list has filed a request for a longer lunch break.',
 'A skybridge is a neat commitment to getting across.',
 'I’m here for an errand. The coffee part is a separate agenda item.',
]);
group('bel.way',{locale:'bellevue',...ambient,places:['bellevue-way']},[
 'Bellevue Way gives my afternoon plenty of side quests.',
 'My plan is to walk a little farther than the shopping list expected.',
]);
group('bel.morning',{locale:'bellevue',...ambient,hours:[5,11]},[
 'Morning. My first meeting is with a warm drink.',
 'Good morning. I’m giving the day a gentle start.',
]);
group('bel.night',{locale:'bellevue',...ambient,hours:[22,5]},[
 'At this hour, even my to-do list can take a break.',
 'A late walk is a tidy way to close the day.',
]);
group('bel.rain',{locale:'bellevue',...ambient,weather:'rain'},[
 'The rain has added a small footnote to my walk.',
 'Rainy plan: a shorter list and a warm drink.',
]);
group('bel.snow',{locale:'bellevue',...ambient,weather:'snow'},[
 'It’s snowing. Today’s steps get a little extra care.',
 'Snow has requested a more flexible itinerary.',
]);
group('bel.hot',{locale:'bellevue',...ambient,minTemperatureC:28},[
 'It’s hot. Water comes before the next errand.',
 'This heat has moved my ambitions into the shade.',
]);
group('bel.cold',{locale:'bellevue',...ambient,maxTemperatureC:2},[
 'Cold day. A warm drink has made a strong proposal.',
 'It’s cold enough to keep my sightseeing plan compact.',
]);
group('bel.july',{locale:'bellevue',...ambient,calendar:{month:7,day:4}},[
 'Happy Fourth. Hope the day gives you time for a good walk.',
 'Fourth of July plan: good company and an unhurried afternoon.',
]);
group('sea.classic.honked',{locale:'seattle',kinds:['player-honk'],roles:['driver'],relations:['witness','recipient']},[
 'Oh, sorry!',
 'Go ahead 🙂',
 'You okay?',
 'No worries!',
 'Whoa, out-of-towner?',
]);
group('sea.classic.npc',{locale:'seattle',kinds:['npc-honk'],roles:['driver'],relations:['source']},[
 'Traffic, huh.',
 'Should’ve taken the Link.',
 'Ah, 405.',
 'After you!',
]);
group('sea.classic.crash',{locale:'seattle',...vehicle},[
 'Oh no… are you okay?',
 'Let’s exchange insurance, no rush.',
 'Hope your day gets better!',
 'I’m not mad. Just… disappointed.',
 'Wow. Okay. Cool cool cool.',
 'Is this a Tesla thing?',
 'Sir, this is a Subaru.',
 'I’ll just leave a strongly worded note.',
 'That’s going on Nextdoor.',
 'No worries! (there are worries)',
 'Rain, right? Happens.',
 'California plates, I bet.',
 'I literally just washed it.',
 'Okay, deep breath. Namaste.',
 'My insurance guy is going to love this.',
 'Did you even see me?! …sorry, hi.',
]);
group('sea.classic.ped',{locale:'seattle',kinds:['player-honk'],roles:['pedestrian','staff'],relations:['witness','recipient']},[
 'Whoa, okay! Sorry!',
 'Was that… for me?',
 'Rude.',
 'Easy there.',
 'Someone’s in a hurry.',
 'Did I do something?',
 'Wow. Just wow.',
 'Okay, okay, I’m going.',
]);
group('bel.classic.honked',{locale:'bellevue',kinds:['player-honk'],roles:['driver'],relations:['witness','recipient']},[
 'Oh, sorry!',
 'Go ahead 🙂',
 'You okay?',
 'No worries!',
 'Whoa, out-of-towner?',
]);
group('bel.classic.npc',{locale:'bellevue',kinds:['npc-honk'],roles:['driver'],relations:['source']},[
 'Traffic, huh.',
 'Should’ve taken the Link.',
 'Ah, 405.',
 'After you!',
]);
group('bel.classic.crash',{locale:'bellevue',...vehicle},[
 'Oh no… are you okay?',
 'Let’s exchange insurance, no rush.',
 'Hope your day gets better!',
 'I’m not mad. Just… disappointed.',
 'Wow. Okay. Cool cool cool.',
 'Is this a Tesla thing?',
 'Sir, this is a Subaru.',
 'I’ll just leave a strongly worded note.',
 'That’s going on Nextdoor.',
 'No worries! (there are worries)',
 'Rain, right? Happens.',
 'California plates, I bet.',
 'I literally just washed it.',
 'Okay, deep breath. Namaste.',
 'My insurance guy is going to love this.',
 'Did you even see me?! …sorry, hi.',
]);
group('bel.classic.ped',{locale:'bellevue',kinds:['player-honk'],roles:['pedestrian','staff'],relations:['witness','recipient']},[
 'Whoa, okay! Sorry!',
 'Was that… for me?',
 'Rude.',
 'Easy there.',
 'Someone’s in a hurry.',
 'Did I do something?',
 'Wow. Just wow.',
 'Okay, okay, I’m going.',
]);

export const SITUATIONAL_DIALOGUE = Object.freeze(lines);
export const SITUATIONAL_DIALOGUE_KINDS = Object.freeze(['player-honk','npc-honk','collision','ambient','greeting','waiting']);
/** Library coverage only. No event integration or native proof is implied. */
function situationalDialogueCoverage(){
 const locales={};for(const l of lines){const s=locales[l.locale]||(locales[l.locale]={lines:0,kinds:{},places:0,time:0,weather:0,temperature:0,calendar:0,signal:0});s.lines++;for(const k of l.kinds)s.kinds[k]=(s.kinds[k]||0)+1;if(l.places)s.places++;if(l.hours)s.time++;if(l.weather)s.weather++;if(l.minTemperatureC!=null||l.maxTemperatureC!=null)s.temperature++;if(l.calendar)s.calendar++;if(l.facts?.speakerSignal||l.facts?.speakerWalkSignal)s.signal++;}return{version:SITUATIONAL_DIALOGUE_VERSION,total:lines.length,locales,wiredEvents:[],nativeProvedEvents:[]};
}

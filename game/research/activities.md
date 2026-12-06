# Activities at landmarks and tourist spots

What visitors really do at each place behind an in-game activity, with hours as checked and sources. The game's list is
the Landmarks category in `game/src/data.js` (`lm-*` ids, keyed `<spot>:<activity>`); retired activities
(`RETIRED_ACTIVITIES` in `game/src/spot-availability.js`) are not listed. Machine-readable twin with the fuller research
(including activities with no achievement): `activities.json`. Hours are those published on 2026-11-07 unless dated;
where official hours could not be fetched the entry says so. Old Town venues and Freddo:
[bucharest-spots.md](bucharest-spots.md), "Things to do by day and night"; the Cișmigiu table game: "Table (Romanian
backgammon)" there.

## Seattle

### Space Needle (`space-needle`)
- **Up the Needle** (`lm-needle-nerve`): the elevator reaches the observation level about 520 ft up in 41 s (the first
  of three new double-deck glass elevators went in in 2025). The 2018 rebuild added 24 tilted glass benches,
  "Skyrisers", seven feet long, on the open-air deck, which "allow visitors to lean back" over the city, and The Loupe,
  a revolving glass floor (one turn in about 45 minutes). Sa 9:30–20:30, Su 9:30–19:30, Mo–Th 11:00–19:00,
  Fr 10:30–19:30 (seasonal); $35–55. The game does not gate the Needle by hour. Sources:
  en.wikipedia.org/wiki/Space_Needle, spaceneedle.com (Fact Sheet "New Experiences", 2018), geekwire.com "Kiss the sky:
  first visitors float on Space Needle's new glass benches". Estimates: the three-second lean, the eight seconds on
  the glass and the lean angle are game values; 23 of the 24 benches can be sat on (a child and a parent have one).
- **The Loupe Lounge**: one cocktail, with no price (no menu was sourced) and no achievement.
- **Beat the International Fountain** (`lm-fountain-dare`): 1962, Matsushita and Shimizu; rebuilt in 1995 by WET
  Design so that visitors can "approach and play with the fountain" (4 super shooters to 120 ft, 56 micro shooters).
  "Kids romp around inside the basin, squealing and running when the water jets in the stainless-steel dome start
  arcing farther". Hours used: "The music starts at 10 am and ends at 9:00 pm" and the music "should be on anytime the
  fountain is actually operating"; it "shuts off between programs". Sources: seattlecenter.com/about/faqs,
  en.wikipedia.org/wiki/International_Fountain, seattleweekly.com, centerspotlight.seattle.gov (2021-07-29).
  Estimates: the real shows are music programmes of up to twelve minutes, so the game's loop (five bars of 8–13 s
  calm, 2.5 s rising ring, 4–7 s burst; `FOUNTAIN_BARS`) is invented for readability; so are the radius of the ring of
  small jets (13 m) and the soaked zone (0.5 m beyond it). Touching the dome three times is the game's framing of what
  the children there do, not a named custom.
- **Play Sonic Bloom** (`lm-sonic-bloom`): Dan Corson, 2013, commissioned by Pacific Science Center; five solar-powered
  flowers "40' high by 20' wide" with striped green and orange stems, painted heads and frosted petals that glow when
  backlit and run colour patterns at night; "sensors located in each flower are triggered by people's movement,
  setting off a chorus of interactive harmonic tones", each flower with its own notes. OSM n8442509712. Sources:
  en.wikipedia.org/wiki/Sonic_Bloom_(sculpture), designboom.com "Dan Corson's solar-powered flower installation Sonic
  Bloom", powerlines.seattle.gov (2013-08-14). Estimates: OSM maps one node, so the five positions around it, their
  heights (9.7–12.2 m, below the quoted 40 ft so that they clear the mapped buildings), leans and head colours (red,
  yellow, green, blue, violet) are the game's; so are the five pitches (C, D, E, G, A) and the repeat-the-tune game of
  three phrases (3, 4 and 5 notes). The real flowers answer movement with tones; they do not set a tune to repeat.

### Museum of Pop Culture (`mopop`)
- **Museum and the monorail** (`lm-mopop-monorail`): the Seattle Center Monorail runs through the Gehry building; daily
  10:00–17:00. Sources: mopop.org/visit, Wikipedia.

### Pike Place Market and the Gum Wall (`pike-place`)
- **Fish throwing** (`lm-pike-fish`): the fishmonger calls the order, the crew shouts it back and the fish is thrown over
  the counter to the wrapper (not into the crowd); Pike St × Pike Place, market hours. Sources: Wikipedia
  Pike_Place_Fish_Market, pikeplacefish.com.
- **Catch with the crew** (`lm-pike-fish-crew`): the toss goes from the front display over the counter to the monger who
  wraps it, marking a sale; started by the former owner Johnny Yokoyama; visitors are sometimes invited to try a catch.
  Wikipedia Pike_Place_Fish_Market: the staff "call out the order", which is "loudly shouted back by all the other
  staff", the fish is thrown "behind the counter to be wrapped", and the crew "select a customer from the crowds to
  participate in the fish toss". The game's calls ("One sockeye, flyin'!", "Low and fast, your left!") follow that
  call-and-echo form in short English but are the game's own wording, not quotations; the five throw types, the
  throw back and the fumbles are game design.
  Open daily 7 am – 5 pm. Stall OSM n2397497121 (86 Pike St). Sources: pikeplacemarket.org FAQ "Wondering when they throw
  the fish?", nationalgeographic.com "Meet the famous fish throwers of Seattle's Pike Place Market", tastingtable.com "Do
  they still throw real fish at Pike Place Market?", portseattle.org "Flying fish lure visitors and revenue".
- **Gum Wall** (`lm-gum-wall`): Post Alley under the Market by the Market Theater box office; 54 × 8 ft in 2024, about
  180 pieces per brick; steam-cleaned Nov 2015, Sep 2018, Nov 2024. Visitors leave shapes and initials as well as single
  pieces. In the game: a heart or a capital letter in eight pieces. Source: Wikipedia Gum_Wall.
- **The line at the first Starbucks** (`lm-pike-starbucks`): 1912 Pike Place (OSM n2397461017). The first store opened
  in 1971 at 2000 Western Avenue and moved to 1912 Pike Place in 1976: HistoryLink essay 20292
  (historylink.org/file/20292), Wikipedia Original_Starbucks ("five years" after 1971) and the Pacific Coast
  Architecture Database give 1976; Wikipedia Pike_Place_Market and City-Data give 1977. The game says 1976, the date of
  the two sources about the store itself. Opening hours: none in OSM and none confirmed, so none are shown. The wrong
  names on the cup, the overheard talk and the barista at the door are the game's own, not quotations or real staff.
- **Rachel the pig** (incidental, no achievement): 550 lb bronze piggy bank, Georgia Gerber 1986; donations fund the
  Market's social services. Market legend: rub her snout and make a donation for good luck. Sources: Wikipedia
  Rachel_the_Pig; pikeplacemarket.org (Rachel the Piggy Bank).

### Seattle Great Wheel, Pier 57 (`waterfront`)
- **Ride** (`lm-great-wheel`): 175 ft, 42 gondolas (8 people), ≈ 12 min, three turns, 40 ft out over Elliott Bay;
  11:00–21:00 daily (varies). Sources: Wikipedia, seattlegreatwheel.com (+ /faq/).

### Fremont Troll (`fremont-troll`)
- **Climb on the Troll** (`lm-troll-climb`): climbing the 18 ft concrete troll (1990) for photos is the classic visit.
  Source: Wikipedia.

### Ballard Locks (`ballard-locks`)
- **Watch a lockage** (`lm-locks-lockage`): small lock 30 × 150 ft, large 80 × 825 ft; busiest U.S. lock by boats. Large
  lock drained ≈ two weeks in November, small lock in March. Source: Wikipedia Hiram_M._Chittenden_Locks (the USACE page
  returned 403).

### Gas Works Park (`gas-works`)
- **Kite on Kite Hill** (`lm-gasworks-kite`): artificial hill with a sundial at the top; daily 6:00–22:00. Tower climbing is
  dangerous and entering the lake is prohibited (contaminated sediment). Sources: seattle.gov/parks/allparks/gas-works-park,
  Wikipedia.

## Bucharest

### Old Town (`old-town-lipscani`)
- **Cărturești Carusel** (`lm-carusel-book`): 1860s bank on Lipscani 55, a six-floor bookshop since 2015, top-floor
  bistro; hours not confirmed. Source: ro.wikipedia Cărturești_Carusel.
- **Mici and a halbă at Caru' cu Bere** (`lm-caru-mici`): beer hall on Str. Stavropoleos 5, business from 1879, building
  1899; current menu and hours not confirmed. Sources: en.wikipedia Caru'_cu_Bere, carucubere.ro/en/history.
- **Freddo dance floor** (`lm-freddo-dance`): a rhythm game on the game's own club track; fictional regular and crowd.
  What is real and what is fictional in the three: bucharest-spots.md, "Things to do by day and night".

### Stavropoleos (`stavropoleos-cec`)
- **Stavropoleos courtyard** (`lm-stavropoleos`): 1724 Brâncovenesc church of a convent of nuns; stone crosses and
  tombstones in the courtyard; open daily, services on stavropoleos.ro. Sources: Wikipedia, stavropoleos.ro.

### Village Museum (`village-museum`)
- **Farmsteads** (`lm-village-passport`): open-air museum (1936) in King Michael I Park: 123 households, 363 monuments,
  Dragomirești church (1722); open all year (schedule on muzeul-satului.ro not readable). Sources: Wikipedia,
  muzeul-satului.ro.

### King Michael I (Herăstrău) Park (`herastrau-park`)
- **Boat round the lake** (`lm-herastrau-boat`) and **bike rental** (`lm-bike`): 74 ha lake, small boats allowed; I'Velo
  rental at Piața Charles de Gaulle (OSM n2858053386: Mo–Fr 11:30–20:30, Sa–Su 9:30–20:30, check_date 2022). Sources:
  Wikipedia (en, ro).

### Arcul de Triumf (`arcul-de-triumf`)
- **The crossing** (`lm-arc-crossing`) and **the terrace** (`lm-arc-terrace-view`): the arch stands on a roundabout
  island reached by a mapped signalised footway; a stair inside leads to the terrace (ro.wikipedia). Opening times are
  not settled between Wikipedia and OSM, so none are shown: [bucharest-spots.md](bucharest-spots.md), "Arcul de
  Triumf".

### Cișmigiu Gardens (`cismigiu`)
- **Rowing boat** (`lm-cismigiu-boat`) and **rink** (`lm-cismigiu-skate`): oldest central public park (1847); rowing
  in summer, skating since 1883 (rink, OSM w1508293151 `leisure=ice_rink`, seasonal=winter); hours and prices not
  confirmed, none shown. Sources: Wikipedia (en, ro).
- **Chess problem at the tables** (`lm-cismigiu-chess-problem`): mapped chess tables (OSM sport=chess) where regulars
  play; the bet and the regular are written for the game ([bucharest-spots.md](bucharest-spots.md), "Cișmigiu
  activities").

### Palace of the Parliament and Piața Constituției (`palace-parliament`)
- **Ghici cât?** (`lm-palace-ghici`): guided groups stop on the square for the building's statistics. Figures asked, all
  as given by en.wikipedia.org/wiki/Palace_of_the_Parliament (read 2026-12-06): 1,100 rooms (about 400 in use in 2013);
  about 4,098,500 tonnes; sinking 6 mm a year; 480 chandeliers; 200,000 m² of carpet; 84 m high (and 92 m below
  ground); 3,500 tonnes of crystal. Other sources give different numbers for several of these, so the guide names her
  source. Not asked, for want of one agreed figure: floor area, cost, number of workers, marble volume.
- **The finishing straight** (`lm-palace-sprint`): the Bucharest Marathon starts and finishes on Piața Constituției
  (en.wikipedia.org/wiki/Bucharest_Marathon). The position of its finish arch on the square is not sourced: the game
  runs 80 m of the axis strip towards the palace and builds no arch: its lane, checkpoint gate and finish tape are a
  game overlay, not something on the square. A marathon is 42.195 km.
- **Un vin fiert, vă rog** (`lm-palace-xmas`): the Bucharest Christmas Market, organised by the City Hall through ARCUB
  on Piața Constituției. 2026 edition, from the official programme as reported by Agerpres on 27 November 2026: 27
  November to 27 December; opening day 17-22, then weekdays 12-22 and weekends 10-22; 133 wooden stalls on more than
  20,000 m²; mulled wine, hot chocolate and cozonac among what is sold; a 30 m tree with 171,000 LEDs. Dates move by a
  day or two each year (2025: 29 November to 28 December). The game uses the 2026 dates every year and the hours
  common to every day, 12-22. Not sourced: the stall plan, the tree's position, vendors and prices; see the documented
  exception in [bucharest-spots.md](bucharest-spots.md).

### People's Salvation Cathedral (`peoples-salvation-cathedral`)
- **Nave and a candle** (`lm-cathedral-dome`): consecrated 2018; mosaics consecrated 26 October 2025, when it opened
  permanently; hours not confirmed. Source: Wikipedia.


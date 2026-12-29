# Romană and Unirii street and courtyard heights

The [ARCEN Catalog București](https://catalogbucuresti.info/) profiles
record heights in metres. Each pin falls inside the listed OSM outline.
The game uses each recorded height as a total estimate. Roof rises and
the exact distribution of window rows within that envelope are visual
approximations. The wall count starts at ground level (P), excludes
semi-basements (D) and usually excludes attics (M).

## Romană

| OSM outline | Address | ARCEN profile | Total | Visible levels | Match |
| --- | --- | --- | ---: | ---: | --- |
| w245083695 | General Constantin Coandă 2 | [8657](https://catalogbucuresti.info/img/8657/29780.jpg), P+1+M | 8 m | 2 | The [number plate](https://catalogbucuresti.info/img/8657/29781.jpg), boarded openings and iron balcony identify the house. The small gable is incorporated into the pitched roof. |
| w245083654 | General Constantin Coandă 11 | [7746](https://catalogbucuresti.info/img/7746/29762.jpg), P+2 | 10 m | 3 | The pink and ochre street houses flank the gate. The [red balcony screen and parapet](https://catalogbucuresti.info/img/7746/27222.jpg) belong to the set-back block. |
| w583614930 | Căderea Bastiliei 19, corp 2 | [8050](https://catalogbucuresti.info/img/8050/28094.jpg), D+P+3+M | 13 m | 4 | The catalogue also calls this 19A. The [enclosed bays](https://catalogbucuresti.info/img/8050/28093.jpg) and attic vents belong to the rear block beyond the [white street house](https://catalogbucuresti.info/img/8043/28075.jpg). |

## Unirii

| OSM outline | Address | ARCEN profile | Total | Visible levels | Match |
| --- | --- | --- | ---: | ---: | --- |
| w197737747 | Corneliu Coposu 11, also Sfânta Vineri 13 | [13011](https://catalogbucuresti.info/img/13011/42288.jpg), P+2E+M | 11 m | 3 | The historic Electrecord building faces the courtyard. The [nameplate](https://catalogbucuresti.info/img/13011/42289.jpg) at the return identifies the [projecting entrance](https://catalogbucuresti.info/img/13011/42291.jpg). Its small front gable is simplified within the overall pitch. |
| w230093249 | Mitriță St. Constantinescu 7 | [3761](https://catalogbucuresti.info/img/3761/13107.jpeg), P | 4 m | 1 | OSM n2388108681 and the [gate at right](https://catalogbucuresti.info/img/3761/13105.jpeg) identify the south half. [No. 5](https://catalogbucuresti.info/img/3760/13102.jpeg) shares the four-window composition and the same survey height. |
| w322077731 | Fetițelor 12, corp 2 | [19803](https://catalogbucuresti.info/img/19803/60799.jpg), D+P+1+M | 9 m | 2 | The rear building with the shuttered window appears beyond the gate marked 12. Only the upper wall is visible. The floor count and pitched roof come from the record. |
| w863531358 | Romulus 39, corp 2 | [20340](https://catalogbucuresti.info/img/20340/62238.jpg), P+M | 6 m | 2 | The [39 gate beside the orange house](https://catalogbucuresti.info/img/20339/62236.jpg) locates the garage on the Valaori side. The [attic window](https://catalogbucuresti.info/img/20340/62237.jpg) and side windows sit in full-height walls beneath a shallow roof. The model uses a second row for them. |

The [Electrecord courtyard model](../src/electrecord-front.js) adds the
projecting entrance, iron grille, flag, arched windows and gable face.
The two lateral wings use warmer plaster and blind arches. The model
keeps the OSM straight segments at the two rounded corners. The main
roof remains hipped, with the front pediment fitted under the 11 m peak.
Window sizes, colour, recess depth and trim are visual estimates.

The [Columbelor 2 site plan](https://catalogbucuresti.info/img/21466/66716.jpg)
places buildings 4, 5 and 6 in w264621795 and buildings 1 and 2 in
w264621910. Separate heights would need separate outlines for those
wings. Both existing profiles remain unchanged.

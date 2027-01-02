# Mitriță St. Constantinescu and two nearby streets

The Unirii driving chapter uses the existing OSM outlines. The street numbers below are address nodes. Several sit on or just outside a property boundary. I checked the order of the addresses, the outline, the gap to the street and the adjacent buildings before assigning the wall in each photograph. The [ARCEN catalogue](https://catalogbucuresti.info/) records different survey dates. [The colour samples](wall-survey-mitrita.json) give the exact source, crop and lighting limitations for each observation.

## Mitriță St. Constantinescu

The catalogue views are from 11 February 2018, except for number 9 on 17 February. The listed heights below describe the game. Roof rises, small reliefs, obscured returns and colours in shade are estimates.

* **5 and 7**. Ways w230093250 and w230093249, nodes n2385554474 and n2388108681. Records 3760 and 3761 describe the same front. [The four bays](https://catalogbucuresti.info/img/3760/13102.jpeg) share a central pilaster and continuous eaves. The two ways retain separate meshes with a common ridge at 4 m and outer eaves at 3.35 m. The left half looks lighter in the same exposure. The observation for 7 already existed. The office name stays on the right half, below the window.
* **9**. Way w230092242 and node n2385554483. [The entry](https://catalogbucuresti.info/img/3762/13113.jpeg) is about 9 m in front of the house. [The arch and balcony](https://catalogbucuresti.info/img/3762/13111.jpeg) distinguish the house from the garage. The model allows 7.85 m up to the eaves and 2.65 m for the roof. The catalogue's 5 m would leave too little space for both storeys and the visible attic.
* **11**. Way w227681189 and node n2385554465. [The cellar, right entrance and upper windows](https://catalogbucuresti.info/img/3756/13085.jpeg) and [the view with 13](https://catalogbucuresti.info/img/3757/13090.jpeg) identify this grey house. Scaling from the roughly 10.75 m frontage gives an estimated 9.3 m to the eaves plus 2.2 m above. The catalogue lists 6 m alongside a basement, two occupied levels and an attic.
* **13**. Way w227681187 and node n2385554470. [Front](https://catalogbucuresti.info/img/3757/13089.jpeg) and [entrance](https://catalogbucuresti.info/img/3757/13087.jpeg). The model follows the single-storey red street front with four dressed openings and a 5 m height. The profile mentions reconstruction to two levels at the rear. Its extent is unclear, so the rear stays at the main roof height.
* **15**. Way w322077724 and node n2385554471. [The fence and house](https://catalogbucuresti.info/img/3758/13095.jpeg) are separated by roughly 12 m. There is only one main house in the plot. Two window tiers, arched dormers and a pitched roof make the reported 4 m unlikely for the whole building. The model uses 8.15 m plus a 2.15 m roof.

## Fetițelor and Georgescu

* **Fetițelor 20**. Way w1393368223 and node n7154018767 at the entrance. [The rounded corner](https://catalogbucuresti.info/img/19816/60825.jpg) and [the portholes and grooves](https://catalogbucuresti.info/img/19816/60826.jpg) are visible on 14 October 2020. The façade is about 7.74 m wide. The 8 m height and shallow roof behind the parapet are estimates. No fence line inferred.
* **Prof. Dr. Mihail Georgescu 19B**. Way w245117700 and node n2843582847. [The arched windows](https://catalogbucuresti.info/img/17796/62689.jpg) appear through the courtyard gate about 6.6 m behind the street address. The street walls on either side belong to other buildings. The record gives access dates in September 2021 and March 2022. The original capture date is unknown. The 12 m height, hipped roof, lower windows and shaded finish carry more uncertainty here.

The [later Fetițelor review](fetitelor.md) identifies the roof, height and gate at 11. The [Bălcești review](balcesti.md) identifies the exposed courtyard wall inside w197737744. The separate western dwelling is still obscured.

## Verification

Run `node --test game/dev/unirii-street-fronts.test.mjs game/dev/source-context-consumers.test.mjs`. The tests check footprint coverage, roof contacts, the two sides of the ridge, the plaque, updated OSM data and compatibility with the Seattle geometry cache.

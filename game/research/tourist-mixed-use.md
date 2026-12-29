# Shops in mixed-use buildings

Coordinates are local metres (x east, z south) from the OpenStreetMap records in
[`fremont-troll.json`](../data/spots/fremont-troll.json) and [`buc-old-town.json`](../data/spots/buc-old-town.json).
Edge numbers start at zero. Each point below projects the mapped business onto the exposed wall facing its address street.
The points estimate frontage locations. The source data does not define individual door widths or room layouts.

## The Portal, 743 N 35th St, Seattle

[The architect](https://www.b9architects.com/blog/2021/11/11/project-spotlight-portal-apartments-fremont)
describes the street-level restaurant and roll-up doors below the apartments.
[The leasing photo](https://www.loopnet.com/Listing/743-N-35th-St-Seattle-WA/15600591/)
shows a dark-framed glass frontage, gray brick piers, yellow accents above and a separate entrance marked 743.
Both shops face North 35th Street (`w10425972`) on [building 969320413](https://www.openstreetmap.org/way/969320413).

[The architect's street elevations](https://www.b9architects.com/the-fremont-portal)
show yellow metal panels at the east corner, light gray masonry, dark window frames and steel canopies.
The model fits these details to the seven street bays within the mapped five storeys and 17.5 m height.
It assigns two bays each to the bakery, residential lobby and restaurant. The remaining west bay keeps
the apartment façade. Bay divisions, canopy projection, joint spacing, accent placement and glass tint
are estimates. The lobby is a closed entrance. The street trim covers only the two front faces.

| Tenant and source | OSM node | Street edge | Projected point |
| --- | --- | --- | --- |
| [Just Burgers, suite 101](https://justburgersco.com/) | [8910816390](https://www.openstreetmap.org/node/8910816390) | 29, west unit | (−63.26, 50.48) |
| [Brownies & Bites, suite 103](https://browniesandbites.com/about/) | [10813094060](https://www.openstreetmap.org/node/10813094060) | 27, east unit | (−51.79, 52.48) |

The restaurant photo shows black capitals on a light panel. The leasing photo shows the other unit available.
Its sign uses the orange and white of the [bakery's branding](https://www.browniesandbites.com/cdn/shop/files/B_B_Logo_1.png?v=1648167558&width=600)
as an estimate. The lettering, board sizes and mounting heights are illustrative.

## Nazareth, Strada Șelari, Bucharest

[Node 10775253377](https://www.openstreetmap.org/node/10775253377) gives number 3.
[The Romanian directory and exterior photo](https://shaormerieromania.com/shaormerii-din-bucuresti/)
give 3d and show a narrow black-and-white takeaway front with a menu strip.
The mapped location remains on the north end of edge 5 of [building 658197208](https://www.openstreetmap.org/way/658197208),
facing Șelari (`w23489632`) near (109.65, −1.77). The closer edge 4 has no exposed shop floor.
[Hotel Tania](https://www.openstreetmap.org/node/2460475548) shares the footprint farther south.

## MINI MARKET, Strada Colței 22, Bucharest

[Building 1069684982](https://www.openstreetmap.org/way/1069684982) has two
above-ground storeys according to [municipal register row 1205](bucharest-register.md).
Their estimated combined height of 6.4 m falls below the standard shopfront
threshold. The [mapped shop](https://www.openstreetmap.org/node/14028218100)
therefore uses a ground-floor window bay on the street side, with the upper
storey preserved. The [ARCEN photo of number 22](https://catalogbucuresti.info/img/12849/thumbnail/41871_300x300.jpg)
shows a white sign with red lettering, an orange and cream counter on the
left and an entrance on the right. Two white casements and two external air
conditioning units sit over the sign. The dimensions, exact typeface and
merchandise are estimates. The high dark panel above the counter is simplified.
Other grocery shop windows use a choice of a service counter or produce
bins with a drinks case and dry goods. The OSM tags identify the trade only.

## Tenant placement and furnishings

The window algorithm uses ground-level businesses within the source footprint, ignores holes and requires an exposed wall facing a nearby street. When the mapped address names a nearby road, that road takes priority. For most businesses the opening occupies one whole window bay. At the Portal each of the two shops uses two bays. The first floor can extend down toward the local pavement on a slope. These widths and sill levels are estimates.

The burger counter, shawarma spits and [bakery's brownie and blondie display](https://browniesandbites.com/) are original 3D furnishings based on the products. The available evidence does not locate each appliance, shelf or table.

Two bars lack level tags in the extracts. [The Nest at Thompson Seattle](https://www.hyatt.com/thompson-hotels/en-US/seath-thompson-seattle/dining) is on the roof. [DeGoya Skybar in Bucharest](https://untappd.com/v/degoya-skybar/10801294/photos) is also listed as a rooftop venue. Their mapped points stay in place and neither gets a ground-floor bar display.

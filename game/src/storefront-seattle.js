// Existing Seattle district POIs only. Keys match the pack's lower-case brand or, for an
// independent business, its name. "add" allows a missing palette, never a new sign or POI.
// IDs refer to game/research/businesses-seattle-*.json or the hotel POI's linked OSM building.
// These are visual tone estimates for the photographed shopfront, not OSM colour tags.
// For individual letters we use the surface behind them. The accent approximates trim or a
// secondary colour. No logo artwork, text changes or changes to which units face the street.
function sign(osm, colours, photo) {
    return { colours, add: true, evidence: `OSM ${osm}. ${photo}` };
}

export const SEATTLE_SIGNS = {
    'seattle-bellevue': {
        // NE 8th St, west to east
        'fidelity investments': sign('node/3928038755', ['#E9E6E0', '#282C29', '#248743'],
            'Bellevue Place, dark lettering on light stone with a green mark https://bellevuecollection.com/tenant/fidelity-investments/'),
        coco: sign('node/471973084', ['#D5520D', '#FFFFFF', '#FFFFFF'],
            '11028 NE 8th, white on orange above the entrance https://drinkpearly.com/blogs/boba-near-me/best-bubble-tea-in-bellevue-washington'),
        'charles schwab': sign('node/563386666', ['#007FAE', '#FFFFFF', '#FFFFFF'],
            'Plaza East, blue square signs with white type https://www.jpcarchitects.com/asset-repositioning-ground-up/plaza-east-exterior'),
        'hermès': sign('node/1202398697', ['#E2DFD6', '#242325', '#393738'],
            'The Bravern, black letters above the entry on a pale facade https://www.andrewgiammarco.com/retail'),

        // Bellevue Way and the shopping centres. The existing map controls indoor visibility.
        'crate & barrel': sign('node/3926527638', ['#F1F0EB', '#191919', '#191919'],
            'Black lettering on the white corner tower https://bellevuecollection.com/tenant/crate-and-barrel/'),
        'the container store': sign('node/1271668742', ['#155BAA', '#FFFFFF', '#FFFFFF'],
            '700 Bellevue Way NE, white on blue entrance sign https://www.loc8nearme.com/washington/bellevue/the-container-store/5056140/'),
        pressed: sign('node/5235765493', ['#DBC19A', '#22211D', '#22211D'],
            'Pressed Juicery, dark letters on the wood counter https://bellevuecollection.com/app/uploads/2017/02/Pressed-Bellevue-Square.jpg'),
        'castilla restaurant and tapas bar': sign('node/1271663393', ['#282521', '#FFF4DE', '#EAC486'],
            'Light letters on the dark entrance with warm backlighting https://bellevuecollection.com/tenant/castilla/'),
        'farzi café': sign('node/2971057903', ['#30251F', '#F9CD89', '#D59B50'],
            'Warm amber lettering above dark glazing https://www.visitbellevuewa.com/listing/farzi-cafe/2203/'),
        'the cheesecake factory': sign('node/3073269015', ['#A01A1B', '#FFDE91', '#F9C358'],
            'Gold on the red projecting sign https://bellevuecollection.com/tenant/the-cheesecake-factory/'),
        'din tai fung': sign('node/2988437886', ['#BE9167', '#201816', '#B51E23'],
            'Wood entrance with dark English lettering and red characters https://bellevuecollection.com/tenant/din-tai-fung/'),
        joey: sign('node/1271662500', ['#26363B', '#FFFFFF', '#FFFFFF'],
            'White letters against dark reflective glass https://bellevuecollection.com/tenant/joey-bellevue/'),
    },
    'seattle-seatac': {
        // International Boulevard. Hotel signs use the mapped brand before the full hotel name.
        'red roof inn': sign('way/246328444', ['#B51C34', '#FFFFFF', '#FFFFFF'],
            'White on red at the driveway, also red letters over the doors https://www.redroof.com/property/wa/seattle/rri304'),
        ramada: sign('way/374790721', ['#EBDAB6', '#A40921', '#A40921'],
            'Red lettering on cream render above the entrance https://www.hafh.com/en/properties/13688'),
        'seatac inn': sign('way/647568031', ['#E8E6D9', '#9D1F27', '#282622'],
            'Red letters on the pale roadside board with dark secondary text https://www.travelocity.com/Seattle-Hotels-Seatac-Inn-And-Airport-Parking.h5005.Hotel-Information'),
        'skybridge seattle airport hotel': sign('way/246328436', ['#42463E', '#FFFDF4', '#FFFDF4'],
            'White lettering above the dark entrance https://www.marriott.com/en-us/hotels/seaaa-skybridge-seattle-airport-hotel/overview/'),
        surestay: sign('way/314940622', ['#183760', '#FFFFFF', '#55C4CF'],
            'White letters with cyan on a navy board https://www.tripadvisor.com/Hotel_Review-g58732-d124269-Reviews-SureStay_By_Best_Western_Seatac_Airport_North-SeaTac_Washington.html'),
        hilton: sign('relation/5186200', ['#F2F0E8', '#16345D', '#16345D'],
            'Blue letters on the white entrance canopy https://www.seattlesouthside.com/deals/park-go-at-hilton-seattle-airport/'),
        radisson: sign('way/314940617', ['#5D4439', '#FFFFFF', '#FFFFFF'],
            'White script on the brown entrance wall https://www.tripadvisor.com/Hotel_Review-g58732-d100619-Reviews-Radisson_Hotel_Seattle_Airport-SeaTac_Washington.html'),
        'coast gateway hotel': sign('way/348004783', ['#E3D0AA', '#232529', '#318A9B'],
            'Dark lettering and blue accent on the tan entrance canopy https://www.coasthotels.com/coast-gateway-hotel/'),
        '13 coins': sign('node/3209330685', ['#242320', '#F8EBD1', '#009854'],
            'Dark round sign with pale lettering and adjacent green neon at SeaTac only https://worldtraveller73.com/2023/01/10/restaurant-review-13-coins-seatac-airport-my-favourite-long-layover-restaurant/'),

        // Indoor units. A terminal shop palette does not imply an exterior board.
        'sourced market': sign('way/1037486346', ['#282826', '#FDFBF4', '#FDFBF4'],
            'Light letters on the dark shopfront inside SEA https://www.atelierdrome.com/hospitality-projects/sourced-market'),
        'neighborhood bubble tea and coffee': sign('way/700704146', ['#F0EFE8', '#252724', '#252724'],
            'Dark letters on a light counter header at SEA https://www.portseattle.org/blog/sensational-sips-filipino-flavors-sea-and-beyond'),
    },
};

// Menu access is separate from the historical architectural review flag.
// A spot is on the menu only with at least one current (not retired) interactive activity.
export const MENU_ORDER = ['old-town-lipscani', 'cismigiu', 'arcul-de-triumf', 'palace-parliament', 'pike-place', 'space-needle', 'fremont-troll'];
export const MENU_AVAILABLE = new Set(MENU_ORDER);
export const RECOMMENDED_SPOTS = new Set(MENU_ORDER);
export const PARK_WALKS = new Set(['cismigiu']);
// (owner, 2026-11-15) retired with the photo walks / framing rings, the look-out and walk-to goals and the baguette catch:
// none of them is offered any more, so none counts in the panel or the %
const RETIRED_ACTIVITIES = new Set(['cismigiu:chess', 'arcul-de-triumf:terrace', 'old-town-lipscani:curtea-veche', 'old-town-lipscani:dristor-shaorma', 'old-town-lipscani:shoteria-shot',
    'old-town-lipscani:lipscani-photo-walk', 'palace-parliament:balcony', 'palace-parliament:pace', 'pike-place:rachel', 'cismigiu:rotunda',
    'space-needle:lm-chihuly-glasshouse', 'space-needle:loupe', 'space-needle:elevator', 'space-needle:cocktail', 'space-needle:coffee', 'space-needle:wine', 'space-needle:bill', 'arcul-de-triumf:arcul-baguette', 'arcul-de-triumf:arcul-race',
    'arcul-de-triumf:arcul-petanque',
    // Old Town: replaced by the Caru' cu Bere order and the Carusel book errand; karaoke and the Freddo shot stay playable but unlisted
    'old-town-lipscani:carusel', 'old-town-lipscani:lipscani-coffee', 'old-town-lipscani:jacks-papanasi', 'old-town-lipscani:lipscani-busker',
    'old-town-lipscani:mojo-karaoke', 'old-town-lipscani:freddo-shot',
    // Fremont Troll: the hold-a-pose climb is replaced by "Up the Troll" and "The Troll's Beetle"
    'fremont-troll:climb']);
export function activityAvailable(achievement, available = MENU_AVAILABLE) {
    return !achievement.activity || !RETIRED_ACTIVITIES.has(achievement.activity) && (achievement.activity.startsWith('*:') || available.has(achievement.activity.split(':')[0]));
}
export function touristTarget(id, fallback, spots) {
    if (!Array.isArray(spots)) return fallback;
    if (id === 'postcards-all') return spots.length;
    if (id === 'spots-buc' || id === 'tours-buc') return spots.filter(s => s.city === 'bucharest').length;
    if (id === 'spots-sea' || id === 'tours-sea') return spots.filter(s => s.city === 'seattle').length;
    return fallback;
}

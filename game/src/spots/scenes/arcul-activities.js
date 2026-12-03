import * as THREE from '../../../vendor/three.module.min.js';
import { runnersRace } from '../runners-race.js';
import { petanqueGame } from '../petanque.js';
import { bucActivity } from '../buc.js';

export function createArcActivities(ctx,course,{floor,arch}) {
    const owner=new THREE.Group();owner.name='arcul-activities';ctx.add(owner);
    const runners=runnersRace(ctx,course,{floor,owner,spot:'arcul-de-triumf',activity:'arcul-race',name:'arcul-race-opponents',routeName:'virtual-island-race-course',
        title:'Race around the Arc',help:'One island lap, two opponents. Follow the blue checkpoint. WASD to walk, hold Shift to run; touch movement works too. Stay off the roundabout.',
        wonTitle:'🏁 First around the Arc',lostBody:'Follow the island paths back and try again.',returningBody:'They are walking back to the start. A round of pétanque while you wait?'});
    // (owner, 2026-11-15: "the baguette catch is dumb") a round of pétanque on the apron opposite the start (petanque.js)
    const p0=course.at(0),boulesAt=course.at(course.length/2+3);
    const petanque=petanqueGame(ctx,{x:boulesAt.x,z:boulesAt.z,floor,onWin:s=>bucActivity(s,'arcul-de-triumf','arcul-petanque','🎯 Carreau!','Your boule beat Mihai\'s to the jack, a point by Bucharest\'s Paris-style arch.')});
    ctx.interactables.push({x:p0.x,z:p0.z,y:floor,r:2.3,label:'Race the island runners',tourActivityIds:['arcul-race'],use:runners.begin},
        {x:boulesAt.x,z:boulesAt.z,y:floor,r:2.3,label:'Play pétanque against Mihai',tourActivityIds:['arcul-petanque'],use:s=>petanque.start(s)});
    const api={course,opponents:runners.opponents,get race(){return runners.race;},get petanque(){return petanque;},get returning(){return runners.returning;},get session(){return runners.session;},arch};
    ctx.extras.arcActivities=api;return api;
}

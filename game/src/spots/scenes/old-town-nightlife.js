// Freddo: source building/entrance in the city; a deliberately estimated interior.
// OSM n1416523788 / w657568283 and current official freddo.ro, checked 2026-11-09.
import { declareInterior } from '../precip-shelter.js';
import * as THREE from '../../../vendor/three.module.min.js';
import { makeCrowd, dressFor } from '../../crowd.js';
import { GeoBatch, centroid, inPoly, distPolyline, rng, flatGeometry } from '../kit.js';
import { facadeToward, signAtlas, bucActivity } from '../buc.js';
import { wallGeometry } from '../osm.js';
import { activityFlow, activityBlocked, onActivityCancel } from '../participation.js';
import { clubMusic, CLUB_BEAT } from '../club-music.js';
import { collide } from '../walker.js';
import {freddoRoomDetails} from './freddo-look.js';
import {danceViewFit} from '../dance-camera.js';
import {SEQUENCE,REGULAR,CIRCLE_RADIUS,newCircle,advance,press,moveProgress,crowdLevel} from '../dance-circle.js';

// (r2, 2026-11-12) plus Strada Stavropoleos west to the church and Caru' cu Bere: the `stavropoleos-cec` entry arrived on
// Smardan and its tour led to Freddo and the bookshop, never to the church it is named after.
export const OLD_TOWN_FOCUS = [[-12,-104],[286,-104],[286,-32],[62,-32],[62,89],[-12,89],[-12,-40],[-128,-40],[-128,-78],[-12,-78]];
// (owner, 2026-11-11: "old town during the day shouldn't have Freddo busy ... visibly closed with a sign that says opens at
// 10 PM") The game's Freddo is its club night: doors 22:00-05:00. The bar's published daytime hours (10:00) are not modelled.
export const nightlifeHours = hour => ({ open: hour >= 22 || hour < 5, party: hour >= 22 || hour < 5, opens: '22:00', closes: '05:00' });

function reverse(geometry) { const index = geometry.index.array; for (let i=0;i<index.length;i+=3) [index[i],index[i+1]]=[index[i+1],index[i]]; geometry.computeVertexNormals(); return geometry; }

export function buildOldTownNightlife(ctx, venueActivities) {
    const poi = ctx.data.pois.find(p => p.id === 'n1416523788'), building = ctx.data.buildings.find(b => b.id === 'w657568283');
    if (!poi || !building || !inPoly(poi.x,poi.z,building.poly)) return null;
    let street = null;
    for (const way of ctx.data.ways.filter(w=>w.name === 'Strada Smârdan')) { const q=distPolyline(poi.x,poi.z,way.pts); if(!street || q.d<street.d) street=q; }
    const front = street && facadeToward(ctx.data,poi.x,poi.z,street.cx,street.cz); if(!front) return null;
    let entry = null;
    for(let distance=2;distance<=7;distance+=.25) { const x=front.x+front.nx*distance,z=front.z+front.nz*distance;
        if(!collide(ctx.colliders,x,z,.5,ctx.ground.heightAt(x,z)+.3)) { entry={x,z,y:ctx.ground.heightAt(x,z)};break; } }
    if(!entry) return null;
    const room = new THREE.Group(); room.name='freddo-estimated-interior'; room.visible=false; ctx.add(room);
    const [cx,cz]=centroid(building.poly), dx=10000-cx,dz=8000-cz, floor=ctx.ground.heightAt(entry.x,entry.z)+.05;
    // An exact translated source footprint, never a claim of a measured internal floor plan.
    const polygon=building.poly.map(([x,z])=>[x+dx,z+dz]), b=new GeoBatch(), Q=(x,z)=>[x+dx,z+dz];
    declareInterior(ctx,{poly:polygon,y0:floor-1,y1:floor+4.4,pad:1,name:'freddo'}); // a ceilinged room: no rain or snow in it
    b.flat(polygon,floor,'#2c2923','wood');ctx.ground.addPoly(polygon,floor,floor-1,{kind:'freddo-floor'});
    const ceiling=reverse(flatGeometry(polygon,floor+4.2));b.add(ceiling,'freddoCeiling',null,'#151713');ceiling.dispose();
    const wall=reverse(wallGeometry(polygon,floor,floor+4.2,{bay:3,floor:4.2},floor,'#332c22'));b.add(wall,'paint',null,'#332c22');wall.dispose();
    for(let i=0;i<polygon.length;i++) { const a=polygon[i],p=polygon[(i+1)%polygon.length];
        ctx.collider({wall:true,ax:a[0],az:a[1],bx:p[0],bz:p[1],x:(a[0]+p[0])/2,z:(a[1]+p[1])/2,r:Math.hypot(a[0]-p[0],a[1]-p[1])/2+.5,y0a:floor-1,y1a:floor+4.2,y0b:floor-1,y1b:floor+4.2,intended:true}); }
    // Furniture layout, lighting and DJ position are explicitly artistic estimates.
    const [barX,barZ]=Q(11,58), [djX,djZ]=Q(13,49);
    b.box(barX,floor,barZ,.8,1.08,6,'#55352e','wood',.25);b.box(barX,floor+1.08,barZ,.92,.08,6.2,'#211c20','stone',.25);
    ctx.box(barX,barZ,.4,3,.25,{prop:true,y0:floor,y1:floor+1.2});
    b.box(djX,floor,djZ,4,1.2,1,'#19191e','plastic');
    for(const x of [-1,1]) {b.cyl(djX+x*.7,floor+1.23,djZ,.28,.03,'#22252e','plastic',16);b.box(djX+x*.27,floor+1.23,djZ,.32,.05,.5,'#414455','metal');}
    for(const [x,z] of [Q(7,52),Q(20,47)]) {b.box(x,floor,z,.75,2.2,.65,'#15171b','plastic');for(const y of [.6,1.5]) b.cyl(x,floor+y,z,.23,.08,'#313238','metal',12);}
    const disco=new THREE.Group();disco.name='freddo-moving-lights';disco.position.set(10000,0,8000);room.add(disco);
    const colours=['#ffd38d','#6d8fe1','#ffcf83'];
    const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.28,2),new THREE.MeshStandardMaterial({color:'#b7afa0',metalness:.95,roughness:.12,flatShading:true}));ball.position.set(10000,floor+3.45,8000);room.add(ball);
    for(let i=0;i<3;i++){const light=new THREE.SpotLight(colours[i],65,15,Math.PI*.34,.75,2);light.position.set(9997+i*3,floor+3.8,8000+(i-1)*2);light.target.position.set(10000+(i-1),floor+.9,8000);room.add(light,light.target);}
    // A small warm ceiling fill keeps the visitor's full dance steps readable.
    // It stays inside the estimated room and never spills onto the street.
    const [fillX,fillZ]=Q(18.8,56.7),danceFill=new THREE.PointLight('#ffdfab',24,8,2);danceFill.position.set(fillX,floor+2.8,fillZ);room.add(danceFill);
    const sign=signAtlas([{x:djX,y:floor+2.5,z:djZ+.6,yaw:0,w:3,h:.65,text:'Freddo',bg:'#24231f',fg:'#f5edda',font:q=>`italic 700 ${q}px Georgia, serif`,border:false}],{name:'freddo-room-sign',night:.7});if(sign)room.add(sign);
    const details=freddoRoomDetails(ctx,b,{building,Q,floor,barX,barZ,djX,djZ,front}),staticRoom=b.build('freddo-room',{castShadow:false,matOverrides:details});room.add(staticRoom);
    // the regular who leads the dance (a fictional character) stands beside the dance slot, facing it; the guests keep clear
    const REGULAR_AT=[17.2,55.2]; // (right of the visitor in the round's camera, clear of the panel)
    const random=rng(713), indoor=makeCrowd({max:54,city:'bucharest',season:'summer',rng:random,castShadow:false}), dancers=[];
    indoor.object.name='freddo-disco-crowd';room.add(indoor.object);
    // Preserve all54 guests while leaving a continuous estimated circulation
    // aisle from the doorway through the dance slot to the bar's public side.
    const aisle=[[22,57],[18.8,56.7],[18.8,59.5],[16,60.8],[12.5,58]],clusters=[[8.6,60.7],[15.2,54.4],[14.5,58.3],[19.5,52.5],[18.5,61.5],[17.3,55.2],[20.5,54.8],[16,51.5]];
    for(let attempt=0;attempt<16000&&dancers.length<54;attempt++){const centre=clusters[attempt%clusters.length],angle=random()*Math.PI*2,radius=.35+Math.sqrt(random())*2.1,x=centre[0]+Math.cos(angle)*radius,z=centre[1]+Math.sin(angle)*radius;
        if(!inPoly(x,z,building.poly) || distPolyline(x,z,[...building.poly,building.poly[0]]).d<.45 ||
            Math.hypot(x-18.8,z-56.7)<1.2 || Math.hypot(x-REGULAR_AT[0],z-REGULAR_AT[1])<1.0 || distPolyline(x,z,aisle).d<1.05 || Math.hypot(x-22,z-57)<1.4 || Math.hypot(x-22,z-57.8)<1.9 || Math.hypot(x-13,z-49)<1.45 ||dancers.some(p=>Math.hypot(x+dx-p.x,z+dz-p.z)<.86)||
            collide(ctx.colliders,x+dx,z+dz,.3,floor+.2))continue;
        dancers.push({x:x+dx,z:z+dz,face:0,phase:random()*Math.PI*2,scale:.92+random()*.13,speed:.82+random()*.35,yaw:Math.atan2(centre[0]-x,centre[1]-z),motion:random()});
    }
    if(dancers.length!==54)throw new Error('Freddo circulation must preserve all54 virtual guests');
    const outfits=[];indoor.count=dancers.length;for(let i=0;i<dancers.length;i++){const outfit=dressFor('bucharest','summer',null,random);outfit.flags=0;outfit.top=['#161b1d','#eee9dd','#aa927a','#394b50','#80554a','#262726','#9b927c'][i%7];outfit.bottom=['#252a2e','#343638','#3a3028'][i%3];outfits.push(outfit);indoor.dress(i,outfit);}
    // A source-aligned street view of the same54 virtual guests and furnishings
    // behind the actual glazed frontage. The portal view is mutually exclusive.
    const frontage=ctx.extras.freddoFrontage,preview=new THREE.Group(),previewGeometries=[];preview.name='freddo-visible-street-interior';ctx.add(preview);
    const previewCrowd=makeCrowd({max:54,city:'bucharest',season:'summer',rng:rng(713),castShadow:false});previewCrowd.count=54;preview.add(previewCrowd.object);outfits.forEach((o,i)=>previewCrowd.dress(i,o));
    // Only the room's wall behind the glazing is left out of the copy: its other walls must stay, since the source building's
    // own walls face outward and are not drawn from inside (owner, 2026-11-11: without them the ground floor was a hole
    // through the building to the next street).
    const glazedEdge=frontage&&[Q(...frontage.a),Q(...frontage.b)];
    if(frontage){const copy=staticRoom.clone(true);copy.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone(),pos=g.attributes.position,kept=[];for(let i=0;i<g.index.count;i+=3){const t=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];const a=glazedEdge[0],z=glazedEdge[1],ex=z[0]-a[0],ez=z[1]-a[1],L=Math.hypot(ex,ez),boundary=t.every(k=>Math.abs((pos.getX(k)-a[0])*ez-(pos.getZ(k)-a[1])*ex)/L<.025);if(!boundary)kept.push(...t);}g.setIndex(kept);o.geometry=g;o.userData.shared=true;previewGeometries.push(g);});preview.add(copy);preview.position.set(-dx,frontage.baseY-floor,-dz);
        const warm=new THREE.PointLight('#ffd395',20,14,2);warm.position.set(cx,frontage.baseY+3.1,cz);ctx.add(warm);
    }else preview.visible=false;
    // A door sign while closed: on the facade beside the entrance, facing the street.
    const closedSign=signAtlas([{x:front.x+front.nx*.2,y:entry.y+2.15,z:front.z+front.nz*.2,yaw:Math.atan2(front.nx,front.nz),w:1.5,h:.42,text:'ÎNCHIS · deschidem la 22:00',bg:'#efe6d2',fg:'#3a2a1f',font:q=>`700 ${q}px Georgia, serif`,border:true},
        {x:front.x+front.nx*.2,y:entry.y+1.78,z:front.z+front.nz*.2,yaw:Math.atan2(front.nx,front.nz),w:1.5,h:.26,text:'Closed · opens at 22:00',bg:'#efe6d2',fg:'#3a2a1f',font:q=>`italic 600 ${q}px Georgia, serif`,border:false}],{name:'freddo-closed-sign',night:.5});
    if(closedSign)ctx.add(closedSign);
    const flow=activityFlow(ctx), music=clubMusic(), slot={x:18.8+dx,z:56.7+dz,y:floor}, spawn={x:22+dx,z:57+dz,y:floor};
    let lastSession=null,returnPose=null,mapUpdate=null,dancing=false, disposed=false, localHour=23, clockT=0,danceCamera=null;
    const avatar=makeCrowd({max:1,city:'bucharest',season:'summer',rng:rng(604),castShadow:false});avatar.count=1;avatar.object.name='player-dancing-avatar';avatar.object.visible=false;room.add(avatar.object);
    const look=dressFor('bucharest','summer',null,rng(604));look.top='#f1b746';look.bottom='#243d61';look.flags=0;avatar.dress(0,look);
    const stopDance=s=>{dancing=false;avatar.object.visible=false;
        if(danceCamera&&s){danceCamera.parent.add(s.camera);s.camera.position.copy(danceCamera.position);s.camera.quaternion.copy(danceCamera.quaternion);danceCamera=null;}
        if(s?.ctl.rig)s.ctl.rig.rotation.z=0;s?.ctl.place?.();};
    const restoreMap=()=>{if(mapUpdate && lastSession?.map){lastSession.map.update=mapUpdate;mapUpdate=null;}};
    const leave=s=>{s.cancelActivities?.('club-exit');stopDance(s);room.visible=false;restoreMap();music.pause();const p=returnPose||entry;s.ctl.enter(p.x,p.z,p.heading??0,p.y);s.returnFocus?.();};
    const frameAvatar=(s,r,position,upper)=>{if(!(document.body.classList.contains('touch')||innerWidth<=600||innerHeight<=500))return;
        const fit=danceViewFit({width:innerWidth,height:innerHeight,panel:r.ui.getBoundingClientRect(),position:{x:spawn.x,y:floor+2.05,z:spawn.z+.8},target:slot,avatar:{...position,upper},fov:s.camera.fov});r.cameraFit=fit;
        s.camera.position.y=fit.positionY;s.camera.lookAt(fit.look.x,fit.look.y,fit.look.z);};
    // "Intră în cerc" (dance-circle.js): the regular shows each move, the visitor repeats it on a gold pulse, and the floor
    // turns toward a growing streak. watching: 0-3 (how wide a ring of guests has turned), cheering: the end of the round.
    const regular=makeCrowd({max:1,city:'bucharest',season:'summer',rng:rng(88),castShadow:false});regular.count=1;regular.object.name='freddo-regular-fictional';regular.object.userData.fictional=true;room.add(regular.object);
    regular.dress(0,{top:'#b3262e',bottom:'#1d1f24',skin:'#c99f80',hair:'#1f1a17',acc:'#e9e2d0',flags:0});
    const lead={x:REGULAR_AT[0]+dx,z:REGULAR_AT[1]+dz},leadYaw=Math.atan2(lead.x-slot.x,lead.z-slot.z),leadMouth={x:lead.x,y:floor+2,z:lead.z};
    let watching=0,cheering=0,leadPose=null,leadBubble=null;
    const stopCircle=s=>{watching=0;cheering=0;leadPose=null;stopDance(s);};
    const beginDance=s=>{
        if(!room.visible || !nightlifeHours(localHour).party || Math.hypot(s.position.x-slot.x,s.position.z-slot.z)>2.1)return false;
        const circle=newCircle(),NAME={left:'← LEFT',right:'RIGHT →',spin:'↻ SPIN'},beatAt=r=>music.beat??r.elapsed/CLUB_BEAT;
        const say=(r,line)=>{const layer=s.ui?.bubbles;if(layer){const old=leadBubble&&layer.list.find(q=>q.el===leadBubble);if(old)old.until=0;leadBubble=layer.say(leadMouth,line[0],line[1],'friendly','ro');leadBubble.dataset.prio='1';}
            const ro=document.createElement('b');ro.lang='ro';ro.textContent=`„${line[0]}”`;const en=document.createElement('small');en.textContent=line[1];en.style.cssText='display:block;font-style:italic;color:#c9c5ba';r.line.replaceChildren(ro,en);r.said.push(line[0]);};
        const on=(r,ev)=>{r.events.push(ev.type);
            if(ev.type==='cue'){r.status.textContent=`The regular shows: ${NAME[ev.move]}`;if(!r.greeted){r.greeted=true;say(r,REGULAR.start);}}
            else if(ev.type==='your-turn'){r.status.textContent=`${circle.index+1}/${SEQUENCE.length} · your turn: ${NAME[ev.move]} on a gold pulse`;if(!r.invited){r.invited=true;say(r,REGULAR.turn);}}
            else if(ev.type==='go'){r.move=ev.move;r.status.textContent=`${ev.move==='spin'?'Turn all the way around':ev.move==='left'?'Left foot out, tap, together':'Right foot out, tap, together'}…`;}
            else if(ev.type==='off-beat')r.status.textContent='Right move, off the beat: catch the next gold pulse';
            else if(ev.type==='ignored'){if(ev.why==='watch')r.status.textContent='Watch the regular first, then repeat the move';}
            else if(ev.type==='miss'){say(r,REGULAR.miss);r.status.textContent=ev.why==='wrong'?'Not that one. Watch again.':'Too late. Watch again.';}
            else if(ev.type==='restart'){say(r,REGULAR.restart);r.status.textContent='Three misses in a row: back to the first move.';}
            else if(ev.type==='hit'){if(circle.streak===4)say(r,REGULAR.streak);}
            else if(ev.type==='complete'){say(r,REGULAR.end);r.finish=2.8;cheering=1;r.status.textContent='The circle claps you out.';}
            watching=crowdLevel(circle.streak);};
        const attempt=(move,r)=>{if(r.finish!=null)return;const beat=beatAt(r),ev=press(circle,move,beat);r.inputs.push({move,beat,result:ev.type});on(r,ev);};
        return flow.begin(s,{title:'🪩 Intră în cerc · Freddo',help:'A regular shows a move; repeat it on a gold pulse. A / D / Space (or ← / →), or tap the matching move. Eight moves get you into the circle.',action:'← Left · A / E',cameraRide:true,
            started(_s,r){r.elapsed=0;r.inputs=[];r.events=[];r.said=[];r.circle=circle;r.sequence=SEQUENCE;dancing=true;avatar.object.visible=true;watching=0;cheering=0;
                avatar.set(0,{x:slot.x,y:floor,z:slot.z,yaw:Math.atan2(spawn.x-slot.x,spawn.z-slot.z),phase:0,amp:0,pose:'stand',scale:1,prop:null});
                const compact=document.body.classList.contains('touch')||innerWidth<=600||innerHeight<=500||s.camera.aspect<.75;
                if(compact){r.ui.querySelector('[data-help]').textContent='Watch the regular, then repeat the move on a gold pulse.';r.button.textContent='← Left';}
                danceCamera={parent:s.camera.parent,position:s.camera.position.clone(),quaternion:s.camera.quaternion.clone()};ctx.scene.add(s.camera);s.camera.position.set(spawn.x,floor+2.05,spawn.z+.8);s.camera.lookAt(slot.x,floor+(compact?1.4:1),slot.z);
                const nav=r.ui.querySelector('nav');for(const [move,label] of [['right',compact?'Right →':'Right → · D'],['spin',compact?'Spin ↻':'Spin ↻ · Space']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.move=move;button.onclick=()=>attempt(move,r);nav.insertBefore(button,nav.querySelector('[data-leave]'));}
                r.line=document.createElement('p');r.line.setAttribute('aria-live','polite');r.line.style.cssText='min-height:2.6em;margin:6px 0;font:600 15px/1.3 Georgia,serif';r.status.before(r.line);
                r.status.textContent='The regular in the red shirt has seen you.';r.pulse=document.createElement('div');r.pulse.style.cssText='height:7px;border-radius:5px;margin:8px 0;background:#665f4e';r.ui.querySelector('nav').before(r.pulse);frameAvatar(s,r,{x:slot.x,y:floor,z:slot.z},1.95);},
            actioned(_s,r){attempt('left',r);},
            key(e,r){const move={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'spin'}[e.code];if(!move)return false;if(e.type==='keydown'&&!e.repeat)attempt(move,r);return true;},
            update(dt,_s,r){r.elapsed+=dt;const beat=beatAt(r);r.beatPhase=beat-Math.floor(beat);const onBeat=Math.min(r.beatPhase,1-r.beatPhase)<.3;
                for(const ev of advance(circle,beat))on(r,ev);
                const answering=circle.phase==='answer';
                r.pulse.style.background=onBeat?(answering?'#ffd36b':'#a8956a'):'#665f4e';r.pulse.style.boxShadow=onBeat&&answering?'0 0 12px #ffd36b66':'none';
                const facing=Math.atan2(spawn.x-slot.x,spawn.z-slot.z),at=(origin,move,t,turn)=>{const side=move==='left'?-1:move==='right'?1:0,step=Math.sin(t*Math.PI);
                    return{x:origin.x+side*step*.42*Math.cos(facing)+step*.08*Math.sin(facing),z:origin.z-side*step*.42*Math.sin(facing)+step*.08*Math.cos(facing),y:floor+Math.max(0,Math.sin(t*Math.PI*4))*.05,yaw:turn+(move==='spin'?Math.PI*2*t:0)};};
                // the visitor's own move
                const doing=circle.phase==='do',t=moveProgress(circle,beat,'do'),move=doing?SEQUENCE[circle.index]:null,me=at(slot,move,t,facing);
                avatar.set(0,{x:me.x,y:me.y,z:me.z,yaw:me.yaw,phase:doing?t*Math.PI*4:beat*Math.PI,amp:doing ? .95 : .12,pose:cheering||(move==='spin'&&doing)?'cheer':'walk',scale:1,prop:null});frameAvatar(s,r,{x:me.x,y:me.y,z:me.z},move==='spin'&&doing?2.32:1.95);
                // the regular shows the move first
                const showing=circle.phase==='cue'&&beat>=circle.at,tc=moveProgress(circle,beat,'cue'),shown=showing?SEQUENCE[circle.index]:null;
                leadPose={...at(lead,shown,tc,leadYaw),phase:showing?tc*Math.PI*4:beat*Math.PI,amp:showing ? .95 : .2,pose:cheering||(shown==='spin'&&showing)?'cheer':answering?'point':'walk'};
                r.progress.value=(circle.index+t)/SEQUENCE.length;
                for(const button of r.ui.querySelectorAll('[data-move]'))button.disabled=!answering;r.busy=!answering;
                if(r.finish!=null){r.finish-=dt;if(r.finish<=0)flow.complete();}},
            cancel:stopCircle,complete(_s){const tries=circle.misses;stopCircle(_s);bucActivity(_s,'old-town-lipscani','freddo-dance','🪩 Ești în cerc!',tries?`Eight moves after the regular at Freddo, ${tries} slip${tries===1?'':'s'} forgiven. The floor made room for you.`:'Eight moves after the regular at Freddo without a slip. The floor made room for you.');}});
    };
    const visible=s=>room.visible && !activityBlocked(s);
    ctx.interactables.push({x:entry.x,z:entry.z,y:entry.y,r:2.1,source:poi.id,building:building.id,tourActivityIds:['freddo-dance'],tourAvailable:()=>nightlifeHours(localHour).open,
        label:()=>nightlifeHours(localHour).open?'Intră în cerc · the dance floor at Freddo':'Freddo · closed · opens at 22:00',
        cond:()=>!room.visible,
        use(s){if(!nightlifeHours(localHour).open){s.ui.toast('Freddo is closed','The club night starts at 22:00 and runs until 05:00. Come back tonight.');return;}lastSession=s;returnPose={...s.position,heading:s.ctl.heading};room.visible=true;
            if(s.map && !mapUpdate){mapUpdate=s.map.update;s.map.update=function(dt,p){return mapUpdate.call(this,dt,room.visible?{...entry,heading:p.heading}:p);};}
            s.ctl.enter(spawn.x,spawn.z,Math.PI/2,spawn.y);s.ui.toast('Freddo · Smârdan 24','DJs, cocktails and a late dance floor. Closing time: 05:00.');s.returnFocus?.();}});
    ctx.interactables.push({hidden:true,x:spawn.x,z:spawn.z,y:floor,r:1.25,label:'Return to Smârdan',cond:visible,use:leave},
        {x:slot.x,z:slot.z,y:floor,r:2,label:()=>nightlifeHours(localHour).party?'Intră în cerc · dance after the regular':'Dancing starts late · come back after 22:00',cond:visible,use:beginDance},
        {x:barX+1.5,z:barZ,y:floor,r:1.7,label:'Pour a shot · Freddo',cond:visible,use:s=>venueActivities.start(s,'shot',{name:'Freddo',address:'Strada Smârdan 24',activity:'freddo-shot'})});
    const previousObstacles=ctx.extras.obstacles;
    ctx.extras.obstacles=()=>[...(previousObstacles?.()||[]),...(room.visible?[...dancers,lead].map(p=>({x:p.x,z:p.z,y:floor,fx:0,fz:1,width:.6,length:.54})):[])];
    onActivityCancel(ctx,reason=>{stopCircle(lastSession);music.pause();if(room.visible && ['mode','teleport'].includes(reason))leave(lastSession);});
    ctx.onUpdate((dt,s)=>{lastSession=s;clockT-=dt;if(clockT<=0){localHour=s._conditions().hour;clockT=1;}
        const hours=nightlifeHours(localHour),blocked=activityBlocked(s),party=hours.party;
        const distance=Math.hypot(s.position.x-entry.x,s.position.z-entry.z),volume=party&&!blocked?(room.visible ? .82 : Math.max(0,1-distance/55)**2*.6):0;music.update(s.sound,volume,room.visible);
        if(room.visible && !hours.open){leave(s);return;}
        // (the room copy fills the glazed frontage: it stays, or the ground floor reads as a hole through the building;
        // only the guests behind the glass leave while the club is closed)
        preview.visible=!!frontage&&!room.visible;previewCrowd.object.visible=hours.open;
        if(closedSign)closedSign.visible=!hours.open;
        ball.rotation.y+=dt*.3;disco.rotation.y=Math.sin(s.t*.18)*.12;
        // guests inside the circle's radius turn toward the visitor at a human pace (never a jump) and turn back after a miss
        const ring=dancing?(cheering?CIRCLE_RADIUS[3]:CIRCLE_RADIUS[watching]):0;
        for(let i=0;i<dancers.length;i++){const p=dancers[i],beatPhase=s.t/CLUB_BEAT*Math.PI*p.speed+p.phase,far=Math.hypot(p.x-slot.x,p.z-slot.z),want=far<ring?1:0;p.face+=Math.max(-dt*1.4,Math.min(dt*1.4,want-p.face));
            const k=p.face*p.face*(3-2*p.face),toward=Math.atan2(p.x-slot.x,p.z-slot.z),swing=Math.atan2(Math.sin(toward-p.yaw),Math.cos(toward-p.yaw));
            const usual=!party?'talk':p.motion<.045?'cheer':p.motion<.2?'wave':p.motion<.65?'walk':p.motion<.93?'talk':'phone',pose=k>.6?(cheering||(watching>=3&&p.motion<.6)?'cheer':watching>=2&&p.motion<.35?'wave':'walk'):usual,groove=party&&pose==='walk',values={x:p.x+Math.sin(beatPhase)*.035,y:floor+(groove?Math.max(0,Math.sin(beatPhase))*.035:0),z:p.z+Math.cos(beatPhase*.7)*.025,yaw:p.yaw+swing*k+Math.sin(beatPhase*.5)*.12*(1-k*.6),phase:groove?beatPhase:p.phase,amp:groove ? .48 : 0,pose,scale:p.scale,prop:p.motion>.93&&k<.6?'phone':null};indoor.set(i,values);previewCrowd.set(i,values);}
        // the regular: his own groove beside the dance slot, or the move he is showing
        {const beatPhase=s.t/CLUB_BEAT*Math.PI,q=dancing&&leadPose?leadPose:{x:lead.x,y:floor+Math.max(0,Math.sin(beatPhase))*.03,z:lead.z,yaw:leadYaw+Math.sin(beatPhase*.5)*.1,phase:beatPhase,amp:party ? .4 : 0,pose:party?'walk':'talk'};
            regular.set(0,{x:q.x,y:q.y,z:q.z,yaw:q.yaw,phase:q.phase,amp:q.amp,pose:q.pose,scale:1,prop:null});}
        if(!room.visible)return;
        if(Math.hypot(s.position.x-10000,s.position.z-8000)>40){room.visible=false;restoreMap();music.pause();}
    });
    const api={room,entry,spawn,slot,polygon,source:{poi:poi.id,building:building.id},interiorEstimated:true,dancers,regular:lead,music,leave,beginDance,get circle(){return{watching,cheering};},get active(){return dancing||room.visible;},cancel(reason){if(flow.active)flow.cancel(reason);stopCircle(lastSession);music.pause();},
        dispose(){if(disposed)return;disposed=true;api.cancel('exit');restoreMap();music.dispose();indoor.dispose();previewCrowd.dispose();regular.dispose();previewGeometries.forEach(g=>g.dispose());avatar.dispose();}};
    (ctx.extras.sceneCleanups||=[]).push(api.dispose);ctx.extras.oldTownNightlife=api;
    return api;
}

// A walking race against two runners over a course (race-course.js; a closed lap, or an open run to a finish): the
// runners stand at the start, run it when the visitor starts it, and walk back afterwards. The scene supplies a checked course (flat, clear of colliders and
// carriageways) and the place for the "race" prompt; a win records `spot:activity`.
//
//   runnersRace(ctx, course, { floor, spot, activity, title, help, wonTitle, ... }) → { begin(s), race, returning, session, opponents }
import * as THREE from '../../vendor/three.module.min.js';
import { activityFlow } from './participation.js';
import { createRace } from './race-course.js';
import { Crowd } from './people.js';
import { collide } from './walker.js';
import { bucActivity } from './buc.js';

/** Half the marked lane width and the runners' offsets from its centre. */
const LANE_HALF_M=1.5,RIVAL_LANE_M=.85;

export function runnersRace(ctx,course,{floor,owner=ctx,spot,activity,title,help,wonTitle,lostBody='Walk back to the start and try again.',
    returningBody='They are walking back to the start.',name='race-opponents',routeName='virtual-race-course',seed=1936,personas=['local_young','tourist_it'],raceOpts,
    action='Start the race',wonBody=(len,sec)=>`You beat both runners over ${len}m in ${sec}s.`,onState=null}) {
    // the two runners stand on the start line either side of the visitor's lane, and keep to their side of it all the way
    const flow=activityFlow(ctx),grid=[3.6,3.6],lanes=[-RIVAL_LANE_M,RIVAL_LANE_M],positions=[...grid];let returning=false,race=null,session=null;
    const laneAt=(s,i)=>{const p=course.at(s);return{...p,x:p.x+p.tz*lanes[i],z:p.z-p.tx*lanes[i]};};
    const rivals=new Crowd({ground:ctx.ground,city:'bucharest',walkers:0,paths:[],seed,personas:{local_young:1},
        groups:grid.map((s,i)=>{const p=laneAt(s,i);return{x:p.x,z:p.z,r:0,n:1,act:'watch',y:floor,personas:[personas[i]],fixedYaw:true,yaw:Math.atan2(p.tx,p.tz)};})});
    rivals.group.name=name;ctx.add(rivals.group);
    for(const p of rivals.peds){p.driven=true;p.pose=null;}
    const previousObstacles=ctx.extras.obstacles;
    ctx.extras.obstacles=()=>[...(previousObstacles?.()||[]),...rivals.peds.map(p=>({x:p.x,z:p.z,y:p.y,fx:Math.sin(p.yaw),fz:Math.cos(p.yaw),length:.34,width:.5,ped:p}))];
    const clearRival=(p,i,player)=>{
        const old=rivals.peds[i],distance=q=>Math.hypot(p.x-q.x,p.z-q.z),prior=q=>Math.hypot(old.x-q.x,old.z-q.z);
        if(player&&distance(player)<.72&&distance(player)<=prior(player))return false;
        if(rivals.peds.some((q,j)=>j!==i&&distance(q)<.62&&distance(q)<=prior(q)))return false;
        const h=ctx.ground.groundAt(p.x,p.z,floor+.4);
        return Number.isFinite(h)&&h<floor+.7&&!collide(session?.spot.colliders||ctx.colliders,p.x,p.z,.28,h+.25);
    };
    const lie=(x,z)=>{const h=ctx.ground.groundAt(x,z,floor+1);return Number.isFinite(h)?h:floor;}; // (a long straight is not level: the markings lie on the ground)
    // ---- the course, shown as a game overlay (not paving): a lit lane with chevrons along the whole course, a start line,
    // a gate that pulses at the next checkpoint and a finish tape between two posts. Unlit materials, drawn over the
    // ground, so it reads the same by day and at night.
    const overlay=new THREE.Group();overlay.name=routeName;overlay.userData.noFloor=true;overlay.visible=false;owner.add(overlay);
    const glow=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
    const strip=(material,quads,order=6)=>{const pos=[];for(const q of quads)pos.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3]);
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const m=new THREE.Mesh(g,material);m.renderOrder=order;m.frustumCulled=false;m.userData.noFloor=true;overlay.add(m);return m;};
    const across=(s,u,lift=.05)=>{const p=course.at(s),x=p.x+p.tz*u,z=p.z-p.tx*u;return[x,lie(x,z)+lift,z];}; // a point u metres to the side of the course at s
    { const band=[],edges=[],chevrons=[],n=Math.ceil(course.length/1.5);
        for(let i=0;i<n;i++){const s0=i*course.length/n,s1=(i+1)*course.length/n;
            band.push([across(s0,-LANE_HALF_M),across(s0,LANE_HALF_M),across(s1,LANE_HALF_M),across(s1,-LANE_HALF_M)]);
            for(const side of[-1,1])edges.push([across(s0,side*LANE_HALF_M,.06),across(s0,side*(LANE_HALF_M-.16),.06),across(s1,side*(LANE_HALF_M-.16),.06),across(s1,side*LANE_HALF_M,.06)]);}
        for(let s=7;s<course.length-2;s+=4)for(const side of[-1,1])chevrons.push([across(s,0,.06),across(s+.7,0,.06),across(s-.2,side*.9,.06),across(s-.9,side*.9,.06)]); // arrowheads pointing along the course
        strip(glow('#35c8ff',.2),band,5);strip(glow('#8fe6ff',.95),edges);strip(glow('#ffffff',.85),chevrons); }
    strip(glow('#ffffff',.95),[[across(3.9,-LANE_HALF_M-.3,.07),across(3.9,LANE_HALF_M+.3,.07),across(4.35,LANE_HALF_M+.3,.07),across(4.35,-LANE_HALF_M-.3,.07)]],7); // the start line, at the runners' toes
    // the finish: two posts, a tape between them at chest height and a chequered band on the ground
    { const end=course.length,squares=[[],[]],e=course.at(end),yaw=Math.atan2(e.tx,e.tz);
        for(let i=0;i<8;i++)for(let j=0;j<2;j++){const u0=-LANE_HALF_M+i*LANE_HALF_M/4,u1=u0+LANE_HALF_M/4,s0=end-.8+j*.4;squares[(i+j)%2].push([across(s0,u0,.07),across(s0,u1,.07),across(s0+.4,u1,.07),across(s0+.4,u0,.07)]);}
        strip(glow('#ffffff',.95),squares[0],7);strip(glow('#15181c',.9),squares[1],7);
        for(const side of[-1,1]){const[x,y,z]=across(end,side*(LANE_HALF_M+.15),0),post=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.3,8),glow('#f4f4f4',1));post.position.set(x,y+1.15,z);post.userData.noFloor=true;overlay.add(post);}
        const[x,y,z]=across(end,0,0),tape=new THREE.Mesh(new THREE.BoxGeometry(LANE_HALF_M*2+.3,.14,.02),glow('#ff3d3d',.95));tape.position.set(x,y+1.05,z);tape.rotation.y=yaw;tape.userData.noFloor=true;tape.renderOrder=7;overlay.add(tape);
        const top=new THREE.Mesh(new THREE.BoxGeometry(LANE_HALF_M*2+.4,.08,.08),glow('#f4f4f4',1));top.position.set(x,y+2.3,z);top.rotation.y=yaw;top.userData.noFloor=true;overlay.add(top);
        overlay.userData.finishTape=tape; }
    // the next checkpoint: a ring on the ground and a post on each side of the lane, pulsing
    const marker=new THREE.Group();marker.name='virtual-race-checkpoint';marker.userData.noFloor=true;marker.visible=false;overlay.add(marker);
    const gateMaterial=glow('#ffd23f',.95),ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.09,6,40),gateMaterial);ring.rotation.x=Math.PI/2;ring.position.y=.08;ring.renderOrder=8;marker.add(ring);
    for(const side of[-1,1]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2,8),gateMaterial);post.position.set(side*(LANE_HALF_M+.1),1,0);post.renderOrder=8;marker.add(post);}
    const beam=new THREE.Mesh(new THREE.BoxGeometry(LANE_HALF_M*2+.3,.07,.07),gateMaterial);beam.position.y=2;beam.renderOrder=8;marker.add(beam);
    const placeMarker=(q,t)=>{const last=q.nextCheckpoint>=q.length-.01;marker.visible=!last;if(last)return; // (the last checkpoint is the finish tape itself)
        const p=course.at(q.nextCheckpoint);marker.position.set(p.x,lie(p.x,p.z),p.z);marker.rotation.y=Math.atan2(p.tx,p.tz);
        const k=.5+.5*Math.sin(t*5);ring.scale.setScalar(.85+.3*k);gateMaterial.opacity=.6+.4*k;};
    /** "↑ 14 m": where the next checkpoint (or the finish) is, when it is not in front of the camera */
    const pointer=(s,q)=>{const p=course.at(q.nextCheckpoint),c=s.ctl,dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),turn=Math.atan2(Math.sin(Math.atan2(-dx,-dz)-(c.heading||0)),Math.cos(Math.atan2(-dx,-dz)-(c.heading||0)));
        if(Math.abs(turn)<.6||d<1.5)return'';return` · ${q.nextCheckpoint>=q.length-.01?'finish':'checkpoint'} ${['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(turn/(Math.PI/4))%8+8)%8]} ${Math.round(d)} m`;};
    function clearCourse() {
        overlay.visible=false;
        marker.visible=false;
        race=null;
        returning=positions.some((p,i)=>Math.abs(p-grid[i])>.001);
    }
    function beginRace(s) {
        if(returning){s.ui.toast('The runners are returning',returningBody);return;}
        const engine=createRace(course,raceOpts);let awarded=false;
        const began=flow.begin(s,{title,lockWalker:false,action,
            help: typeof help === 'function' ? help() : help,
            actioned(_s,r){
                // The two waiting runners and the interaction prompt mark the start.
                // Only a successful start puts virtual paint on the square.
                if(engine.start(s.position)){
                    overlay.visible=true;
                    r.button.hidden=true;
                    s.input?.keys?.clear?.();
                }
            },
            update(dt,_s,r){
                if(dt>0)engine.tick(dt,s.position,{canAdvanceRival:(_p,_r,i,next)=>clearRival(laneAt(next,i),i,s.position)});
                const q=engine.snapshot();race=engine;onState?.(q,s);
                if(q.state==='ready'){r.status.textContent='The two runners wait on the line: Start when ready. A win earns the race achievement.';return;}
                placeMarker(q,s.t);
                r.progress.value=q.progress/q.length;
                r.status.textContent=q.state==='countdown'?`Ready… ${Math.ceil(q.countdown)}`:`${q.elapsed.toFixed(1)}s · checkpoint ${q.checkpoint}/${q.checkpoints} · ${Math.round(q.length-q.progress)}m to finish${q.offCourse?' · Return to the blue lane':pointer(s,q)}`;
                if(q.state==='won'&&!awarded){awarded=true;flow.complete();}
                else if(q.state==='lost'){s.ui.toast('The runners won this one',q.reason+'. '+lostBody);flow.cancel('race-lost');}
            },
            complete(){clearCourse();bucActivity(s,spot,activity,wonTitle,wonBody(Math.round(course.length),engine.snapshot().elapsed.toFixed(1)));},
            cancel(){engine.cancel();clearCourse();},
        });
        if(began){session=s;race=engine;}
    }
    ctx.onUpdate((dt,s)=>{
        const q=race?.snapshot();
        if(q){for(let i=0;i<positions.length;i++)positions[i]=q.rivals[i].progress;}
        else if(returning){
            let ready=true;for(let i=0;i<positions.length;i++){
                let delta=((grid[i]-positions[i])%course.length+course.length)%course.length;if(delta>course.length/2)delta-=course.length;
                if(course.open)delta=grid[i]-positions[i]; // an open course is walked back the way it was run, never "round"
                if(Math.abs(delta)>.001){
                    const stepped=positions[i]+Math.sign(delta)*Math.min(Math.abs(delta),dt*2.7),next=course.open?stepped:(stepped+course.length)%course.length;
                    if(clearRival(laneAt(next,i),i,s.position))positions[i]=next;
                    ready=false;
                }
            }returning=!ready;
        }
        for(let i=0;i<rivals.peds.length;i++){
            const p=rivals.peds[i],at=laneAt(positions[i],i),oldX=p.x,oldZ=p.z;p.x=at.x;p.z=at.z;p.y=ctx.ground.groundAt(at.x,at.z,floor+.4);
            p.speed=dt?Math.hypot(p.x-oldX,p.z-oldZ)/dt:0;
            if(p.speed>.01)p.tyaw=Math.atan2(p.x-oldX,p.z-oldZ);
            p.yaw+=Math.atan2(Math.sin(p.tyaw-p.yaw),Math.cos(p.tyaw-p.yaw))*Math.min(1,dt*8);p.phase+=dt*p.speed*4.6;
        }
        rivals.update(dt,null,s.camera);
    });
    (ctx.extras.sceneCleanups||=[]).push(()=>{race?.cancel();clearCourse();session=null;rivals.dispose();rivals.group.removeFromParent();ctx.extras.obstacles=previousObstacles;});
    return {begin:beginRace,opponents:rivals,get race(){return race?.snapshot()||null;},get returning(){return returning;},get session(){return session;}};
}

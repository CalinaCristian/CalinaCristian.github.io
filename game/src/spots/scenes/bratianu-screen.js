// Brătianu 44 has a single continuous, opaque back panel. When viewed from
// the ramps, this panel can entirely screen the two high-detail interiors.
import { Box3, Vector3 } from '../../../vendor/three.module.min.js';

export function screenRooms(scene,group,{a,b,base,top}) {
    const wall=group.getObjectByName('bratianu-44:finish');
    if(!wall || wall.material.transparent || wall.material.alphaTest || !wall.material.depthWrite)return;
    // The club preview uses a separate copy of the static furniture. Its
    // dancers, the playable room, all doors and the roof stay independent.
    const preview=scene.getObjectByName('freddo-visible-street-interior');
    const rooms=[];
    for(const obj of [scene.getObjectByName('carusel-photo-led-interior'),
        scene.getObjectByName('carusel-photo-led-books'),preview?.getObjectByName('freddo-room')]){
        if(!obj || obj.children.some(o=>!o.isMesh||o.castShadow))continue;
        obj.updateWorldMatrix(true,false);
        const box=new Box3().setFromObject(obj);
        if(!box.isEmpty())rooms.push({obj,box});
    }
    if(!rooms.length)return;

    const eye=new Vector3(),dir=new Vector3();
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]), ux=(b[0]-a[0])/length, uz=(b[1]-a[1])/length;
    const normal=(x,z)=>ux*(z-a[1])-uz*(x-a[0]);
    const along=(x,z)=>ux*(x-a[0])+uz*(z-a[1]);
    // Project all eight corners onto the plane. With the whole box behind
    // the plane its projection is convex, so a partial view never qualifies.
    function blocked({min,max},dist,s,near) {
        for(let i=0;i<8;i++){
            const x=i&1?max.x:min.x, y=i&2?max.y:min.y, z=i&4?max.z:min.z;
            const d=normal(x,z);
            if(d>=0)return false;
            const t=dist/(dist-d), u=s+t*(along(x,z)-s), h=eye.y+t*(y-eye.y);
            if(u<=0||u>=length||h<=base||h>=top)return false;
            if(t*((x-eye.x)*dir.x+(y-eye.y)*dir.y+(z-eye.z)*dir.z)<=near)return false;
        }
        return true;
    }
    // Render-local state only. The next camera, photo mode and the
    // interaction/raycast passes see exactly the prior visibility flags.
    const before=scene.onBeforeRender, after=scene.onAfterRender, hidden=[];
    scene.onBeforeRender=function(renderer,sc,camera){
        before.apply(this,arguments);
        if(!camera.isPerspectiveCamera||!group.visible||!wall.visible||!wall.material.visible||
            !camera.layers.test(wall.layers))return;
        camera.getWorldPosition(eye);
        const dist=normal(eye.x,eye.z);
        if(dist<1)return;
        const s=along(eye.x,eye.z);
        camera.getWorldDirection(dir);
        for(const {obj,box} of rooms)if(obj.visible && blocked(box,dist,s,camera.near)){
            obj.visible=false;
            hidden.push(obj);
        }
    };
    scene.onAfterRender=function(){
        for(const obj of hidden)obj.visible=true;
        hidden.length=0;
        after.apply(this,arguments);
    };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { addShopInteriors, uniqueShopBays } from '../src/shop-interiors.js';
import { shopGeometry, BAY_W, BAY_H, LAYOUTS, KOMO_KIOSK, KOMO_PICKUP, KOMO_SEATS, SHOWROOM, SALES_DESK, SIDE_DISPLAY } from '../src/shop-furniture.js';

test('narrow dealership panels leave the next wide window free for a full car', () => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65,1,.2,200);
    const group = addShopInteriors(scene,[1.8,3.4,7.22].map((width,i)=>({
        x:6*(i-1),y:0,z:0,width,height:2.4,yaw:0,slot:SHOWROOM,
        mappedLayout:i===2 ? SIDE_DISPLAY : undefined, framed:i===2,
    })));
    scene.updateMatrixWorld(true);
    for (const z of [20,80,20]) {
        camera.position.set(0,1.6,z);
        camera.updateMatrixWorld();
        scene.onBeforeRender(null,scene,camera);
        const visible = group.children.filter(m=>m.count);
        assert.equal(visible.length,3);
        for(const [i,slot] of [SALES_DESK,SHOWROOM,SIDE_DISPLAY].entries()) {
            const mesh = visible.find(m=>m.name==='shop-display-'+slot+(z>48?'-far':''));
            assert.equal(mesh.count,1);
            const matrix = new THREE.Matrix4();
            mesh.getMatrixAt(0,matrix);
            assert.equal(matrix.elements[12],6*(i-1));
            assert.ok(mesh.geometry.index.count/3<1250);
        }
    }
});

test('shop reveals end at the opening and the frame has one recessed face at each joint', () => {
    for (const distant of [false, true]) {
        const mesh = new THREE.Mesh(shopGeometry(4, distant), new THREE.MeshBasicMaterial());
        const front = (x, y) => new THREE.Raycaster(new THREE.Vector3(x,y,1), new THREE.Vector3(0,0,-1), 0, 1.14)
            .intersectObject(mesh);
        for (const side of [-1,1]) {
            assert.equal(front(side * (BAY_W / 2 + .02),1).length, 0, 'no end cap on the solid street wall');
            const reveal = new THREE.Raycaster(new THREE.Vector3(0,1.4,-.18), new THREE.Vector3(side,0,0))
                .intersectObject(mesh)[0];
            assert.ok(Math.abs(reveal.distance - BAY_W / 2) < 1e-6);
        }
        for (const x of [-1.67,-.28,1.67]) {
            for (const y of [.028,.72,1.97,2.18,BAY_H-.024]) {
                const hits = front(x,y);
                assert.equal(hits.length,1, 'one frame face at '+x+','+y);
                assert.ok(hits[0].point.z < -.01, 'frame is inside the glazing');
            }
        }
        for (const y of [-.02, BAY_H+.02]) assert.equal(front(.42,y).length,0, 'no floor or ceiling lip beyond the glass');
    }
});

test('one KOMO Plaza room clears both projected walls of the rounded corner', () => {
    // w417682780 in Seattle Center and a reprojected member of r20085315.
    const near = Object.freeze({ x:44.15, z:96.75, yaw:-2.69287, width:2.63707, y:-.27212, height:2.16075, slot:6 });
    const city = Object.freeze({ ...near, x:44.14043, z:96.74028, yaw:-2.65892, width:2.61388, y:-.40536 });
    const bays = Object.freeze([near, city]);
    const [room, extra] = uniqueShopBays(bays);
    assert.equal(extra, undefined);
    assert.equal(room.y, near.y);
    assert.equal(room.yaw, near.yaw);
    assert.equal(room.width, near.width);
    for (const b of bays) for (const edge of [-b.width/2,b.width/2]) {
        const x = b.x+Math.cos(b.yaw)*edge, z = b.z-Math.sin(b.yaw)*edge;
        const forward = (room.x-x)*Math.sin(room.yaw)+(room.z-z)*Math.cos(room.yaw);
        assert.ok(forward >= -1e-6 && forward < .10, 'both jambs clear the visible wall');
    }
    const group = addShopInteriors(new THREE.Scene(), bays);
    assert.equal(group.userData.bays, 1);
    assert.equal(group.children.length, 2);
});

test('merging duplicate displays respects corners, separate levels, shop fronts and cell boundaries', () => {
    const b = { x:3.99, y:0, z:0, yaw:0, width:2, height:2.2, slot:9 };
    const separate = [b, { ...b, x:5.99 }, { ...b, yaw:Math.PI/2 }, { ...b, yaw:Math.PI },
        { ...b, y:2.3 }, { ...b, z:-.4 }];
    assert.deepEqual(uniqueShopBays([...separate, { ...b,x:4.01 }, { ...b,x:4.02 }]), separate);
});

test('duplicate glazing does not advance the order of the KOMO fixtures', () => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .2, 200);
    const openings = Array.from({length:7}, (_,i) => ({
        x:3*(i-3), y:0, z:0, width:2.6, height:2.16, yaw:0, slot:KOMO_KIOSK,
    }));
    const city = openings.map(b => ({...b, z:-.03, y:-.13, slot:6}));
    const group = addShopInteriors(scene, openings.flatMap((b,i) => [b,city[i]]));
    camera.position.set(0,1.6,22); camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    scene.onBeforeRender(null,scene,camera);
    const counts = new Map(group.children.filter(m => m.count).map(m => [m.name,m.count]));
    assert.equal(group.userData.bays,7);
    assert.deepEqual(counts,new Map([
        ['shop-display-'+KOMO_KIOSK,2], ['shop-display-'+KOMO_SEATS,3], ['shop-display-'+KOMO_PICKUP,2],
    ]));
});

test('KOMO touchscreens stand on two posts beside a separate reader', () => {
    for(const distant of [false,true]){
        const mesh=new THREE.Mesh(shopGeometry(KOMO_KIOSK,distant),new THREE.MeshBasicMaterial());
        const probe=(x,y)=>new THREE.Raycaster(new THREE.Vector3(x,y,0),new THREE.Vector3(0,0,-1))
            .intersectObject(mesh)[0].point.z;
        for(const x of [-.69,.69]){
            assert.ok(probe(x,.5)<-1.9,'gap beneath screen');
            for(const dx of [-.108,.108])assert.ok(probe(x+dx,.5)>-1);
            assert.ok(probe(x,1.48)>-.85);
            assert.ok(probe(x+.49,.8)>-.59);
        }
    }
});

test('service shelf label and bottle share a single surface', () => {
    const mesh = new THREE.Mesh(shopGeometry(12), new THREE.MeshBasicMaterial());
    // Probe the first bottle just above its base, through its label and
    // above the label. A second shell here used to fight the bottle wall.
    const front = [.023,.076,.146].map(h => {
        const ray = new THREE.Raycaster(new THREE.Vector3(-1.38,1.22+h,-1.7), new THREE.Vector3(0,0,-1), 0, .23);
        const hits = ray.intersectObject(mesh);
        assert.equal(hits.length,1);
        return hits[0].point.z;
    });
    assert.ok(Math.max(...front)-Math.min(...front)<1e-6);
});

test('each furnished shop has intersectable stock in front of a separate back wall', () => {
    const layouts = new Set();
    for (let slot=0; slot<LAYOUTS; slot++) {
        const g = shopGeometry(slot), mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
        const { position, color, furnishing } = g.attributes;
        assert.equal(position.count,color.count);
        assert.equal(position.count,furnishing.count);
        assert.ok(position.array.every(Number.isFinite));
        layouts.add(g.index.count);
        // Ray from the pavement into an unframed area of the window.
        const depths = new Set();
        for (let i=-7; i<=7; i++) {
            const ray = new THREE.Raycaster(new THREE.Vector3(i*.18,.5,2), new THREE.Vector3(0,0,-1));
            for(const hit of ray.intersectObject(mesh)) depths.add(Math.round(hit.point.z*10));
        }
        assert.ok(depths.has(-22) && [...depths].some(z=>z<0 && z>=-13), 'stock and back wall '+slot);
    }
    assert.ok(layouts.size>=9);
});

test('shop batches follow the actual camera, closing schedule and perimeter of the cell', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65,1,.2,5000);
    const closed = {value:0};
    const window = {x:0,y:0,z:39.8,yaw:0,width:3.4,height:2.4,slot:9};
    const bays = [{...window,closedAt:.3,framed:true}, {...window,x:1,yaw:Math.PI}, {...window,z:0}];
    for(let i=0;i<2000;i++) bays.push({...window,x:100+i*5});
    const g=addShopInteriors(scene,bays,closed);
    assert.equal(g.children.length,8);
    assert.equal(new Set(g.children.filter(m=>!m.name.endsWith('-far')).map(m => m.geometry.index.count)).size,4);
    assert.equal(g.userData.bays,bays.length);
    assert.ok(g.children.every(m => m.instanceMatrix.count <= (m.name.endsWith('-far') ? 147 : 27)), 'capacity bound by local density');
    assert.ok(g.children.every(m => m.material.map === null));
    scene.updateMatrixWorld(true);
    function render(x,z){
        cam.position.set(x,1,z);cam.updateMatrixWorld(true);
        scene.onBeforeRender(null,scene,cam);
        return g.children.reduce((sum,m)=>sum+m.count,0);
    }
    assert.equal(render(0,42),2);
    assert.equal(g.children.find(m=>m.count).geometry.attributes.framed.getX(0),1);
    closed.value = .5;
    assert.equal(render(0,42),1);
    assert.equal(render(100,42),1);
    assert.equal(g.children.find(m=>m.count).geometry.attributes.framed.getX(0),0);
    assert.equal(render(0,33),1);
    assert.equal(render(0,100),1);
    assert.ok(g.children.find(m=>m.count).name.endsWith('-far'));
    assert.equal(render(0,188),0);
});

test('approaching a shop swaps matching 3D models without an empty frame', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65,1,.2,5000);
    const g = addShopInteriors(scene,[{x:0,y:0,z:-.1,yaw:0,width:3.4,height:2.4,slot:6}]);
    scene.updateMatrixWorld(true);
    for (const z of [143,112,96,64,48,47.9,47,40,39,3]) {
        cam.position.set(0,1.2,z); cam.updateMatrixWorld(true);
        scene.onBeforeRender(null,scene,cam);
        assert.equal(g.children[0].count+g.children[1].count,1);
        assert.equal(g.children[1].visible,z>=47.9);
    }
    for (let slot=0;slot<LAYOUTS;slot++) {
        const near = shopGeometry(slot), far = shopGeometry(slot,true);
        assert.ok(far.index.count < near.index.count);
        assert.ok(far.boundingSphere.radius > 1.7);
    }
});

test('a rear-view mirror can use the simpler room without changing the main camera', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 1, .2, 5000);
    const g = addShopInteriors(scene, [{x:0,y:0,z:0,yaw:0,width:3.4,height:2.4,slot:9,fixedLayout:true}]);
    scene.updateMatrixWorld(true);
    cam.position.set(0,1.2,30); cam.updateMatrixWorld(true);
    const mirror = cam.clone();
    mirror.userData.shopDetailRange = 12;
    for (const view of [cam, mirror, cam]) {
        view.updateMatrixWorld(true);
        scene.onBeforeRender(null,scene,view);
        assert.equal(g.children[0].count, view === cam ? 1 : 0);
        assert.equal(g.children[1].count, view === mirror ? 1 : 0);
    }
});

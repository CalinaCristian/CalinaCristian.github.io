import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Group, Mesh, OrthographicCamera, PerspectiveCamera, Scene} from '../vendor/three.module.min.js';
import {screenRooms} from '../src/spots/scenes/bratianu-screen.js';

function fixture() {
    const scene=new Scene(), camera=new PerspectiveCamera(), group=new Group(), wall=new Mesh(new BoxGeometry());
    wall.name='bratianu-44:finish';
    scene.add(group); group.add(wall);
    const enterable=new Group(), preview=new Group();
    preview.name='freddo-visible-street-interior';
    preview.position.set(-10000,0,-8000);
    scene.add(enterable,preview);
    function room(name,parent,x,z,width,height,depth) {
        const object=new Group(),mesh=new Mesh(new BoxGeometry(width,height,depth));
        mesh.position.set(x,height/2,z); object.name=name;
        object.add(mesh); parent.add(object);
        return object;
    }
    const active=room('freddo-room',enterable,10014,8056,20,4,20);
    const freddo=room('freddo-room',preview,10014,8056,20,4,20);
    const interior=room('carusel-photo-led-interior',scene,165,-73,17,19,29);
    const books=room('carusel-photo-led-books',scene,165,-73,15,17,26);
    let before=0,after=0;
    scene.onBeforeRender=()=>before++;
    scene.onAfterRender=()=>after++;
    screenRooms(scene,group,{a:[309.1,198.7],b:[306,99.5],base:-2,top:26});
    function frame(x,y,z,c=camera){
        c.position.set(x,y,z);
        c.lookAt(150,6,-27);
        scene.onBeforeRender(null,scene,c);
        const visible=[interior.visible,books.visible,freddo.visible,active.visible];
        scene.onAfterRender();
        assert.equal(before,after);
        return visible;
    }
    return {frame,wall,group,books,camera};
}

test('Brătianu wall hides only fully screened scenery, for just the camera rendering it',()=>{
    const {frame,books,group,wall,camera}=fixture();
    assert.deepEqual(frame(337,1.5,205),[false,false,false,true]);
    assert.equal(books.visible,true);
    const clear=[true,true,true,true];
    for(const pt of [[335,55,173],[338,1,94],[162,1,-51],[31,2,56],[10014,2,8056]])
        assert.deepEqual(frame(...pt),clear);
    assert.deepEqual(frame(337,1.5,205,new OrthographicCamera()),clear);
    group.visible=false;
    assert.deepEqual(frame(337,1.5,205),clear);
    group.visible=true;
    camera.near=90;
    assert.deepEqual(frame(337,1.5,205),clear);
    camera.near=.1;
    wall.layers.set(2);
    assert.deepEqual(frame(337,1.5,205),clear);
    wall.layers.set(0);
    books.visible=false;
    assert.deepEqual(frame(337,1.5,205),[false,false,false,true]);
    assert.equal(books.visible,false);
});

test('one visible corner above or around the screen keeps the entire group',()=>{
    const {frame}=fixture();
    // From this angle the southern edge of the screen still hides the
    // bookshop but intersects the projected outline of the club.
    assert.deepEqual(frame(335,1,210),[false,false,true,true]);
});

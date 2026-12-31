// Casa Hirschorn. The 2024 survey shows the municipal safety screen from
// the pavement to the eave. The underlying plaster follows AMCCRS, 2018.
import { MeshStandardMaterial, PlaneGeometry } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { sourceBuildingProfile } from '../source-buildings.js';

const outline = [[-41,92.4],[-34.3,95.8],[-31.7,84.3],[-36.9,82.1]];

export function hasHirschornScreen(b) {
    return b.id==='w657436897' && b.k==='yes' && b.h==null && b.lv==null &&
        !b.minH && !b.minLv && !b.part && !b.hasParts && !b.holes?.length &&
        b.estimatedHeight===6 && b.reviewedFloors===2 && b.estimatedRoof==='hipped' &&
        b.poly.length===outline.length &&
        outline.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z);
}

// Only the ink is flat. Lay it out locally on the folded cloth so the scene
// never requests a photograph. Small print and spray marks are illustrative.
function print() {
    const sheet=canvas(768,640), g=sheet.getContext('2d');
    const navy='#26304a', red='#ad5961';
    const wash=g.createLinearGradient(0,0,0,640);
    wash.addColorStop(0,'#ced1d2'); wash.addColorStop(.48,'#e4e3db'); wash.addColorStop(1,'#a59e91');
    g.fillStyle=wash; g.fillRect(0,0,768,640);
    function line(text,x,y,size,ink) {
        g.fillStyle=ink; g.textAlign='center'; g.font='bold '+size+'px Arial, sans-serif';
        g.fillText(text,x,y);
    }
    line('ALEGE SĂ TRĂIEȘTI ÎNTR-UN',384,44,34,navy);
    line('BUCUREȘTI',384,122,90,navy);
    line('TRAINIC',384,201,90,navy);
    line('CONSOLIDEAZĂ!',384,271,65,red);
    line('Primăria',258,340,47,navy);
    line('Capitalei',258,385,47,navy);
    g.strokeStyle=navy; g.lineWidth=3;
    g.strokeRect(58,310,92,65);
    for (let i=0;i<6;i++) {
        g.fillRect(65+15*i,318,7,22);
        g.fillRect(65+15*i,349,7,20);
    }
    line('AMC CRS',123,431,27,red);
    line('ADMINISTRAȚIA MUNICIPALĂ PENTRU',308,417,10,red);
    line('CONSOLIDAREA CLĂDIRILOR CU RISC SEISMIC',308,432,10,red);
    g.strokeStyle=navy; g.lineWidth=12;
    for (const x of [507,617]) {
        g.beginPath(); g.arc(x,352,51,Math.PI,2*Math.PI); g.stroke();
        g.fillStyle=navy; g.fillRect(x-13,318,26,35);
        g.fillRect(x-20,383,40,79);
    }
    for (let i=0;i<13;i++) g.fillRect(424,353+11*i,279,i===0?10:4);
    const tag=new Path2D('M48 508 L171 508 M104 479 L124 605 L214 490 L157 596 '+
        'M238 531 C238 413 343 480 266 587 Q204 652 238 531 M321 492 L386 606 L429 466 '+
        'M313 605 L413 507 M454 599 L506 484 L528 612 M458 556 L562 539 '+
        'M549 602 Q632 412 622 522 L606 593 Q658 421 696 580');
    g.lineJoin='round';
    for (const [ink,width] of [['#208e99',66],['#152f50',58],['#126345',40],['#287d4b',19]]) {
        g.strokeStyle=ink; g.lineWidth=width; g.stroke(tag);
    }
    g.strokeStyle='#41a19a'; g.lineWidth=4;
    g.stroke(new Path2D('M45 534 Q97 449 67 596 L157 497 Q171 470 101 562 L199 517 '+
        'M78 582 Q127 548 165 578 M235 602 L343 492 L358 565 L414 511 '+
        'M531 598 Q618 400 653 551 L661 494 L719 553'));
    const rand=rng(9634);
    for (let i=0;i<1400;i++) {
        const x=rand()*768, y=rand();
        g.fillStyle=y>.84 ? 'rgba(57,51,31,.12)' : 'rgba(51,44,22,.025)';
        g.fillRect(x,640*y,.5+rand()*2,rand()*rand()*42);
    }
    for(const y of [299,455]) {
        g.fillStyle='rgba(43,33,25,.15)'; g.fillRect(0,y,768,1);
        g.fillStyle='rgba(255,255,255,.31)'; g.fillRect(0,y+1,768,1.4);
    }
    return new MeshStandardMaterial({map:canvasTexture(sheet),roughness:.94});
}

export function hirschornScreen(ctx, b) {
    const member=ctx.extras.buildings?.sourceMembers.find(m=>m.source===b.id);
    if (!member) return;
    const {profile}=sourceBuildingProfile(b);
    const [[x,z],[X,Z]]=b.poly, width=Math.hypot(X-x,Z-z), u=(X-x)/width, v=(Z-z)/width;
    const top=member.top-profile.totalM+profile.eavesM;
    const left=ctx.ground.heightAt(x,z), right=ctx.ground.heightAt(X,Z);
    const at=(s,y,d)=>[x+u*s-v*d,y,z+v*s+u*d];
    const batch=new GeoBatch();
    const cloth=new PlaneGeometry(1,1,32,10), {position,uv}=cloth.attributes;
    for(let i=0;i<position.count;i++) {
        const a=uv.getX(i), t=uv.getY(i);
        const bottom=left+(right-left)*a+.025;
        const sag=.05*Math.sin(Math.PI*a);
        const fold=Math.sin(a*53+t*2)*.019+Math.sin(t*Math.PI)*Math.sin(a*22)*.041;
        position.setXYZ(i,...at(.12+(width-.33)*a,bottom+(top-.23-bottom-sag)*t,.156+fold));
    }
    cloth.computeVertexNormals();
    batch.add(cloth,'sheet',null,'#ffffff');
    cloth.dispose();
    const rod=(a,c,r,col)=>batch.rod(a,c,r,col,'metal',8);
    const steel='#6c7270';
    rod(at(0,top-.08,.12),at(width,top-.08,.12),.077,steel);
    rod(at(.08,top-.24,.16),at(width-.17,top-.24,.16),.033,'#4b4944');
    for (const s of [.105,width-.195]) {
        const bottom=left+(right-left)*s/width;
        rod(at(s,bottom,.15),at(s,top-.19,.15),.027,'#58493d');
        for (let j=0;j<8;j++) {
            const y=bottom+.12+j*(top-.5-bottom)/7;
            batch.box(...at(s,y,.192),.135,.023,.022,'#c3bdad','metal',Math.atan2(-v,u));
        }
    }
    const pipe=width-.074;
    rod(at(pipe,right+.47,.125),at(pipe,top,.125),.058,steel);
    rod(at(pipe,right+.47,.125),at(pipe,right+.29,.31),.058,steel);
    const group=batch.build('franceza-five',{castShadow:false,matOverrides:{sheet:print()}});
    group.userData.source=b.id;
    ctx.add(group);
}

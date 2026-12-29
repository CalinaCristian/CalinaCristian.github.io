// Original metal screen artwork, based on the colours and hanging plant
// pattern on the Brătianu side. See research/pasaj-north.md.
import { DoubleSide, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture } from '../kit.js';

function sprig(g,x,angle,len) {
    g.save();g.translate(x,0);g.rotate(angle);
    g.strokeStyle='#1f4537';g.lineWidth=3;
    g.beginPath();g.moveTo(0,-12);g.quadraticCurveTo(12,30,0,len);g.stroke();
    for(let j=0;j<6;j++){
        const y=len*(j+1)/7, side=j%2?1:-1;
        g.save();g.translate(5,y);g.scale(side,1);g.rotate(.42+(j%3)*.31);
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(9,-8,26,-12,39,-4);
        g.bezierCurveTo(30,3,19,9,0,0);g.fillStyle=j%2?'#346f4b':'#438761';g.fill();
        g.strokeStyle='#204736';g.lineWidth=1.6;g.stroke();
        g.beginPath();g.moveTo(0,0);g.lineTo(31,-3);g.stroke();g.restore();
    }
    g.restore();
}

function butterfly(g,x,y,angle,tone) {
    g.save();g.translate(x,y);g.rotate(angle);
    for(const side of [-1,1]){
        g.save();g.scale(side,1);
        g.strokeStyle='#432b21';g.lineWidth=2;
        g.beginPath();g.moveTo(0,-5);g.bezierCurveTo(5,-29,46,-48,40,-20);
        g.bezierCurveTo(39,-6,32,-1,22,3);g.bezierCurveTo(37,18,23,43,7,23);
        g.lineTo(0,4);g.fillStyle=tone;g.fill();g.stroke();
        g.fillStyle='#f3b652';
        for(const [a,b] of [[24,-17],[32,-18],[18,14]]){
            g.beginPath();g.arc(a,b,3.2,0,Math.PI*2);g.fill();
        }
        g.lineWidth=1.4;g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo(2,-25,9,-26);
        g.moveTo(0,2);g.lineTo(23,4);g.stroke();g.restore();
    }
    g.fillStyle='#422623';g.fillRect(-2,-11,4,25);g.restore();
}

export function panelFinish() {
    const sheet=canvas(1024,512),g=sheet.getContext('2d');
    const runs=[[29,166,321,447],[84,196,416],[48,248,401],[122,229,334,426],
        [94,325,455],[45,165,417],[63,218,325,470],[133,241,356]];
    runs.forEach((xs,j)=>{
        g.save();g.translate(j%2*512,Math.floor(j/2)*128);
        g.beginPath();g.rect(0,0,512,128);g.clip();
        const metal=g.createLinearGradient(0,0,0,128);
        metal.addColorStop(0,'#303636');metal.addColorStop(.14,'#606464');
        metal.addColorStop(.88,'#535855');metal.addColorStop(1,'#292b2b');
        g.fillStyle=metal;g.fillRect(0,0,512,128);
        xs.forEach((x,i)=>sprig(g,x,((j*3+i*7)%9-4)*.064,75+((i+j)%3)*24));
        if(j===1||j===2||j===4||j===5)butterfly(g,[0,315,151,0,235,278][j],
            j%2?71:60,j%2?-.57:.36,j===4?'#b99a44':'#d56236');
        // Fine perforations fade through the normal mip chain.
        g.fillStyle='rgba(8,12,12,.55)';
        for(let y=4;y<126;y+=4)for(let x=(y%8?1:3);x<512;x+=4)g.fillRect(x,y,1.7,1.7);
        g.fillStyle='#2d3130';g.fillRect(255,0,2,128);
        g.restore();
    });
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),side:DoubleSide,roughness:.69,metalness:.17});
    m.name='pasaj-cladding';
    return m;
}

export function panelUV(index) {
    const x=index%2*.5, y=1-Math.floor(index/2)*.25;
    return [x+.002,y-.004,x+.498,y-.004,x+.498,y-.246,x+.002,y-.246];
}

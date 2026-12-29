// The source renderer colours walls per vertex. A red diffuse tile multiplies
// that colour a second time and makes even grey or cream brick read as red.
// Draw the relief in neutral tones and keep the existing four-by-four window
// layout, so the shared night mask and distance filtering still line up.
const painted = new WeakSet();
export function finishBrickMap(material) {
    const map = material?.map, style = material?.userData?.style;
    if (!style?.brick || !map?.isCanvasTexture || painted.has(map)) return;
    const tile = document.createElement('canvas'), cell = 192;
    tile.width = tile.height = cell*4;
    const g = tile.getContext('2d');
    if (!g) return;
    const rect = (colour,x,y,w,h) => { g.fillStyle = colour; g.fillRect(x,y,w,h); };
    rect('#bdbdbd',0,0,tile.width,tile.height);
    // Approx. 225 × 81 mm including joints at the nominal 3.6 × 3.9 m pitch.
    // Integer repeat lengths keep the half-brick bond continuous at the seams.
    for (let y=0;y<tile.height;y+=4) {
        for (let x=(y%8 ? -6 : 0); x<tile.width; x+=12) {
            const col = x<0 ? tile.width+x : x;
            const tone = 231+((col*113+y*379+col*y*11)>>>2)%25;
            rect('rgb('+tone+','+tone+','+tone+')',x,y,11.45,3.52);
        }
    }
    const [l,b,r,t] = style.win, w = (r-l)*cell, h = (t-b)*cell;
    for (let j=0;j<4;j++) for (let i=0;i<4;i++) {
        const x=(i+l)*cell, y=(j+1-t)*cell;
        function arch(d,colour) {
            g.fillStyle=colour;
            g.beginPath();
            g.ellipse(x+w*.5,y,w*.5+d,w*.28+d,0,Math.PI,2*Math.PI);
            g.lineTo(x+w+d,y+h+d);
            g.lineTo(x-d,y+h+d);
            g.closePath();
            g.fill();
        }
        arch(8,'#bababa');
        arch(6,'#f6f6f6');
        arch(3,'#525252');
        const sky = g.createLinearGradient(x,y-w*.28,x,y+h);
        sky.addColorStop(0,'#4b5d70');
        sky.addColorStop(.46,'#303c46');
        sky.addColorStop(1,'#1b2328');
        arch(0,sky);
        const blinds = [0,.23,.52,0,.34,0,0,.15][(i+j*3)%8];
        if (blinds) {
            rect('#7b858b',x,y,w,h*blinds);
            for (let dy=1;dy<h*blinds;dy+=3) rect('#53585b',x,y+dy,w,.85);
        }
        rect('#a3a4a4',x,y-1.5,w,3);
        rect('#a3a4a4',x,y+h*.45,w,3);
        for (const u of [1/3,2/3]) rect('#a3a4a4',x+w*u-1,y,2,h);
        rect('#878787',x-7,y+h+4,w+14,4);
        rect('#f9f9f9',x-9,y+h,w+18,4);
    }
    map.image = tile;
    map.needsUpdate = true;
    painted.add(map);
}

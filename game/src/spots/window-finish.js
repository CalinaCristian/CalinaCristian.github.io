// Context walls only. Keep the source bay sizes, four rows and four columns.
// See research/context-windows.md for what is inferred from each building type.
import { canvas } from './kit.js';

const styles = new Set(['eclectic','interwar','bloc','apartment','house','concrete','office']);
const cell = 128;
const installed = new WeakMap();

// Pigment belongs to the wall. The second, existing light map carries two
// independently filtered masks: R for transmitted light and G for untinted
// glazing / joinery. Paint the same edges in the two resolutions.
export function finishWindowMap(m) {
    const style = m.name?.slice(7), S = m.userData?.style;
    if (!styles.has(style) || m.name !== 'facade-'+style || !S?.win || !m.vertexColors ||
        !m.map?.isCanvasTexture || !m.emissiveMap?.isCanvasTexture) return;
    const prior = installed.get(m.map);
    if (prior) return prior;
    const tile=canvas(cell*4,cell*4), mask=canvas(cell*2,cell*2);
    const g=tile.getContext('2d'), light=mask.getContext('2d');
    if (!g || !light) return;
    const rect=(colour,x,y,w,h,channels)=>{
        g.fillStyle=colour;
        g.fillRect(x,y,w,h);
        if(channels){
            light.fillStyle=channels;
            light.fillRect(x/2,y/2,w/2,h/2);
        }
    };
    const shade=(x,y,w,h,stops,channels)=>{
        const fade=g.createLinearGradient(x,y,x,y+h);
        for(const [t,c] of stops)fade.addColorStop(t,c);
        rect(fade,x,y,w,h,channels);
    };
    const frame='#00ff00', open='#ffff00', blind='#75ff00', wall='#000000';
    const [l,b,r,t]=S.win, width=(r-l)*cell, height=(t-b)*cell;
    const french=style==='eclectic', flats=style==='bloc', sash=style==='house';
    const curtain=style==='office';
    const W=cell*4;
    rect('#fafafa',0,0,W,W,wall);
    if(sash){
        // Weatherboards and a thin shadow under each overlapping lip.
        for(let y=0;y<W;y+=8){
            shade(0,y,W,8,[[0,'#d0d0d0'],[.24,'#eeeeee'],[1,'#ffffff']]);
            rect('#a5a5a5',0,y,W,.7);
        }
    }
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const X=i*cell, Y=j*cell, phase=(i*7+j*11+i*j*2)%17;
        const loggia=flats && i%2===1, w=loggia?cell-12:width;
        const x=X+(cell-w)*.5, y=Y+(1-t)*cell, h=height;
        if(french){
            // Stepped courses, a reveal and a masonry hood above each transom.
            rect('#cdcdcd',X,Y,cell,1);
            rect('#ffffff',X,Y+2,cell,4);
            shade(X,Y+6,cell,7,[[0,'#b1b1b1'],[1,'#fafafa']]);
            rect('#d0d0d0',x-7,y-7,w+14,h+15);
            rect('#ffffff',x-6,y-6,w+12,h+12);
            rect('#c7c7c7',x-4,y-4,w+8,h+8);
            rect('#efefef',x-3,y-3,w+6,h+6);
            rect('#c7c7c7',x-11,y-8,w+22,4);
            rect('#ffffff',x-12,y-10,w+24,3);
            rect('#e7e7e7',x+w/2-5,y-12,10,10);
        }else if(flats || S.panel){
            rect('#c4c4c4',X,Y,1.3,cell);
            rect('#d4d4d4',X,Y,cell,1.1);
            rect('#ffffff',X+1.3,Y+1.1,1,cell-1.1);
        }else if(S.interwar){
            shade(X,y+h+4,cell,5,[[0,'#bcbcbc'],[1,'#fafafa']]);
            rect('#ffffff',X,y+h+2,cell,2);
        }else if(curtain){
            // A recessed spandrel behind continuous aluminium fins.
            rect('#959ca0',X,Y,cell,cell);
            shade(X,Y+cell*(1-b),cell,b*cell,[[0,'#555a5f'],[1,'#899196']]);
            rect('#53595c',X+1,Y,1.55,cell,frame);
            rect('#d5d4cf',X,Y,1,cell,frame);
        }
        const trim=curtain?'#687278':french?'#d6cbbc':sash?'#e5e3d9':
            (phase===6 || phase===13)?'#785842':'#dad9d1';
        // Occlusion at the jambs and a deep sill. Negative space left of
        // the leftmost opening also provides the blank gable sample.
        const lip=curtain?2:Math.min(6,(cell-w)/2-1);
        rect('#919191',x-2,y-2,w+4,h+4);
        rect('#333636',x,y,w,h,frame);
        rect(trim,x+2,y+2,w-4,h-4,frame);
        const inset=curtain?3:4, ix=x+inset, iy=y+inset, iw=w-2*inset, ih=h-2*inset;
        const cool=phase%4;
        shade(ix,iy,iw,ih,[
            [0,'#293338'],[.1,['#627888','#60788e','#7a909e','#53667b'][cool]],
            [.53,['#495966','#647685','#516472','#455764'][cool]],
            [1,curtain?'#384656':'#222d34']
        ],open);
        // Roller shades, gathered curtains and slats sit behind the frame.
        if(phase%5===1 || phase%7===3){
            const drop=ih*(.2+.125*(phase%6));
            rect((phase%2)?'#969690':'#898c8b',ix,iy,iw,drop,blind);
            for(let a=iy+1;a<iy+drop-1;a+=2.6)rect('#636665',ix,a,iw,.86);
            rect('#53575a',ix,iy+drop-1,iw,1.1,frame);
        }else if(!curtain && phase%3){
            for(const s of [0,1]){
                const spread=iw*(.11+.06*((phase+s)%4));
                const start=s?ix+iw-spread:ix;
                rect(phase%2?'#8f8e87':'#717b80',start,iy,spread,ih,'#beff00');
                for(let a=start+1;a<start+spread-1;a+=3)rect('#62696b',a,iy,1.1,ih);
            }
        }
        const split=curtain?1:loggia?5:(S.interwar || S.panel || style==='concrete')?3:sash?1:2;
        for(let a=1;a<split;a++){
            const u=ix+iw*a/split;
            rect('#35393a',u-1.75,iy,3.5,ih,frame);
            rect(trim,u-1,iy,2.2,ih,frame);
        }
        if(sash || french || curtain){
            const v=iy+ih*(sash ? .5 : french ? .295 : .82);
            rect('#343839',ix,v-1,iw,4,frame);
            rect(trim,ix,v-1,iw,2.55,frame);
        }
        if(loggia){
            // A painted parapet blocks light from the apartment behind it.
            const sy=y+h*.59;
            rect('#ededed',x-2,sy,w+4,h*.41+2,wall);
            rect('#969696',x-2,sy,w+4,2);
            rect('#41444a',x-2,sy-2,w+4,1.9,frame);
        }
        if(!curtain){
            const sy=y+h;
            shade(x-lip,sy+3,w+lip*2,5,[[0,'#969696'],[1,'#f4f4f4']]);
            rect('#c9c9c9',x-lip,sy,w+lip*2,3,wall);
            rect('#ffffff',x-lip,sy,w+lip*2,1);
        }
    }
    // Keep both existing texture objects so wrapping, mipmaps, colour space,
    // disposal and the shared Seattle cache continue to work across visits.
    m.map.image=tile;
    m.emissiveMap.image=mask;
    m.map.needsUpdate=m.emissiveMap.needsUpdate=true;
    const layout={frac:(width-8)*(height-8)/(cell*cell)*(flats ? .77 : .86)};
    installed.set(m.map,layout);
    return layout;
}

// Petricani, west-facing yards. See research/pipera-east.md for the photographs.
import { rgb, shadeRgb } from './geobuild.js';
import { emitCourtyardWall } from './pipera-courtyard-roofs.js';
import { emitLaculetWall } from './pipera-laculet.js';

export const PIPERA_EAST = {
    w1481696713: { h:3.55, levels:1, style:'plain', unmeasuredRoof:true, roof:'flat',
        note:'Small detached bay with a salmon parapet in front of the long house, behind a red gate.' },
    w1481582131: { h:7.45, levels:2, style:'house', unmeasuredRoof:true, roofShape:'gabled', riseM:1.35,
        roofColour:'#807d76', note:'Long upper ribbon of windows with a contrasting end bay behind the smaller flat roof.' },
    w1481322923: { h:9.6, levels:3, style:'house', unmeasuredRoof:true, roofShape:'gabled', riseM:1.6,
        roofColour:'#804637', note:'Cream gable with a small pair of windows on the top level and a large divided light below.' },
    w1481322924: { h:8.3, levels:2, style:'house', unmeasuredRoof:true, roofShape:'gabled', riseM:2.25,
        roofColour:'#48423e', note:'Yellow gable between the tall cream house and the long red hip. Projecting timber pergola and a brown balcony front.' },
    w1481322925: { h:4.65, levels:1, style:'house', unmeasuredRoof:true, roofShape:'hipped', riseM:1.63,
        roofColour:'#a84f41', note:'Single low level with long red roof between the yellow gable and the open yard.' },
    w1442281263: { h:13.3, levels:4, style:'bloc', unmeasuredRoof:true, roof:'flat',
        note:'White block south of the two gables. Three balcony bands above the ground floor, set back at the north end.' },
};

// Local u runs left to right in the outside view, d projects toward the street.
// Check the edge lengths as well as the source ID so a remap can fall back.
export function emitPetricaniWall(solid, detail, id, edge, wall) {
    const row=PIPERA_EAST[id];
    if (!row) return emitCourtyardWall(solid,detail,id,edge,wall) || emitLaculetWall(solid,detail,id,edge,wall);
    const {ax,az,bx,bz,L,nx,nz,y0,h}=edge;
    if (y0>.19 || Math.abs(h-row.h+(row.riseM||0))>.01) return false;
    const spans=(...lengths)=>lengths.some(len=>Math.abs(len-L)<.055);
    const bay=id==='w1481696713';
    const long=id==='w1481582131';
    const cream=id==='w1481322923';
    const yellow=id==='w1481322924';
    const low=id==='w1481322925';
    if (bay ? !spans(4.39,7.14) :
        low ? !spans(5.59,4.6,12.47) :
        nx>-.92 || !(long ? spans(7,4.98,8.91) : cream ? spans(9.37) :
            yellow ? spans(8.45) : spans(4.4,7.35))) return false;
    const [x,z]=(bx-ax)*nz-(bz-az)*nx>0?[ax,az]:[bx,bz];
    const timber=rgb('#623d30'), trim=rgb('#eee6d2'), glass=rgb('#374047');
    function pane(a,b,lo,hi,d,c) {
        solid.wall(x+nz*a+nx*d,z-nx*a+nz*d,x+nz*b+nx*d,z-nx*b+nz*d,lo,hi,nx,nz,c);
    }
    function bar(u,w,lo,hi,d,depth,c) {
        detail.box(x+nz*u+nx*d,lo,z-nx*u+nz*d,depth,hi-lo,w,Math.atan2(nz,-nx),c);
    }
    function windowBay(u,w,lo,hi,count=1) {
        pane(u-w/2,u+w/2,lo,hi,.032,timber);
        pane(u-w/2+.055,u+w/2-.055,lo+.065,hi-.065,.046,glass);
        for(let i=1;i<count;i++) bar(u-w/2+w*i/count,.058,lo,hi,.059,.04,trim);
        bar(u,w+.12,lo-.08,lo,.07,.16,trim);
    }
    pane(0,L,y0,h,0,wall);
    pane(0,L,y0,.41,.012,shadeRgb(wall,.67));
    if (bay) {
        pane(0,L,2.96,h,.013,rgb('#af634e'));
        bar(L/2,L,h-.065,h,.03,.09,timber);
        if (nx<-.9) {
            pane(.48,L-.48,y0,2.53,.022,timber);
            pane(.58,L-.58,y0,2.46,.04,rgb('#807568'));
            for(let i=1;i<8;i++) bar(L/2,L-1.16,i*.29,i*.29+.025,.048,.025,rgb('#504542'));
            bar(L/2,L,2.46,2.59,.15,.32,shadeRgb(wall,.85));
        }
    } else if (long) {
        if (spans(7)) pane(0,L,.41,h,.012,rgb('#ae5d47'));
        windowBay(L/2,L-1.05,4.22,5.88,Math.round(L/1.22));
        bar(L/2,L,3.21,3.37,.084,.21,timber);
        if (spans(4.98)) pane(.62,1.72,y0,2.47,.03,timber);
        windowBay(L*.65,1.92,1.14,2.55,2);
    } else if (cream) {
        pane(2.88,3.81,y0,2.48,.032,timber);
        windowBay(6.74,2.37,.98,2.43,2);
        windowBay(6.65,3.02,3.77,5.85,4);
        bar(6.65,3,5.28,5.36,.06,.045,trim);
        for (const u of [3.1,6.73]) windowBay(u,u<4?.59:1.08,6.86,7.69);
        pane(.13,2.55,y0,3.02,.024,shadeRgb(wall,.52));
        windowBay(1.33,1.75,3.96,5.48,2);
        bar(1.38,2.76,3.02,3.26,.16,.35,wall);
        bar(7.09,4.56,6.18,6.28,.049,.13,trim);
    } else if (yellow) {
        windowBay(2.15,2.15,3.59,5.18,3);
        pane(1.84,2.91,y0,2.55,.037,timber);
        windowBay(4.8,1.53,.95,2.43,2);
        pane(6.57,7.22,3.98,h,.028,timber);
        pane(6.67,7.12,4.1,5.87,.045,glass);
        bar(3.57,5.69,3.08,3.32,.51,1.12,trim);
        for (let j=0;j<5;j++) bar(3.57,5.69,3.32+j*.17,3.45+j*.17,1.04,.085,timber);
        for (const u of [.8,3.57,6.34]) bar(u,.12,3.29,4.2,1,.11,timber);
        for (let i=0;i<6;i++) bar(.95+i*.98,.11,5.32,5.49,.67,1.4,timber);
    } else if (low) {
        bar(L/2,L,h-.13,h,.056,.145,timber);
        if (nx<-.9) pane(.56,1.56,y0,2.24,.026,timber);
        if (L>10) for (const u of [3.16,8.39]) windowBay(u,1.52,.95,2.33,2);
    } else {
        for (let i=0;i<4;i++) {
            const y=i*3.2;
            if (L<5) windowBay(L/2,1.34,y+.91,y+2.55,2);
            else {
                pane(.19,L-.27,y+.36,y+2.92,.022,rgb('#545353'));
                for (const u of [L*.25,L*.68]) windowBay(u,L*.31,y+.53,y+2.72,2);
                if (i) {
                    bar(L/2,L,y,y+.27,.47,1.04,shadeRgb(wall,.8));
                    bar(L/2,L,y+.27,y+1.21,.91,.16,wall);
                    for (const u of [.08,L-.08]) bar(u,.16,y+.27,y+1.21,.45,.97,wall);
                }
            }
        }
        bar(L/2,L,h-.36,h,.15,.35,wall);
    }
    return true;
}

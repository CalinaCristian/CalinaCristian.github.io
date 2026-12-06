// The position as a printed diagram in the activity card: figurines on an 8 × 8 grid with the same markers as the
// board on the table (cursor, selected piece, legal targets, captures, last move, check). A second way to read the
// position, and a second place to play it: a click or a tap on a square is the same as one on the board.
//
//   chessDiagram({ onTap(square) }) → { el, update({ board, whiteNear, cursor, selected, targets, captures, last, check, label }) }
import { BOARD_COLORS as C } from './chess-board.js';

// (the filled figurines for both colours, as text: white ones are painted light with a dark edge)
const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }, TEXT = '︎';
const CSS = `.sp-chess-diagram{--cell:26px;display:grid;grid-template-columns:14px repeat(8,var(--cell));grid-template-rows:repeat(8,var(--cell)) 14px;width:max-content;margin:8px 0;font:700 10px/14px system-ui;color:#cbd5e1;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.sp-chess-diagram i{font-style:normal;text-align:center;align-self:center}
.sp-chess-diagram b{position:relative;display:flex;align-items:center;justify-content:center;font:400 calc(var(--cell)*.86)/1 "DejaVu Sans","Segoe UI Symbol","Noto Sans Symbols2","Apple Symbols",sans-serif;cursor:pointer;background:${C.light};overflow:hidden}
.sp-chess-diagram b.d{background:${C.dark}}
.sp-chess-diagram b.w{color:#fffdf5;text-shadow:0 0 1px #000,1px 0 0 #1a120b,-1px 0 0 #1a120b,0 1px 0 #1a120b,0 -1px 0 #1a120b}
.sp-chess-diagram b.k{color:#15110f;text-shadow:0 0 1px #fff,1px 0 0 #f1e3bf,-1px 0 0 #f1e3bf,0 1px 0 #f1e3bf,0 -1px 0 #f1e3bf}
.sp-chess-diagram b.last{background-image:repeating-linear-gradient(135deg,rgba(255,221,64,.78) 0 4px,rgba(232,176,0,.78) 4px 6px)}
.sp-chess-diagram b.check{background-image:radial-gradient(circle,#ff2a2a 0 45%,#b00000 46% 62%,transparent 64%)}
.sp-chess-diagram b.sel{box-shadow:inset 0 0 0 3px #ffb81f,inset 0 0 0 4px #1c1300}
.sp-chess-diagram b.cur{outline:2px solid #fff;outline-offset:-2px;z-index:1}
.sp-chess-diagram b.tgt::after{content:"";position:absolute;width:34%;height:34%;border-radius:50%;background:#1f7ae0;box-shadow:0 0 0 2px #fff,0 0 0 3px #0b2545}
.sp-chess-diagram b.cap::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,#ff5a1f 0 18%,transparent 19% 81%,#ff5a1f 82%),linear-gradient(45deg,#ff5a1f 0 18%,transparent 19% 81%,#ff5a1f 82%);box-shadow:inset 0 0 0 2px #ff5a1f}
@media(max-width:600px),(max-height:500px){.sp-chess-diagram{--cell:19px;margin:0}}`;

export function chessDiagram({ onTap }) {
    if (!document.getElementById('sp-chess-diagram-css')) { const st = document.createElement('style'); st.id = 'sp-chess-diagram-css'; st.textContent = CSS; document.head.append(st); }
    const el = document.createElement('div'); el.className = 'sp-chess-diagram'; el.setAttribute('role', 'img');
    const cells = [], ranks = [], files = [];
    for (let r = 0; r < 8; r++) { const n = document.createElement('i'); ranks.push(n); el.append(n); for (let c = 0; c < 8; c++) { const b = document.createElement('b'); cells.push(b); el.append(b); } }
    el.append(document.createElement('i')); for (let c = 0; c < 8; c++) { const n = document.createElement('i'); files.push(n); el.append(n); }
    // (pointer events, not click: the game's double-tap guard drops the click of a second quick tap, and "piece, then square" is two quick taps)
    let pressed = null; const cell = (e) => { const b = e.target.closest?.('b'); return b && el.contains(b) ? b : null; };
    el.addEventListener('pointerdown', (e) => { pressed = e.button ? null : cell(e); });
    el.addEventListener('pointerup', (e) => { const b = cell(e); if (b && b === pressed) onTap?.(+b.dataset.sq); pressed = null; });
    el.addEventListener('pointercancel', () => { pressed = null; });
    let near = null, sig = '';
    return {
        el,
        update({ board, whiteNear = true, cursor = -1, selected = -1, targets = [], captures = [], last = null, check = -1, label = '' }) {
            const s = [board.map((p) => p || '.').join(''), whiteNear, cursor, selected, targets, captures, last, check].join('|'); if (s === sig) return; sig = s;
            if (near !== whiteNear) { near = whiteNear; ranks.forEach((n, r) => { n.textContent = whiteNear ? 8 - r : r + 1; }); files.forEach((n, c) => { n.textContent = 'abcdefgh'[whiteNear ? c : 7 - c]; }); }
            cells.forEach((b, k) => {
                const r = k >> 3, c = k & 7, file = whiteNear ? c : 7 - c, rank = whiteNear ? 7 - r : r, i = file + 8 * rank, p = board[i];
                b.dataset.sq = i; b.textContent = p ? GLYPH[p.toUpperCase()] + TEXT : '';
                b.className = [(file + rank) % 2 === 0 ? 'd' : '', p ? (p === p.toUpperCase() ? 'w' : 'k') : '', last?.includes(i) ? 'last' : '', check === i ? 'check' : '', selected === i ? 'sel' : '', cursor === i ? 'cur' : '', captures.includes(i) ? 'cap' : targets.includes(i) ? 'tgt' : ''].filter(Boolean).join(' ');
            });
            if (label) el.setAttribute('aria-label', label);
        },
    };
}

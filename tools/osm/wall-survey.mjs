// Offline only. Keep photo references and research notes out of the browser's startup path.
import fs from 'node:fs';

const research = new URL('../../game/research/', import.meta.url);

export function wallSurveys(level = 'wall') {
    const rows = new Map();
    // Visit extracts distinguish the individual rings of some relations.
    // Never transfer a wall observation from one ring to its siblings.
    const recordId = level === 'spot' ? /^(?:w\d+|r\d+(?:_\d+)?)$/ : /^[wr]\d+$/;
    for (const file of fs.readdirSync(research).filter(n => n.startsWith(level + '-survey-') && n.endsWith('.json')).sort()) {
        const entries = JSON.parse(fs.readFileSync(new URL(file, research), 'utf8').replace(/^\uFEFF/, ''));
        for (const [id, item] of Object.entries(entries)) {
            if (!recordId.test(id) || !/^#[a-f0-9]{6}$/i.test(item?.colour) ||
                !/^https?:\/\//.test(item.source) || !item.note?.trim()) throw Error(`Invalid wall survey in ${file} at ${id}`);
            if (item.material && !/^(brick|plaster|stucco|wood|metal|glass|concrete|masonry|granite|mirror)$/.test(item.material))
                throw Error(`Unrecognised finish in ${file} at ${id}`);
            if (rows.has(id)) throw Error(`Duplicate wall survey for ${id} in ${file} and ${rows.get(id).file}`);
            rows.set(id, { ...item, file });
        }
    }
    return rows;
}

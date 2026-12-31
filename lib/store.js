// One JSON file per home on the Sprite's persistent disk. Writes go to a
// temporary file first and are then renamed, so a crash never leaves half a file.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const DAY = 864e5;

class Store {
  constructor(dir) {
    this.dir = path.join(dir, 'homes');
    fs.mkdirSync(this.dir, { recursive: true });
  }
  file(code) { return path.join(this.dir, code.replace(/[^A-Z0-9]/g, '') + '.json'); }
  load(code) {
    try { return JSON.parse(fs.readFileSync(this.file(code), 'utf8')); } catch { return null; }
  }
  save(home) {
    const f = this.file(home.code), tmp = f + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(home));
    fs.renameSync(tmp, f);
  }
  remove(code) { try { fs.unlinkSync(this.file(code)); } catch {} }
  // homes with no match for 30 days are deleted
  sweep(now = Date.now()) {
    let n = 0;
    for (const f of fs.readdirSync(this.dir)) {
      if (!f.endsWith('.json')) { if (f.endsWith('.tmp')) try { fs.unlinkSync(path.join(this.dir, f)); } catch {} continue; }
      try {
        const h = JSON.parse(fs.readFileSync(path.join(this.dir, f), 'utf8'));
        if (now - (h.lastMatch || h.created || 0) > 30 * DAY) { fs.unlinkSync(path.join(this.dir, f)); n++; }
      } catch {}
    }
    return n;
  }
}

module.exports = { Store };

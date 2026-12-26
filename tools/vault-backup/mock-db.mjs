/* Just enough of the Realtime Database REST shape for the backup and restore
   jobs: nested JSON at a path, GET / PUT / PATCH / POST / DELETE, and nothing
   else. No network beyond 127.0.0.1 and no real database.

   restore.test.mjs carries its own copy of this from before the private nodes
   existed. It is left exactly as it was on purpose: that file is the proof for
   the behaviour that already shipped, and a proof is worth less if it is
   rewritten in the same change it is meant to guard. */
import http from 'node:http';

export function startDatabase(initial) {
    const store = JSON.parse(JSON.stringify(initial));
    const keys = (pathname) => pathname
        .replace(/^\/+/, '').replace(/\.json$/, '')
        .split('/').filter(Boolean).map(decodeURIComponent);
    const at = (segs) => segs.reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), store);
    const put = (segs, value) => {
        if (!segs.length) return value;
        let node = store;
        for (const k of segs.slice(0, -1)) {
            if (!node[k] || typeof node[k] !== 'object') node[k] = {};
            node = node[k];
        }
        node[segs[segs.length - 1]] = value;
        return value;
    };
    let seq = 0;

    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://127.0.0.1');
        const segs = keys(url.pathname);
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
            const send = (value) => {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(value === undefined ? null : value));
            };
            let parsed = null;
            if (body) { try { parsed = JSON.parse(body); } catch (e) { parsed = null; } }

            if (req.method === 'GET') return send(at(segs));
            if (req.method === 'PUT') return send(put(segs, parsed));
            if (req.method === 'PATCH') {
                const node = at(segs);
                const next = Object.assign({}, node && typeof node === 'object' ? node : {}, parsed);
                return send(put(segs, next));
            }
            if (req.method === 'POST') {
                const node = at(segs);
                const next = node && typeof node === 'object' ? node : {};
                const key = 'k' + (++seq);
                next[key] = parsed;
                put(segs, next);
                return send({ name: key });
            }
            if (req.method === 'DELETE') { put(segs, null); return send(null); }
            res.writeHead(405); res.end();
        });
    });

    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => {
            resolve({
                url: 'http://127.0.0.1:' + server.address().port,
                snapshot: () => JSON.parse(JSON.stringify(store)),
                close: () => new Promise((done) => server.close(done))
            });
        });
    });
}

#!/usr/bin/env node
/* Headless run of the safety proof: no browser, no network, no real database.
   Every scenario reads the shipped vault-safety.js and the shipped diff
   function out of vault.html, then checks the stored data itself. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');

const sandbox = {
    console,
    setTimeout, clearTimeout, setInterval, clearInterval,
    Promise, JSON, Date, Math, Object, Array, String, Number, Boolean, Error,
    encodeURIComponent, decodeURIComponent, isNaN, parseInt, parseFloat
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.localStorage = {
    _v: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._v, k) ? this._v[k] : null; },
    setItem(k, v) { this._v[k] = String(v); },
    removeItem(k) { delete this._v[k]; }
};
sandbox.document = {
    getElementById() { return null; },
    createElement() { return { style: {}, setAttribute() { }, appendChild() { }, addEventListener() { }, innerHTML: '' }; },
    body: { appendChild() { } }
};
const ctx = vm.createContext(sandbox);

vm.runInContext(fs.readFileSync(path.join(root, 'tools/safety-check/mock-firebase.js'), 'utf8'), ctx, { filename: 'mock-firebase.js' });
/* the database object has to exist before the gate loads: it patches the
   reference prototype as it starts */
vm.runInContext('ZKMock.create({}, "ok")', ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'vault-safety.js'), 'utf8'), ctx, { filename: 'vault-safety.js' });
vm.runInContext(fs.readFileSync(path.join(root, 'tools/safety-check/scenarios.js'), 'utf8'), ctx, { filename: 'scenarios.js' });

/* the shipped diff function, lifted out of the shipped page */
const html = fs.readFileSync(path.join(root, 'vault.html'), 'utf8');
const diffSource = vm.runInContext('ZKScenarios.extractDiff(' + JSON.stringify(html) + ')', ctx);
vm.runInContext(diffSource, ctx, { filename: 'vault.html::__zkDiffPayload' });

const names = vm.runInContext('ZKScenarios.all().map(s => s.name)', ctx);
let failed = 0;

for (const name of names) {
    let out;
    try {
        out = await vm.runInContext('ZKScenarios.run(' + JSON.stringify(name) + ')', ctx);
    } catch (err) {
        console.log('FAIL  ' + name + '  (' + err.message + ')');
        failed++;
        continue;
    }
    if (!out.pass) failed++;
    console.log((out.pass ? 'PASS  ' : 'FAIL  ') + name.padEnd(22) + out.title);
    console.log('      ' + out.detail);
}

console.log('\n' + (names.length - failed) + '/' + names.length + ' scenarios passed');
process.exit(failed ? 1 : 0);

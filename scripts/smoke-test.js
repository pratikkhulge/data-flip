'use strict';

/**
 * Smoke test for the packed tarball: installs it into a clean temp project and
 * runs a real conversion through the public API (CommonJS and ESM).
 * Usage: node scripts/smoke-test.js
 */

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (args, cwd) => execFileSync(npm, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'data-flip-smoke-'));
try {
  const packed = run(['pack', '--silent', '--pack-destination', work], root).trim().split('\n').pop();
  const project = path.join(work, 'project');
  fs.mkdirSync(project);
  fs.writeFileSync(path.join(project, 'package.json'), '{"name":"smoke","private":true}');
  run(['install', '--no-audit', '--no-fund', path.join(work, packed)], project);

  const check = `
    const DataFlip = require('data-flip');
    (async () => {
      const csv = DataFlip.jsonToCsv([{ a: 1, b: 'x' }]);
      if (csv !== '"a","b"\\n1,"x"') throw new Error('csv: ' + csv);
      const xlsx = await DataFlip.jsonToXlsx([{ a: 1, b: 'x' }]);
      const rows = await DataFlip.xlsxToJson(xlsx);
      if (rows[0].a !== 1 || rows[0].b !== 'x') throw new Error('xlsx round trip failed');
      console.log('smoke ok');
    })().catch(e => { console.error(e); process.exit(1); });
  `;
  const out = execFileSync(process.execPath, ['-e', check], { cwd: project, encoding: 'utf8' });
  assert.match(out, /smoke ok/);

  // ESM default import and shipped files
  const esm = execFileSync(process.execPath, ['--input-type=module', '-e',
    "import D from 'data-flip'; console.log(typeof D.convert)"], { cwd: project, encoding: 'utf8' });
  assert.equal(esm.trim(), 'function');
  for (const f of ['index.d.ts', 'lib/xlsx-writer.js', 'AGENTS.md', 'llms.txt', 'LICENSE']) {
    assert.ok(fs.existsSync(path.join(project, 'node_modules', 'data-flip', f)), `missing ${f} in package`);
  }
  console.log('Packed install smoke test passed');
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}

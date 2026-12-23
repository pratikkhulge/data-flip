const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const DataFlip = require('../index');

const rows = [
  { name: 'John', age: 30, city: 'New York' },
  { name: 'Jane', age: 25, city: 'London' }
];

test('jsonToCsv converts arrays, single objects, custom delimiter and unions keys', () => {
  const csv = DataFlip.jsonToCsv(rows);
  assert.match(csv, /"name","age","city"/);
  assert.match(csv, /"John",30,"New York"/);
  assert.ok(DataFlip.jsonToCsv(rows[0]).includes('John'));
  assert.match(DataFlip.jsonToCsv(rows, { delimiter: ';' }), /"name";"age"/);
  assert.match(DataFlip.jsonToCsv([{ a: 1 }, { a: 2, b: 3 }]), /"a","b"/);
  assert.throws(() => DataFlip.jsonToCsv(null), /Data is required/);
  assert.throws(() => DataFlip.jsonToCsv([]), /empty/);
});

test('csvToJson handles quotes, embedded delimiters/newlines, CRLF and BOM', () => {
  const csv = '\uFEFFname,note\r\n"Doe, John","said ""hi"""\r\nJane,"line1\nline2"\r\n';
  assert.deepEqual(DataFlip.csvToJson(csv), [
    { name: 'Doe, John', note: 'said "hi"' },
    { name: 'Jane', note: 'line1\nline2' }
  ]);
});

test('csvToJson: delimiters, header:false, dynamicTyping, errors', () => {
  assert.deepEqual(DataFlip.csvToJson('a,b\n1,2'), [{ a: '1', b: '2' }]);
  assert.deepEqual(DataFlip.csvToJson('a\tb\n1\t2'), [{ a: '1', b: '2' }]);
  assert.deepEqual(DataFlip.csvToJson('a;b\n1;2'), [{ a: '1', b: '2' }]);
  assert.deepEqual(DataFlip.csvToJson('a|b\n1|2'), [{ a: '1', b: '2' }]);
  assert.deepEqual(DataFlip.csvToJson('1,2\n3,4', { header: false }),
    [{ column1: '1', column2: '2' }, { column1: '3', column2: '4' }]);
  assert.deepEqual(DataFlip.csvToJson('n,t,x\n1.5,true,hello', { dynamicTyping: true }),
    [{ n: 1.5, t: true, x: 'hello' }]);
  assert.throws(() => DataFlip.csvToJson(''), /required/);
});

test('jsonToTxt keeps falsy values, quotes special cells, honors options', () => {
  assert.equal(DataFlip.jsonToTxt(rows), 'name\tage\tcity\nJohn\t30\tNew York\nJane\t25\tLondon');
  assert.equal(DataFlip.jsonToTxt([{ a: 0, b: false }]), 'a\tb\n0\tfalse');
  assert.equal(DataFlip.jsonToTxt([{ a: 'x\ty' }]), 'a\n"x\ty"');
  assert.equal(DataFlip.jsonToTxt(rows, { includeHeaders: false }).split('\n').length, 2);
  assert.equal(DataFlip.jsonToTxt([{ a: 1, b: 2 }], { delimiter: '|' }), 'a|b\n1|2');
});

test('txt/csv conversions honor delimiters (round trip)', () => {
  const txt = DataFlip.csvToTxt('a,b\n1,2');
  assert.equal(txt, 'a\tb\n1\t2');
  assert.deepEqual(DataFlip.txtToJson(txt), [{ a: '1', b: '2' }]);
  assert.match(DataFlip.txtToCsv(txt), /"a","b"/);
  assert.match(DataFlip.txtToCsv(txt, { outputDelimiter: ';' }), /"a";"b"/);
  assert.equal(DataFlip.csvToTxt('a,b\n1,2', { outputDelimiter: '|' }), 'a|b\n1|2');
});

test('ndjson round trip and errors', () => {
  const nd = DataFlip.jsonToNdjson(rows);
  assert.equal(nd.split('\n').length, 2);
  assert.deepEqual(DataFlip.ndjsonToJson(nd), rows);
  assert.throws(() => DataFlip.ndjsonToJson('{"a":1}\nnope'), /line 2/);
});

test('detectFormat / autoToJson / convert', () => {
  assert.equal(DataFlip.detectFormat('{"a":1}'), 'json');
  assert.equal(DataFlip.detectFormat('{"a":1}\n{"a":2}'), 'ndjson');
  assert.equal(DataFlip.detectFormat('a\tb\n1\t2'), 'tsv');
  assert.equal(DataFlip.detectFormat('a,b\n1,2'), 'csv');
  assert.deepEqual(DataFlip.autoToJson('{"a":1}'), [{ a: 1 }]);
  assert.deepEqual(DataFlip.autoToJson('[{"a":1}]'), [{ a: 1 }]);
  assert.deepEqual(DataFlip.autoToJson('{"a":1}\n{"a":2}'), [{ a: 1 }, { a: 2 }]);
  assert.deepEqual(DataFlip.autoToJson('a,b\n1,2'), [{ a: '1', b: '2' }]);
  assert.equal(DataFlip.convert('a,b\n1,2', { to: 'tsv' }), 'a\tb\n1\t2');
  assert.equal(DataFlip.convert('a,b\n1,2', { to: 'ndjson' }), '{"a":"1","b":"2"}');
  assert.throws(() => DataFlip.convert('a', { to: 'xml' }), /options\.to/);
});

test('XLSX: json -> xlsx -> json/csv/rows, sheet selection, file output', async () => {
  const buf = await DataFlip.jsonToXlsx(rows, { sheetName: 'People' });
  assert.ok(Buffer.isBuffer(buf));
  assert.deepEqual(await DataFlip.xlsxToJson(buf), rows);
  assert.deepEqual(await DataFlip.xlsxToJson(buf, { sheetName: 'People' }), rows);
  assert.equal((await DataFlip.xlsxToCsv(buf)).split('\n')[0], 'name,age,city');
  assert.deepEqual((await DataFlip.xlsxToRows(buf))[1], ['John', 30, 'New York']);
  await assert.rejects(DataFlip.xlsxToCsv(buf, { sheetName: 'Nope' }), /not found/);
  await assert.rejects(DataFlip.xlsxToCsv(buf, { sheetIndex: 5 }), /not found/);
  await assert.rejects(DataFlip.xlsxToCsv(123), /file path/);
  await assert.rejects(DataFlip.xlsxToCsv(), /required/);

  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'df-')), 'out.xlsx');
  await DataFlip.jsonToXlsx(rows, { filePath: file });
  assert.deepEqual(await DataFlip.xlsxToJson(file), rows);
});

test('csvToXlsx converts numbers', async () => {
  const buf = await DataFlip.csvToXlsx('a,b\n1,x');
  assert.deepEqual(await DataFlip.xlsxToJson(buf), [{ a: 1, b: 'x' }]);
});

test('jsonToCsv escapes quotes, keeps numbers/booleans bare, blanks null', () => {
  const csv = DataFlip.jsonToCsv([{ a: 'say "hi"', b: 1, c: true, d: null, e: 'x,y\nz' }]);
  assert.equal(csv, '"a","b","c","d","e"\n"say ""hi""",1,true,,"x,y\nz"');
  assert.deepEqual(DataFlip.csvToJson(csv), [{ a: 'say "hi"', b: '1', c: 'true', d: '', e: 'x,y\nz' }]);
});

test('XLSX writer: dates, booleans, special characters, empty cells', async () => {
  const when = new Date('2024-03-05T10:30:00Z');
  const buf = await DataFlip.jsonToXlsx([
    { t: 'a & b <c> "d"', n: 1.5, b: true, d: when, e: null, ctl: 'x\u0001y' }
  ]);
  const [row] = await DataFlip.xlsxToJson(buf);
  assert.equal(row.t, 'a & b <c> "d"');
  assert.equal(row.n, 1.5);
  assert.equal(row.b, true);
  assert.equal(row.d.toISOString(), when.toISOString());
  assert.equal(row.e, null);
  assert.equal(row.ctl, 'xy');
});

test('XLSX writer: unicode, many columns, invalid sheet names', async () => {
  const wide = {};
  for (let i = 0; i < 30; i++) wide[`col${i}`] = i;
  wide['名前'] = 'データ😀';
  const [row] = await DataFlip.xlsxToJson(await DataFlip.jsonToXlsx([wide]));
  assert.equal(row.col29, 29);
  assert.equal(row['名前'], 'データ😀');
  await assert.rejects(DataFlip.jsonToXlsx([{ a: 1 }], { sheetName: 'a/b' }), /Invalid sheet name/);
  await assert.rejects(DataFlip.jsonToXlsx([{ a: 1 }], { sheetName: 'x'.repeat(32) }), /Invalid sheet name/);
});

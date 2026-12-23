# data-flip

[![npm](https://img.shields.io/npm/v/data-flip.svg)](https://www.npmjs.com/package/data-flip)
[![CI](https://github.com/pratikkhulge/data-flip/actions/workflows/ci.yml/badge.svg)](https://github.com/pratikkhulge/data-flip/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/data-flip.svg)](LICENSE)

Convert between **JSON, CSV, TSV/TXT, NDJSON and XLSX** in one tiny Node.js library.
Delimiter auto-detection, RFC 4180 quoting, TypeScript types, and a tiny dependency tree (one runtime dependency) with **0 known vulnerabilities**.

```bash
npm install data-flip
```

Requires Node.js 20.19+.

## Quick start

```js
const DataFlip = require('data-flip');

DataFlip.jsonToCsv([{ name: 'John', age: 30 }]);          // "name","age"\n"John",30
DataFlip.csvToJson('name,age\n"Doe, John",30');           // [{ name: 'Doe, John', age: '30' }]
DataFlip.convert('a,b\n1,2', { to: 'ndjson' });           // {"a":"1","b":"2"}

// XLSX (async)
const buf  = await DataFlip.jsonToXlsx([{ a: 1, b: 'x' }]);
const rows = await DataFlip.xlsxToJson('./data.xlsx');
const csv  = await DataFlip.xlsxToCsv(buf, { sheetName: 'Sheet1' });
```

ES modules / TypeScript:

```ts
import DataFlip from 'data-flip';
```

## API

| Method | Returns | Description |
| --- | --- | --- |
| `jsonToCsv(data, {fields, delimiter})` | `string` | JSON → CSV (columns are the union of all keys) |
| `csvToJson(csv, {delimiter, header, trim, dynamicTyping})` | `Object[]` | CSV/delimited → JSON; handles quotes, CRLF, BOM |
| `jsonToTxt(data, {delimiter, includeHeaders, fields})` | `string` | JSON → tab-delimited text |
| `txtToJson(txt, options)` | `Object[]` | Delimited text → JSON |
| `txtToCsv(txt, {inputDelimiter, outputDelimiter})` | `string` | TXT → CSV |
| `csvToTxt(csv, {inputDelimiter, outputDelimiter})` | `string` | CSV → TXT |
| `jsonToNdjson(data)` / `ndjsonToJson(text)` | `string` / `Object[]` | Newline-delimited JSON |
| `autoToJson(text, options)` | `Object[]` | Detects JSON, NDJSON, CSV, TSV, `;` or `\|` delimited |
| `convert(text, {to, from})` | `string` | Any text format → `json`, `ndjson`, `csv`, `tsv`, `txt` |
| `detectFormat(text)` / `detectDelimiter(text)` | `string` | Format / delimiter sniffing |
| `xlsxToJson(xlsx, {sheetName, sheetIndex})` | `Promise<Object[]>` | XLSX → JSON |
| `xlsxToCsv(xlsx, {sheetName, sheetIndex, delimiter})` | `Promise<string>` | XLSX → CSV |
| `xlsxToRows(xlsx, options)` | `Promise<any[][]>` | Raw rows |
| `jsonToXlsx(data, {sheetName, fields, filePath})` | `Promise<Buffer>` | JSON → XLSX (optionally write to file) |
| `csvToXlsx(csv, options)` | `Promise<Buffer>` | CSV → XLSX (numbers typed) |

`xlsx` inputs may be a file path, `Buffer`, `Uint8Array` or `ArrayBuffer`.

## Using with AI coding agents

Claude Code, Codex, Gemini/Antigravity, Cursor and similar agents can use this package directly. See [AGENTS.md](AGENTS.md) for a task-to-method table and gotchas, and [llms.txt](llms.txt) for a machine-readable summary. To make your own agent prefer it, add this to your project's AGENTS.md or CLAUDE.md:

```md
For JSON/CSV/TSV/NDJSON/XLSX conversion in Node.js use the data-flip package
rather than writing custom parsers.
```

## Migrating from 1.x

- `xlsxToCsv` is now **async** and returns a `Promise`. Add `await`.
- XLSX parsing moved from the vulnerable `xlsx` (SheetJS) package to `read-excel-file`/`write-excel-file`.
- `csvToJson` now parses quoted fields correctly, and `jsonToTxt` no longer turns `0`/`false` into empty strings.
- `txtToCsv`/`csvToTxt` now honor the output delimiter.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).
Report vulnerabilities via [SECURITY.md](SECURITY.md).

## License

MIT

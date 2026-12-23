'use strict';

const { Parser } = require('json2csv');

/**
 * data-flip: convert between JSON, CSV, TXT/TSV, NDJSON and XLSX.
 * CSV/TXT/NDJSON helpers are synchronous; XLSX helpers are async.
 */

const MAX_SAMPLE = 5; // lines inspected when auto-detecting a delimiter
const CANDIDATE_DELIMITERS = ['\t', ',', ';', '|'];

function toArray(data) {
  if (data === undefined || data === null || data === '') {
    throw new Error('Data is required');
  }
  const arr = Array.isArray(data) ? data : [data];
  if (arr.length === 0) throw new Error('Data array is empty');
  return arr;
}

function collectHeaders(rows) {
  const seen = new Set();
  for (const row of rows) {
    if (row && typeof row === 'object') Object.keys(row).forEach(k => seen.add(k));
  }
  return [...seen];
}

function cellToString(value) {
  if (value === undefined || value === null) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * RFC 4180 compatible parser: quoted fields, escaped quotes, embedded
 * delimiters and newlines, CRLF/LF line endings, BOM.
 * @returns {string[][]}
 */
function parseDelimited(text, delimiter) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += ch; i++; continue;
    }
    if (ch === '"' && field === '') { inQuotes = true; i++; continue; }
    if (ch === delimiter) { row.push(field); field = ''; i++; continue; }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = ''; i++; continue;
    }
    field += ch; i++;
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter(r => !(r.length === 1 && r[0].trim() === ''));
}

function serializeDelimited(rows, delimiter) {
  const needsQuote = new RegExp(`["\\r\\n${delimiter === '\t' ? '\\t' : delimiter.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}]`);
  return rows
    .map(r => r.map(v => (needsQuote.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(delimiter))
    .join('\n');
}

class DataFormatConverter {
  /**
   * Guess the delimiter used by a block of delimited text.
   * @param {string} text
   * @returns {string} one of tab, comma, semicolon or pipe (defaults to comma)
   */
  static detectDelimiter(text) {
    if (typeof text !== 'string') throw new Error('Valid text string is required');
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()).slice(0, MAX_SAMPLE);
    let best = ',';
    let bestScore = 0;
    for (const d of CANDIDATE_DELIMITERS) {
      const counts = lines.map(l => parseDelimited(l, d)[0]?.length - 1 || 0);
      if (!counts.length || counts[0] === 0) continue;
      const consistent = counts.every(c => c === counts[0]);
      const score = counts[0] * (consistent ? 1000 : 1);
      if (score > bestScore) { best = d; bestScore = score; }
    }
    return best;
  }

  /**
   * Detect the format of a string.
   * @param {string} text
   * @returns {'json'|'ndjson'|'tsv'|'csv'|'txt'}
   */
  static detectFormat(text) {
    if (typeof text !== 'string' || !text.trim()) throw new Error('Valid data string is required');
    try { JSON.parse(text); return 'json'; } catch (e) { /* not JSON */ }
    const lines = text.trim().split(/\r?\n/);
    if (lines.length > 1 && lines.every(l => { try { JSON.parse(l); return true; } catch (e) { return false; } })) {
      return 'ndjson';
    }
    const d = DataFormatConverter.detectDelimiter(text);
    return d === '\t' ? 'tsv' : d === ',' ? 'csv' : 'txt';
  }

  /**
   * Convert JSON to CSV.
   * @param {Array|Object} data
   * @param {Object} [options]
   * @param {string[]} [options.fields] columns to include (default: union of all keys)
   * @param {string} [options.delimiter=','] output delimiter
   * @returns {string}
   */
  static jsonToCsv(data, options = {}) {
    const rows = toArray(data);
    const fields = options.fields || collectHeaders(rows);
    const parser = new Parser({ fields, delimiter: options.delimiter || ',' });
    return parser.parse(rows);
  }

  /**
   * Convert CSV (or any delimited text) to JSON.
   * @param {string} csvString
   * @param {Object} [options]
   * @param {string} [options.delimiter] default: auto-detect
   * @param {boolean} [options.header=true] first row holds column names
   * @param {boolean} [options.trim=true] trim whitespace around values
   * @param {boolean} [options.dynamicTyping=false] convert numbers, booleans and null
   * @returns {Object[]}
   */
  static csvToJson(csvString, options = {}) {
    if (!csvString || typeof csvString !== 'string') {
      throw new Error('Valid CSV string is required');
    }
    const delimiter = options.delimiter || DataFormatConverter.detectDelimiter(csvString);
    const trim = options.trim !== false;
    const rows = parseDelimited(csvString, delimiter).map(r => (trim ? r.map(v => v.trim()) : r));
    if (rows.length === 0) throw new Error('CSV string is empty');

    const convert = options.dynamicTyping ? typed : v => v;
    let headers;
    let body;
    if (options.header === false) {
      const width = Math.max(...rows.map(r => r.length));
      headers = Array.from({ length: width }, (_, i) => `column${i + 1}`);
      body = rows;
    } else {
      headers = rows[0];
      body = rows.slice(1);
    }
    return body.map(r => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = convert(r[i] === undefined ? '' : r[i]); });
      return obj;
    });
  }

  /**
   * Convert JSON to delimited text (tab separated by default).
   * @param {Array|Object} data
   * @param {Object} [options]
   * @param {string} [options.delimiter='\t']
   * @param {boolean} [options.includeHeaders=true]
   * @returns {string}
   */
  static jsonToTxt(data, options = {}) {
    const rows = toArray(data);
    const delimiter = options.delimiter || '\t';
    const headers = options.fields || collectHeaders(rows);
    const table = rows.map(r => headers.map(h => cellToString(r ? r[h] : undefined)));
    if (options.includeHeaders !== false) table.unshift(headers.map(String));
    return serializeDelimited(table, delimiter);
  }

  /** Convert delimited text to JSON (alias of csvToJson). */
  static txtToJson(txtString, options = {}) {
    return DataFormatConverter.csvToJson(txtString, options);
  }

  /**
   * Convert TXT to CSV.
   * @param {string} txtString
   * @param {Object} [options]
   * @param {string} [options.inputDelimiter] default: auto-detect
   * @param {string} [options.outputDelimiter=','] 
   */
  static txtToCsv(txtString, options = {}) {
    const json = DataFormatConverter.txtToJson(txtString, { delimiter: options.inputDelimiter });
    return DataFormatConverter.jsonToCsv(json, { delimiter: options.outputDelimiter });
  }

  /**
   * Convert CSV to TXT.
   * @param {string} csvString
   * @param {Object} [options]
   * @param {string} [options.inputDelimiter] default: auto-detect
   * @param {string} [options.outputDelimiter='\t']
   */
  static csvToTxt(csvString, options = {}) {
    const json = DataFormatConverter.csvToJson(csvString, { delimiter: options.inputDelimiter });
    return DataFormatConverter.jsonToTxt(json, { delimiter: options.outputDelimiter });
  }

  /**
   * Convert JSON to newline-delimited JSON.
   * @param {Array|Object} data
   * @returns {string}
   */
  static jsonToNdjson(data) {
    return toArray(data).map(r => JSON.stringify(r)).join('\n');
  }

  /**
   * Parse newline-delimited JSON.
   * @param {string} text
   * @returns {Object[]}
   */
  static ndjsonToJson(text) {
    if (!text || typeof text !== 'string') throw new Error('Valid NDJSON string is required');
    return text.split(/\r?\n/).filter(l => l.trim()).map((line, i) => {
      try { return JSON.parse(line); } catch (e) {
        throw new Error(`Invalid JSON on line ${i + 1}: ${e.message}`);
      }
    });
  }

  /**
   * Auto-detect the format of a string and convert it to JSON.
   * @param {string} data
   * @param {Object} [options] passed to csvToJson for delimited text
   * @returns {Object[]}
   */
  static autoToJson(data, options = {}) {
    if (!data || typeof data !== 'string') throw new Error('Valid data string is required');
    const format = DataFormatConverter.detectFormat(data);
    if (format === 'json') {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    if (format === 'ndjson') return DataFormatConverter.ndjsonToJson(data);
    return DataFormatConverter.csvToJson(data, options);
  }

  /**
   * Convert between any two supported text formats.
   * @param {string} data
   * @param {Object} options
   * @param {'json'|'ndjson'|'csv'|'tsv'|'txt'} options.to target format
   * @param {string} [options.from] source format (default: auto-detect)
   * @returns {string}
   */
  static convert(data, options = {}) {
    const to = options.to;
    if (!['json', 'ndjson', 'csv', 'tsv', 'txt'].includes(to)) {
      throw new Error('options.to must be one of: json, ndjson, csv, tsv, txt');
    }
    const rows = options.from === 'ndjson' ? DataFormatConverter.ndjsonToJson(data)
      : DataFormatConverter.autoToJson(data);
    if (to === 'json') return JSON.stringify(rows, null, 2);
    if (to === 'ndjson') return DataFormatConverter.jsonToNdjson(rows);
    if (to === 'csv') return DataFormatConverter.jsonToCsv(rows);
    return DataFormatConverter.jsonToTxt(rows);
  }

  /**
   * Read an XLSX file into an array of row arrays.
   * @param {string|Buffer|Uint8Array|ArrayBuffer} xlsxData file path or binary data
   * @param {Object} [options]
   * @param {string} [options.sheetName]
   * @param {number} [options.sheetIndex=0]
   * @returns {Promise<Array<Array<*>>>}
   */
  static async xlsxToRows(xlsxData, options = {}) {
    if (!xlsxData) throw new Error('XLSX data or file path is required');
    if (typeof xlsxData !== 'string' && !Buffer.isBuffer(xlsxData)
        && !(xlsxData instanceof Uint8Array) && !(xlsxData instanceof ArrayBuffer)) {
      throw new Error('XLSX data must be a file path (string) or Buffer');
    }
    const readXlsx = require('read-excel-file/node').default;
    const sheets = await readXlsx(xlsxData);
    let sheet;
    if (options.sheetName) {
      sheet = sheets.find(s => s.sheet === options.sheetName);
      if (!sheet) throw new Error(`Sheet "${options.sheetName}" not found in workbook`);
    } else {
      const idx = options.sheetIndex || 0;
      sheet = sheets[idx];
      if (!sheet) throw new Error(`Sheet at index ${idx} not found in workbook`);
    }
    return sheet.data;
  }

  /**
   * Convert an XLSX sheet to an array of objects (first row = headers).
   * @returns {Promise<Object[]>}
   */
  static async xlsxToJson(xlsxData, options = {}) {
    const rows = await DataFormatConverter.xlsxToRows(xlsxData, options);
    if (rows.length === 0) return [];
    const headers = rows[0].map((h, i) => (h === null || h === undefined || h === '' ? `column${i + 1}` : String(h)));
    return rows.slice(1).map(r => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = r[i] === undefined ? null : r[i]; });
      return obj;
    });
  }

  /**
   * Convert an XLSX sheet to CSV.
   * NOTE: async since 2.0.0.
   * @returns {Promise<string>}
   */
  static async xlsxToCsv(xlsxData, options = {}) {
    const rows = await DataFormatConverter.xlsxToRows(xlsxData, options);
    return serializeDelimited(rows.map(r => r.map(cellToString)), options.delimiter || ',');
  }

  /**
   * Convert JSON to an XLSX file.
   * @param {Array|Object} data
   * @param {Object} [options]
   * @param {string} [options.sheetName='Sheet1']
   * @param {string} [options.filePath] also write the file to this path
   * @returns {Promise<Buffer>}
   */
  static async jsonToXlsx(data, options = {}) {
    const rows = toArray(data);
    const headers = options.fields || collectHeaders(rows);
    const cell = v => {
      if (v === undefined || v === null) return { value: '' };
      if (typeof v === 'number' || typeof v === 'boolean') return { value: v };
      if (v instanceof Date) return { value: v, format: 'yyyy-mm-dd hh:mm:ss' };
      return { value: cellToString(v) };
    };
    const sheetData = [
      headers.map(h => ({ value: String(h), fontWeight: 'bold' })),
      ...rows.map(r => headers.map(h => cell(r ? r[h] : undefined)))
    ];
    const writeXlsx = require('write-excel-file/node').default;
    const file = writeXlsx(sheetData, { sheet: options.sheetName || 'Sheet1' });
    if (options.filePath) await file.toFile(options.filePath);
    return file.toBuffer();
  }

  /**
   * Convert CSV/TXT to an XLSX file.
   * @returns {Promise<Buffer>}
   */
  static async csvToXlsx(csvString, options = {}) {
    const json = DataFormatConverter.csvToJson(csvString, { delimiter: options.delimiter, dynamicTyping: true });
    return DataFormatConverter.jsonToXlsx(json, options);
  }
}

function typed(v) {
  if (v === '') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null') return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

module.exports = DataFormatConverter;
module.exports.default = DataFormatConverter;
module.exports.DataFormatConverter = DataFormatConverter;

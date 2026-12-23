export type Row = Record<string, any>;
export type TextFormat = 'json' | 'ndjson' | 'csv' | 'tsv' | 'txt';
export type XlsxInput = string | Buffer | Uint8Array | ArrayBuffer;

export interface JsonToCsvOptions { fields?: string[]; delimiter?: string; }
export interface CsvToJsonOptions {
  delimiter?: string; header?: boolean; trim?: boolean; dynamicTyping?: boolean;
}
export interface JsonToTxtOptions { delimiter?: string; includeHeaders?: boolean; fields?: string[]; }
export interface XlsxReadOptions { sheetName?: string; sheetIndex?: number; delimiter?: string; }
export interface XlsxWriteOptions { sheetName?: string; fields?: string[]; filePath?: string; }

export class DataFormatConverter {
  static detectDelimiter(text: string): string;
  static detectFormat(text: string): 'json' | 'ndjson' | 'tsv' | 'csv' | 'txt';
  static jsonToCsv(data: Row | Row[], options?: JsonToCsvOptions): string;
  static csvToJson(csv: string, options?: CsvToJsonOptions): Row[];
  static jsonToTxt(data: Row | Row[], options?: JsonToTxtOptions): string;
  static txtToJson(txt: string, options?: CsvToJsonOptions): Row[];
  static txtToCsv(txt: string, options?: { inputDelimiter?: string; outputDelimiter?: string }): string;
  static csvToTxt(csv: string, options?: { inputDelimiter?: string; outputDelimiter?: string }): string;
  static jsonToNdjson(data: Row | Row[]): string;
  static ndjsonToJson(text: string): Row[];
  static autoToJson(data: string, options?: CsvToJsonOptions): Row[];
  static convert(data: string, options: { to: TextFormat; from?: TextFormat }): string;
  static xlsxToRows(xlsx: XlsxInput, options?: XlsxReadOptions): Promise<any[][]>;
  static xlsxToJson(xlsx: XlsxInput, options?: XlsxReadOptions): Promise<Row[]>;
  static xlsxToCsv(xlsx: XlsxInput, options?: XlsxReadOptions): Promise<string>;
  static jsonToXlsx(data: Row | Row[], options?: XlsxWriteOptions): Promise<Buffer>;
  static csvToXlsx(csv: string, options?: XlsxWriteOptions & { delimiter?: string }): Promise<Buffer>;
}

export default DataFormatConverter;

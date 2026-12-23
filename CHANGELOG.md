# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [2.0.3]
### Added
- AGENTS.md and llms.txt so AI coding agents can discover and use the package; README section on agent usage.

## [2.0.2]
### Changed
- Dropped `json2csv` and `write-excel-file`: CSV and XLSX writing are now built in. Runtime dependencies went from ~50 packages to 6 (only `read-excel-file`), removing every deprecated/unmaintained transitive package.

## [2.0.1]
### Fixed
- Minimum supported Node.js is now 20.19 (XLSX writer dependencies require it); CI matrix updated to Node 20, 22 and 24.
- Test script works on Node 22+.

## [2.0.0]
### Breaking
- `xlsxToCsv` is now async (returns a Promise).
### Security
- Replaced `xlsx` (SheetJS 0.18.5, unfixed prototype pollution and ReDoS advisories) with `read-excel-file` and `write-excel-file`. `npm audit --omit=dev` reports 0 vulnerabilities.
### Added
- `xlsxToJson`, `xlsxToRows`, `jsonToXlsx`, `csvToXlsx`.
- `jsonToNdjson`, `ndjsonToJson`, `convert`, `detectFormat`, `detectDelimiter`.
- `;` and `|` delimiter detection, `header`, `trim` and `dynamicTyping` options.
- TypeScript type definitions.
### Fixed
- `csvToJson` now handles quoted fields, embedded delimiters/newlines, CRLF and BOM.
- `jsonToTxt` no longer drops `0` and `false`, and uses the union of all keys.
- `txtToCsv`/`csvToTxt` now honor the output delimiter.

## [1.0.2]
### Added
- Automated tests (`npm test`), CI, CodeQL and Dependabot configuration.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue and PR templates.
- `LICENSE` file, `files` allow-list and `engines` field in `package.json`.

## [1.0.1]
- Initial public release: JSON, CSV, TXT and XLSX conversion helpers.

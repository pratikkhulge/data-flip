# Security Policy

## Supported versions

Only the latest published version of `data-flip` receives security fixes.

## Reporting a vulnerability

Please do **not** open a public issue for security problems.

Use GitHub's private reporting instead:
<https://github.com/pratikkhulge/data-flip/security/advisories/new>

Include the affected version, a description of the issue and, if possible, a
minimal reproduction. You can expect an initial response within 7 days.

## Dependencies

`data-flip` relies on `json2csv` and `xlsx` (SheetJS). Dependabot and
`npm audit` run in CI. Do not pass untrusted XLSX files to `xlsxToCsv` unless
you accept the risks of parsing untrusted spreadsheets.

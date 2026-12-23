# Contributing to data-flip

Thanks for your interest in improving `data-flip`! Bug reports, docs fixes and
pull requests are all welcome.

By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
To report a security problem, see [SECURITY.md](SECURITY.md) — do not open a
public issue.

## Getting started

```bash
git clone https://github.com/pratikkhulge/data-flip.git
cd data-flip
npm install
npm test
```

Node.js 20.19 or newer is required.

## Reporting bugs and requesting features

Search [existing issues](https://github.com/pratikkhulge/data-flip/issues)
first, then open a new one using the template. For bugs, include the input,
expected output, actual output and your Node.js and `data-flip` versions.

## Submitting a pull request

1. Fork the repo and create a branch from `main` (`fix/short-description` or
   `feat/short-description`).
2. Make your change, keeping it focused on one concern.
3. Add or update tests in `test/` — new behavior needs a test.
4. Update `README.md` and `CHANGELOG.md` when behavior or the API changes.
5. Run `npm test` and make sure it passes.
6. Open the PR and fill in the template.

## Style

- CommonJS modules, 2-space indentation, semicolons, single quotes.
- Public methods are static methods on `DataFormatConverter` with JSDoc.
- Throw `Error` with a clear message on invalid input.
- Avoid adding runtime dependencies; discuss in an issue first.

## Commit messages

Use short, imperative summaries, e.g. `Fix delimiter detection for CRLF input`.

## Releasing (maintainer)

Bump the version, update `CHANGELOG.md`, run `npm test`, tag `vX.Y.Z`, then
`npm publish`.

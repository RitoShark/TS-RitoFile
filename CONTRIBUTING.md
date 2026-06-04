# Contributing

Thanks for helping improve `ts-ritofile`.

## Setup

```bash
npm install
npm run build
npm test
```

## Guidelines

- **Correctness first.** This is a port of `pyritofile`; when behavior is in
  doubt, the references are (in order) `pyritofile`, the C# LeagueToolkit, and
  the Rust RitoShark crates. Prefer correctness over copying a reference's bug.
- **Prove round-trip.** New or changed format code should come with a test. The
  strongest test is a byte-exact `read → write` round-trip on a real file; put
  format tests under `src/**/__tests__/`.
- **Fixtures stay out of git.** Tests that need real game files locate them via
  `RITO_SAMPLE_DIR` and skip when absent (see `src/__tests__/fixtures.ts`).
  Never commit copyrighted game assets.
- **Be honest in docs.** No invented benchmarks, no fabricated "reference
  projects", no provenance claims in source comments. If something is unverified
  or known-broken, say so (and add it to `BUGS.md`).

## Before opening a PR

```bash
npm run build   # must compile
npm run lint
npm test        # must pass
npm run format  # apply prettier
```

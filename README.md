# Pattern Analysis Lens (PAL)

A desktop tool for exploring process mining event logs, built with Tauri, React, and TypeScript.

## Features

- **Add files** via the `+ Add` button or drag-and-drop — supports `.xes`, `.pnml`, and `.apnml`
- **Variant explorer** — groups traces by activity sequence and visualizes each variant as a chevron flow, color-coded by activity
- **File bar** — all open files shown at the bottom with type badges and quick remove

## Running locally

```bash
pnpm install
pnpm tauri dev
```

## Developing against a local lpmkit

`src-tauri/Cargo.toml` takes [lpmkit](https://github.com/VikiPeeva/lpmkit) from
GitHub, pinned by `Cargo.lock`. To build against a local checkout instead, add
it as a path override in your *user-level* cargo config
(`~/.cargo/config.toml`, outside this repository):

```toml
paths = ["C:/path/to/lpmkit"]
```

Every cargo run then uses the checkout — `pnpm tauri dev`, `cargo test`, the
IDE — and `Cargo.lock` is left as it is, still naming the GitHub commit, so it
can be committed as is. (A `[patch]` section would also work, but it rewrites
the lock to the local path.)

Two limits of a path override:

- The local lpmkit must keep the dependencies the lock records. If you add or
  change one, cargo warns that the override "altered the original list of
  dependencies"; push lpmkit and run `cargo update -p lpmkit` in `src-tauri`.
- The lock pins the commit PAL was last resolved against, not your working
  copy. Before pushing PAL, push lpmkit and move the pin with
  `cargo update -p lpmkit`, so CI builds what you tested.
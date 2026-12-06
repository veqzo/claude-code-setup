# The Docs site lives in signalbox

The Docs site source is a `site/` folder in this repo. The private config repo exports only `plugin/`, `setup/` and the marketplace file here. `README.md`, `INSTALL.md` and `docs/` are written by hand in this repo. So the site reads both the exported skills and the hand-written docs from one place, and the export never deletes `site/`, because it is not a managed path.

## Considered options

- **`site/` in the private config repo, published by the export.** Rejected: the public docs do not exist there, so the site would live apart from its content.
- **A separate site repo.** Rejected: it adds a third place that can drift and gives nothing in return.

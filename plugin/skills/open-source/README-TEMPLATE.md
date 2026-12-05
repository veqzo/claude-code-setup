<!--
README template for /open-source.
Rules:
- Simple, scannable English (short sentences, active voice). State only facts verified in code.
- Branding is limited to: existing logo, user-supplied media, and badge color from a repo brand color (omit ?color= if none).
- Keep the centered header clean: no generated banners, themes, custom fonts, or extra HTML styling.
- Badges: flat shields.io (?style=flat) for real items only (latest release or version, license; platform and Docker image only when real). Omit star, stack, and vanity badges.
- Nav line: follow the section order and drop any skipped section so every anchor resolves.
- Demo media: include only when the user provides a file. Otherwise omit this block with no placeholder and no TODO comment.
- Emojis: one emoji at the start of each Features bullet only; zero emojis elsewhere.
- Omit roadmap, contributing section, star history, and table of contents.
-->

<div align="center">
  <!-- Omit <img> when no logo file exists in the repo -->
  <img src="<logo-path>" alt="<Project Name> logo" width="96" />
  <h1><Project Name></h1>
  <p><One-line tagline explaining what it does.></p>
  <p>
    <a href="<release-or-tag-url>"><img src="https://img.shields.io/github/v/release/<owner>/<repo>?style=flat&color=<brand-hex>" alt="Release" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/<owner>/<repo>?style=flat&color=<brand-hex>" alt="License" /></a>
    <!-- Include platform or Docker badges only when backed by real builds/images -->
  </p>
  <p>
    <a href="#features">Features</a> ·
    <a href="#install">Install</a> ·
    <a href="#configuration">Configuration</a> ·
    <a href="#usage">Usage</a> ·
    <a href="#how-it-works">How it works</a> ·
    <a href="#license">License</a>
  </p>
</div>

<!-- Optional: include only after the user supplies the media file; omit completely otherwise -->
<!-- ![Demo](<media-path>) -->

## Features

- 🚀 <Feature 1 — 3 to 7 bullets total, one leading emoji per bullet>
- 🔒 <Feature 2>
- ⚡ <Feature 3>

## Install

<Shortest real install path with copy-paste code blocks.>

```sh
<install-commands>
```

<!-- Include only if the project ships Docker; keep minimal with no reverse proxy labels -->
```yaml
services:
  app:
    image: <real-image-or-build>
    env_file: .env
    restart: unless-stopped
```

## Configuration

<!-- Skip this section (and drop from nav) only if the code reads zero environment variables. -->
Copy [`.env.example`](.env.example) to `.env` and set the required values.

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `EXAMPLE_VAR` | Yes | — | <Description verified from code> |

## Usage

<Practical post-install commands or workflow examples verified from code.>

```sh
<usage-commands>
```

## How it works

<!-- Skip this section (and drop from nav) for tiny projects. -->

```mermaid
flowchart LR
  A[Input] --> B[Core] --> C[Output]
```

<Two to four short sentences explaining the architecture and data flow.>

## License

Released under the [MIT License](LICENSE).

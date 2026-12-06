# Deploying the signalbox docs site

The docs site builds as a static Astro/Starlight bundle served by unprivileged nginx on port `8080`. No environment variables or secrets are required.

## Dokploy setup

1. Create a new **Application** in your Dokploy project.
2. Connect the `veqzo/signalbox` GitHub repository and set the branch to `main`.
3. Enable **Auto Deploy** so every push to `main` triggers a new build and deploy.
4. Set the build type to **Dockerfile** with:
   - **Dockerfile Path**: `site/Dockerfile`
   - **Docker Context Path**: `.` (the repository root, because the build reads `docs/`, `plugin/`, and `THIRD_PARTY_NOTICES.md`)
5. In the **Domains** tab, add `docs.veqzo.dev` with HTTPS enabled and container port `8080`.
6. Trigger the initial deploy.

## DNS setup

1. In your DNS provider (e.g. Cloudflare), create a `CNAME` (or `A`) record for `docs.veqzo.dev` pointing to your Dokploy host.
2. If proxied through Cloudflare, set SSL/TLS mode to **Full (strict)** so Traefik's TLS certificate is verified end-to-end.
3. Configure HSTS (`Strict-Transport-Security`) at Traefik or Cloudflare rather than in nginx, since TLS terminates at Traefik.

## Local verification

```sh
docker build -f site/Dockerfile -t signalbox-docs .
docker run --rm -p 8080:8080 signalbox-docs
```

Then fetch `http://localhost:8080/` and `http://localhost:8080/llms.txt`.

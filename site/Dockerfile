FROM node:22-alpine AS builder

WORKDIR /app

COPY site/package.json site/package-lock.json ./site/
RUN npm --prefix site ci

COPY docs ./docs
COPY plugin ./plugin
COPY site ./site
COPY THIRD_PARTY_NOTICES.md ./

RUN npm --prefix site run build

FROM nginxinc/nginx-unprivileged:1.30-alpine AS runtime

COPY site/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/site/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]

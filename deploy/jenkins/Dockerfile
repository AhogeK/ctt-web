FROM node:24.21.0-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl git jq openssh-client tar \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm@12.29.0 \
    && pnpm --version

WORKDIR /workspace

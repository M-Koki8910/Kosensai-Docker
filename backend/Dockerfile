
FROM node:22-bookworm-slim

USER root

RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace/backend

COPY backend/package*.json /workspace/backend/

RUN npm ci

EXPOSE 3000

CMD ["npm", "run", "dev"]

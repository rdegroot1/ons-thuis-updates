FROM node:22-alpine
RUN apk add --no-cache git openssh-client
WORKDIR /app
COPY update.mjs github_known_hosts ./
RUN node --check update.mjs
CMD ["node", "update.mjs"]

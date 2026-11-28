FROM node:22-alpine
RUN apk add --no-cache git openssh-client
WORKDIR /app
COPY update.mjs status-api.mjs github_known_hosts ./
RUN node --input-type=module -e "await import('./update.mjs'); console.log('Runtime imports OK')"
CMD ["node", "update.mjs"]

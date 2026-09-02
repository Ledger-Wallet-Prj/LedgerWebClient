FROM docker.io/oven/bun:1-alpine AS builder
WORKDIR /app

RUN apk add --no-cache nodejs

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
RUN node ./node_modules/vite/bin/vite.js build

RUN rm -rf node_modules && bun install --frozen-lockfile --production


FROM docker.io/oven/bun:1-alpine
WORKDIR /app

COPY --from=builder /app/build build/
COPY --from=builder /app/node_modules node_modules/
COPY package.json .

EXPOSE 3000
ENV NODE_ENV=production

CMD [ "bun", "build/index.js" ]
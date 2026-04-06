FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src/ src/
COPY scripts/ scripts/

RUN npm run build
RUN npm prune --omit=dev

CMD ["node", "dist/index.js", "watch"]

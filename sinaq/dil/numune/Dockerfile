# Yığma
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm ci \
  && npm run build
ARG API_TOKEN=gizli-deyer
ENV NODE_ENV=production PORT=8080

FROM build
COPY --from=build /app/dist ./dist
CMD ["node", "dist/server.js"]

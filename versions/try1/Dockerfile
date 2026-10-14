FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json ./
RUN npm install
COPY prisma ./prisma
RUN npx prisma generate
COPY angular.json tsconfig*.json .postcssrc.json vitest.config.ts ./
COPY public ./public
COPY src ./src
RUN npx ng build --base-href=/try1/ --deploy-url=/try1/

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl ffmpeg font-dejavu poppler-utils
COPY --from=build /app/dist/app ./dist/app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/prisma ./prisma
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/app/server/server.mjs"]

FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY angular.json tsconfig*.json .postcssrc.json ./
COPY public ./public
COPY src ./src
RUN npx ng build --base-href=/studio/ --deploy-url=/studio/

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/app ./dist/app
COPY --from=build /app/node_modules ./node_modules
EXPOSE 4000
CMD ["node", "dist/app/server/server.mjs"]

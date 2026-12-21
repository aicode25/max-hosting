FROM node:22-alpine

RUN apk add --no-cache docker-cli git
WORKDIR /app
COPY index.html styles.css script.js server.js package.json ./
RUN mkdir -p /data/projects /data/build /tmp

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]

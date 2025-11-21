FROM node:22.13.1
WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

COPY . .
RUN npm rebuild esbuild
EXPOSE 3000

CMD ["npm","run","dev"]
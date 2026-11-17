FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
# Keep npm's download cache out of the final runtime image.
RUN npm ci && npm cache clean --force
COPY . .
# Ensure upload folder exists (required by @strapi/provider-upload-local)
RUN mkdir -p public/uploads
# Heap de 4 GB para el build del admin panel (webpack OOM con el default de ~1.5 GB)
ENV NODE_OPTIONS=--max-old-space-size=4096
RUN npm run build
# tsc does not copy .json content-type schemas into dist/, but Strapi
# (production) loads them from dist/src/api/*/content-types/*/schema.json.
# Copy them over, preserving the directory structure.
RUN cd src && find . -name "schema.json" -exec sh -c 'mkdir -p "$(dirname "../dist/src/$1")" && cp "$1" "../dist/src/$1"' _ {} \;
# TypeScript does not emit imported `.mjs` runtime helpers into dist; preserve them
# beside the compiled controllers so CommonJS output can require them at startup.
RUN cd src && find . -type f -name "*.mjs" -exec sh -c 'mkdir -p "$(dirname "../dist/src/$1")" && cp "$1" "../dist/src/$1"' _ {} \;
# Strapi's TypeScript build also omits component definitions. Copy their JSON
# schemas so production metadata can resolve component attributes on startup.
RUN cd src && find components -type f -name "*.json" -exec sh -c 'mkdir -p "$(dirname "../dist/src/$1")" && cp "$1" "../dist/src/$1"' _ {} \;
EXPOSE 1337
CMD ["npm", "run", "start"]

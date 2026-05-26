# =========================
# BUILD STAGE
# =========================
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# build do React (Vite)
RUN npm run build


# =========================
# RUNTIME STAGE (NGINX)
# =========================
FROM nginx:stable-alpine

# remove config padrão do nginx
RUN rm -rf /etc/nginx/conf.d/default.conf

# copia build do React
COPY --from=build /app/dist /usr/share/nginx/html

# injeta configuração customizada
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
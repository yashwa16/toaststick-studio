# Stage 1: Build React + Vite production bundle
FROM node:20-alpine AS builder

WORKDIR /app

ARG VITE_API_URL=https://api.yourdomain.com
ENV VITE_API_URL=${VITE_API_URL}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static bundle via lightweight Nginx
FROM nginx:alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

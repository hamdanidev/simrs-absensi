# Tahap 1: Build Aplikasi
FROM node:20-alpine AS build
WORKDIR /app

# Copy file dependensi terlebih dahulu agar proses build lebih cepat (caching)
COPY package*.json ./
RUN npm install

# Copy sisa kode sumber dan lakukan build
COPY . .
RUN npm run build

# Tahap 2: Jalankan dengan Nginx
FROM nginx:alpine
# Copy hasil build dari folder 'dist' ke folder nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Port 80 adalah standar Nginx
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
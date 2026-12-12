# Nginx reverse proxy image for the vernicredit stack.
# nginx.conf is baked into the image to avoid bind-mount issues on Portainer.
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

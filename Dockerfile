FROM docker.io/library/nginx:alpine

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy website files
COPY src/ /usr/share/nginx/html/

EXPOSE 80

CMD ["/usr/sbin/nginx", "-g", "daemon off;"]
# Custom SeaweedFS image that includes envsubst (from gettext)
# This allows rendering /etc/seaweedfs/s3.json from a template at container start.
FROM chrislusf/seaweedfs:latest

# Keep root for simplicity since we need to write under /etc/seaweedfs
USER root

# Install envsubst
RUN apk add --no-cache gettext

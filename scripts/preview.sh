#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
if ! openssl x509 -checkend 600 -noout -in .local-tls/cert.pem >/dev/null 2>&1 ||
   [ ! -s .local-tls/key.pem ]; then
  (umask 077
    mkdir -p .local-tls
    openssl req -x509 -newkey rsa:2048 -nodes -days 7 -subj '/CN=localhost' \
      -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' \
      -keyout .local-tls/key.pem -out .local-tls/cert.pem >/dev/null 2>&1)
fi
node scripts/build.mjs
exec node scripts/serve.mjs

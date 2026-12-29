FROM node:22-bookworm-slim
WORKDIR /app
RUN npm install --omit=dev --no-audit --no-fund @tensorflow/tfjs@4.22.0 sharp@0.34.5 mqtt@5.10.4
COPY *.mjs ./
RUN node --test test.mjs && node -e "require('sharp');require('@tensorflow/tfjs')"
CMD ["node","main.mjs"]

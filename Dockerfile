# Motion Master — all-in-one engine container.
#
# Bundles Node 22 + Chromium + FFmpeg + HyperFrames CLI + the Motion Master
# MCP/HTTP server (52 tools, /mcp, /api/v1, /health) in one image so anyone
# can run the complete studio with zero host setup.
#
#   docker build -t motionmaster .
#   docker run -p 8787:8787 -v "$PWD/data:/data" motionmaster
#
# Alternative entrypoints from the same image:
#   - MCP over stdio:   docker run -i --rm -v "$PWD/data:/data" motionmaster node mcp/dist/stdio.js
#   - Render worker:    docker run --rm -v "$PWD/data:/data" motionmaster node mcp/dist/supervisor-cli.js
#   - HyperFrames CLI:  docker run --rm motionmaster hyperframes --version

FROM node:22-bookworm-slim

ARG HYPERFRAMES_VERSION=0.8.186

# Headless Chromium, FFmpeg, core fonts, and minimal runtime utilities.
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    bash \
    ca-certificates \
    chromium \
    curl \
    ffmpeg \
    fonts-dejavu-core \
    fonts-liberation \
    fonts-noto-color-emoji \
  && rm -rf /var/lib/apt/lists/*

# Pre-install HyperFrames CLI globally so renders work with zero host downloads.
RUN npm install -g "hyperframes@${HYPERFRAMES_VERSION}" --no-audit --no-fund \
  && npm cache clean --force

ENV CHROME_PATH=/usr/bin/chromium
ENV CHROMIUM_PATH=/usr/bin/chromium
ENV HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV FFMPEG_PATH=/usr/bin/ffmpeg
ENV NODE_ENV=production
ENV MOTION_MASTER_MCP_HOST=0.0.0.0
ENV MOTION_MASTER_HOST=0.0.0.0
ENV MOTION_MASTER_MCP_PORT=8787
ENV MOTION_MASTER_DATA_DIR=/data
ENV MOTION_MASTER_REPO_ROOT=/app

WORKDIR /app

# Install MCP server dependencies first for clean Docker layer caching.
COPY mcp/package.json mcp/package-lock.json ./mcp/
RUN cd mcp && npm ci --no-audit --no-fund

# Copy repository assets (skills, library, generator, studio kits, mcp source).
COPY . .

# Compile the Motion Master MCP/HTTP server (fails build if compilation breaks).
RUN cd mcp && npm run build

# Ensure scripts are executable and durable data volume exists.
RUN chmod +x generator/hf.sh scripts/install-motion-master.sh 2>/dev/null || true \
  && mkdir -p /data \
  && chmod 700 /data

VOLUME ["/data"]
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.MOTION_MASTER_MCP_PORT||8787)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Default role: Streamable HTTP MCP + /api/v1 server.
CMD ["node", "mcp/dist/index.js"]

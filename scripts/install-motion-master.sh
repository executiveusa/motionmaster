#!/usr/bin/env bash
# install-motion-master.sh — one-command setup, self-test, and universal agent
# config generator for Motion Master (HyperFrames + FFmpeg + 52 MCP tools + /api/v1).
#
# Usage:
#   ./scripts/install-motion-master.sh [--port 8787] [--skip-install] [--skip-test]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MCP_DIR="$REPO_ROOT/mcp"

PORT="${MOTION_MASTER_MCP_PORT:-8787}"
SKIP_INSTALL=0
SKIP_TEST=0

while [ $# -gt 0 ]; do
  case "$1" in
    --port)
      PORT="${2:?--port requires a value}"
      shift 2
      ;;
    --skip-install)
      SKIP_INSTALL=1
      shift
      ;;
    --skip-test)
      SKIP_TEST=1
      shift
      ;;
    -h|--help)
      sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 2
      ;;
  esac
done

say()  { printf "\033[1;36m[motion-master]\033[0m %s\n" "$*"; }
ok()   { printf "  \033[1;32m✓\033[0m %s\n" "$*"; }
warn() { printf "  \033[1;33m!\033[0m %s\n" "$*"; }
fail() { printf "  \033[1;31m✗\033[0m %s\n" "$*" >&2; }

say "Preflight checks ($REPO_ROOT)"

# --- 1. Node.js 22+ ---------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  fail "Node.js not found. Install Node.js 22+ (https://nodejs.org) or use Docker."
  exit 1
fi
NODE_VER="$(node -v)"
NODE_MAJOR="${NODE_VER#v}"
NODE_MAJOR="${NODE_MAJOR%%.*}"
if [ "$NODE_MAJOR" -lt 22 ]; then
  fail "Node.js $NODE_VER detected, but Node.js 22+ is required."
  exit 1
fi
ok "Node.js $NODE_VER"

if ! command -v npm >/dev/null 2>&1; then
  fail "npm not found on PATH."
  exit 1
fi
ok "npm $(npm -v)"

# --- 2. FFmpeg --------------------------------------------------------------
if command -v ffmpeg >/dev/null 2>&1; then
  FFMPEG_VER="$(ffmpeg -version 2>/dev/null | head -n 1 || true)"
  ok "FFmpeg found: ${FFMPEG_VER:-$(command -v ffmpeg)}"
else
  warn "FFmpeg not found on PATH. Video muxing/transcoding requires FFmpeg (brew install ffmpeg / sudo apt-get install ffmpeg)."
fi

# --- 3. Chrome / Chromium ---------------------------------------------------
find_chrome() {
  if [ -n "${HYPERFRAMES_BROWSER_PATH:-}" ] && [ -x "${HYPERFRAMES_BROWSER_PATH}" ]; then
    echo "$HYPERFRAMES_BROWSER_PATH"; return
  fi
  for candidate in \
    "$REPO_ROOT/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell" \
    "$HOME/.cache/puppeteer/chrome-headless-shell/"*/chrome-headless-shell-linux64/chrome-headless-shell \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Chromium.app/Contents/MacOS/Chromium" \
    "/opt/google/chrome/chrome" \
    "/usr/bin/chromium" \
    "/usr/bin/chromium-browser" \
    "/usr/bin/google-chrome" \
    "/usr/local/bin/chrome" \
    "/usr/local/bin/chrome-headless-shell"
  do
    for match in $candidate; do
      if [ -x "$match" ]; then
        echo "$match"; return
      fi
    done
  done
  return 1
}

CHROME_BIN="$(find_chrome || true)"
if [ -n "$CHROME_BIN" ]; then
  ok "Chrome/Chromium found: $CHROME_BIN"
else
  warn "Chrome/Chromium not found. HyperFrames renders need Chromium (sudo apt-get install chromium / brew install --cask chromium, or set HYPERFRAMES_BROWSER_PATH)."
fi

# --- 4. HyperFrames CLI -----------------------------------------------------
if command -v hyperframes >/dev/null 2>&1; then
  ok "HyperFrames CLI installed globally: $(command -v hyperframes)"
else
  ok "HyperFrames CLI will run via generator/hf.sh (npx hyperframes@0.8.186)"
fi

# --- 5. Build mcp/ ----------------------------------------------------------
say "Building Motion Master MCP/HTTP server (mcp/)"
if [ "$SKIP_INSTALL" -eq 0 ] && [ ! -d "$MCP_DIR/node_modules" ]; then
  (cd "$MCP_DIR" && (npm ci --no-audit --no-fund || npm install --no-audit --no-fund))
fi
(cd "$MCP_DIR" && npm run build)

if [ ! -f "$MCP_DIR/dist/index.js" ] || [ ! -f "$MCP_DIR/dist/stdio.js" ]; then
  fail "Build succeeded but expected entrypoints (mcp/dist/index.js, mcp/dist/stdio.js) are missing."
  exit 1
fi
ok "Built mcp/dist/index.js (HTTP + /mcp + /api/v1) and mcp/dist/stdio.js (stdio)"

# --- 6. Self-test -----------------------------------------------------------
if [ "$SKIP_TEST" -eq 0 ]; then
  say "Running self-test"
  TEST_PORT=18787
  SERVER_PID=""
  cleanup() {
    if [ -n "${SERVER_PID:-}" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
      kill "$SERVER_PID" 2>/dev/null || true
      wait "$SERVER_PID" 2>/dev/null || true
    fi
  }
  trap cleanup EXIT

  MOTION_MASTER_MCP_HOST=127.0.0.1 \
  MOTION_MASTER_MCP_PORT="$TEST_PORT" \
  MOTION_MASTER_REPO_ROOT="$REPO_ROOT" \
    node "$MCP_DIR/dist/index.js" >/tmp/motion-master-selftest.log 2>&1 &
  SERVER_PID=$!

  HEALTH_JSON=""
  for _ in $(seq 1 25); do
    if HEALTH_JSON="$(node -e "fetch('http://127.0.0.1:${TEST_PORT}/health').then(r=>r.ok?r.text():Promise.reject(r.status)).then(t=>console.log(t)).catch(()=>process.exit(1))" 2>/dev/null)"; then
      break
    fi
    sleep 0.2
  done

  if [ -z "$HEALTH_JSON" ]; then
    fail "MCP/HTTP server failed /health self-test. Log:"
    cat /tmp/motion-master-selftest.log >&2 || true
    exit 1
  fi

  SUMMARY="$(node -e "const d=JSON.parse(process.argv[1]); console.log('name='+(d.name||'motion-master')+' version='+(d.version||'?')+' status='+(d.status||'ok'));" "$HEALTH_JSON" 2>/dev/null || echo "ok")"
  ok "GET /health -> 200 OK ($SUMMARY)"
  cleanup
  trap - EXIT
  rm -f /tmp/motion-master-selftest.log
fi

SKILLS_COUNT="$(find "$REPO_ROOT/plugins/motion-master/skills" -mindepth 1 -maxdepth 1 -type d | wc -l | tr -d ' ')"

# --- 7. Ready-to-paste client configs --------------------------------------
cat <<EOF

===============================================================================
Motion Master is ready ($SKILLS_COUNT skills, 52 MCP tools, /mcp + /api/v1)
===============================================================================

Start the HTTP + MCP server locally:
  MOTION_MASTER_MCP_PORT=$PORT node "$MCP_DIR/dist/index.js"
  # Health check: curl http://127.0.0.1:$PORT/health

Or run the all-in-one Docker container (Node 22 + Chromium + FFmpeg + HyperFrames):
  docker build -t motionmaster "$REPO_ROOT"
  docker run -p $PORT:8787 -v "\$PWD/data:/data" motionmaster

-------------------------------------------------------------------------------
1. Claude Code (stdio MCP + plugin)
-------------------------------------------------------------------------------
claude mcp add motion-master -- node "$MCP_DIR/dist/stdio.js"
# Or load the plugin directly:
# claude --plugin-dir "$REPO_ROOT/plugins/motion-master"

-------------------------------------------------------------------------------
2. Claude Desktop (~/Library/Application Support/Claude/claude_desktop_config.json)
-------------------------------------------------------------------------------
{
  "mcpServers": {
    "motion-master": {
      "command": "node",
      "args": ["$MCP_DIR/dist/stdio.js"],
      "env": {
        "MOTION_MASTER_REPO_ROOT": "$REPO_ROOT"
      }
    }
  }
}

-------------------------------------------------------------------------------
3. ChatGPT / Codex (~/.codex/config.toml or plugin manifest)
-------------------------------------------------------------------------------
[mcp_servers.motion-master]
command = "node"
args = ["$MCP_DIR/dist/stdio.js"]

[mcp_servers.motion-master.env]
MOTION_MASTER_REPO_ROOT = "$REPO_ROOT"

# Plugin manifest: $REPO_ROOT/plugins/motion-master/.codex-plugin/plugin.json
# Streamable HTTP (for ChatGPT Apps / remote MCP): http://127.0.0.1:$PORT/mcp

-------------------------------------------------------------------------------
4. Cursor (.cursor/mcp.json)
-------------------------------------------------------------------------------
{
  "mcpServers": {
    "motion-master": {
      "command": "node",
      "args": ["$MCP_DIR/dist/stdio.js"],
      "env": {
        "MOTION_MASTER_REPO_ROOT": "$REPO_ROOT"
      }
    }
  }
}

-------------------------------------------------------------------------------
5. Windsurf (~/.codeium/windsurf/mcp_config.json)
-------------------------------------------------------------------------------
{
  "mcpServers": {
    "motion-master": {
      "command": "node",
      "args": ["$MCP_DIR/dist/stdio.js"],
      "env": {
        "MOTION_MASTER_REPO_ROOT": "$REPO_ROOT"
      }
    }
  }
}

-------------------------------------------------------------------------------
6. Gemini / Antigravity (~/.gemini/antigravity/mcp_config.json)
-------------------------------------------------------------------------------
{
  "mcpServers": {
    "motion-master": {
      "command": "node",
      "args": ["$MCP_DIR/dist/stdio.js"],
      "env": {
        "MOTION_MASTER_REPO_ROOT": "$REPO_ROOT"
      }
    }
  }
}

EOF

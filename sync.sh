#!/usr/bin/env bash
# =============================================================================
# Cube4Fun Cross-Device Git Sync Helper (Linux / Google Cloud Shell)
# =============================================================================
set -e

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

ACTION="${1:-status}"

case "$ACTION" in
  pull)
    echo "🔄 Pulling latest changes from origin main..."
    git pull origin main
    echo "✅ Up to date with origin main."
    ;;

  push)
    MSG="${2:-Update project files}"
    echo "📦 Staging changes..."
    git add .
    if git diff --staged --quiet; then
      echo "ℹ️ No changes to commit."
    else
      echo "💾 Committing: $MSG"
      git commit -m "$MSG"
    fi
    echo "🚀 Pushing to origin main..."
    git push origin main
    echo "✅ Successfully synced to GitHub!"
    ;;

  status)
    echo "📍 Working directory: $REPO_DIR"
    echo "🌿 Branch: $(git rev-parse --abbrev-ref HEAD)"
    git status -s
    echo ""
    echo "Recent commits:"
    git log -n 3 --oneline
    ;;

  sync)
    MSG="${2:-Auto-sync project changes}"
    echo "🔄 Pulling latest changes from origin main..."
    git pull origin main
    echo "📦 Staging changes..."
    git add .
    if git diff --staged --quiet; then
      echo "ℹ️ No changes to commit."
    else
      echo "💾 Committing: $MSG"
      git commit -m "$MSG"
      echo "🚀 Pushing to origin main..."
      git push origin main
      echo "✅ Successfully synced to GitHub!"
    fi
    ;;

  check)
    echo "🔍 Checking environment readiness..."
    NAME=$(git config user.name || true)
    EMAIL=$(git config user.email || true)
    if [ -n "$NAME" ] && [ -n "$EMAIL" ]; then
      echo "✅ Git Author: $NAME <$EMAIL>"
    else
      echo "⚠️ Git Author: Not configured"
    fi

    if git ls-remote --exit-code origin HEAD >/dev/null 2>&1; then
      echo "✅ Git Remote: Connected to $(git remote get-url origin)"
    else
      echo "⚠️ Git Remote: Could not reach origin"
    fi

    if command -v gh >/dev/null 2>&1; then
      echo "✅ GitHub CLI: $(gh --version | head -n 1)"
    else
      echo "⚠️ GitHub CLI: Not installed"
    fi

    if command -v git-lfs >/dev/null 2>&1; then
      echo "✅ Git LFS: $(git-lfs version | head -n 1)"
    else
      echo "⚠️ Git LFS: Not installed"
    fi

    if command -v python3 >/dev/null 2>&1; then
      echo "✅ Python 3: $(python3 --version)"
    else
      echo "❌ Python 3: Not installed"
    fi

    if command -v node >/dev/null 2>&1; then
      echo "✅ Node.js: $(node --version)"
    else
      echo "❌ Node.js: Not installed"
    fi

    if command -v garcon-url-handler >/dev/null 2>&1; then
      echo "✅ ChromeOS Browser Bridge: /usr/bin/garcon-url-handler"
    fi

    if command -v cloudshell >/dev/null 2>&1; then
      echo "✅ Cloud Shell CLI: Available"
    fi
    ;;

  verify)
    CHECK_URL="${2:-}"
    if [ -n "$CHECK_URL" ]; then
      node "$REPO_DIR/verify-site.mjs" --http-check="$CHECK_URL"
    else
      node "$REPO_DIR/verify-site.mjs"
    fi
    ;;

  serve)
    PORT="${2:-8080}"
    echo "🌐 Starting web server on http://localhost:$PORT..."
    echo "Press Ctrl+C to stop."
    python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$REPO_DIR"
    ;;

  stop-serve)
    PORT="${2:-8080}"
    PID_FILE="/tmp/cube4fun-http-${PORT}.pid"
    if [ -f "$PID_FILE" ]; then
      PID="$(cat "$PID_FILE" 2>/dev/null || true)"
      if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null; then
        kill "$PID" 2>/dev/null || true
        echo "🛑 Stopped background web server on port $PORT (PID $PID)."
      fi
      rm -f "$PID_FILE"
    else
      echo "ℹ️ No tracked background web server on port $PORT."
    fi
    ;;

  open-chrome)
    PAGE="${2:-games.html}"
    PORT="${3:-8080}"
    PAGE="${PAGE#/}"
    URL="http://localhost:${PORT}/${PAGE}"
    LOCAL_CHECK="http://127.0.0.1:${PORT}/${PAGE}"
    PID_FILE="/tmp/cube4fun-http-${PORT}.pid"
    LOG_FILE="/tmp/cube4fun-http-${PORT}.log"

    if ! curl -fsS --max-time 2 "$LOCAL_CHECK" >/dev/null 2>&1; then
      echo "🌐 Starting background web server on http://localhost:${PORT}..."
      if command -v setsid >/dev/null 2>&1; then
        setsid python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$REPO_DIR" >"$LOG_FILE" 2>&1 </dev/null &
      else
        nohup python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$REPO_DIR" >"$LOG_FILE" 2>&1 </dev/null &
      fi
      SERVER_PID=$!
      echo "$SERVER_PID" >"$PID_FILE"
      READY=0
      for _ in $(seq 1 25); do
        if curl -fsS --max-time 1 "$LOCAL_CHECK" >/dev/null 2>&1; then
          READY=1
          break
        fi
        sleep 0.2
      done
      if [ "$READY" -ne 1 ]; then
        echo "❌ Local preview server failed to start on port ${PORT}. See ${LOG_FILE}"
        exit 1
      fi
      echo "✅ Background web server live at http://localhost:${PORT} (PID ${SERVER_PID})."
    else
      echo "✅ Reusing running web server at http://localhost:${PORT}."
    fi

    if [ "${NO_OPEN:-0}" != "1" ]; then
      if command -v garcon-url-handler >/dev/null 2>&1; then
        echo "🚀 Opening ${URL} in Chromebook built-in Chrome..."
        garcon-url-handler "$URL"
      elif command -v xdg-open >/dev/null 2>&1; then
        echo "🚀 Opening ${URL} in default browser..."
        xdg-open "$URL"
      else
        echo "ℹ️ Browser launcher not found. Open ${URL} manually."
      fi
    fi
    ;;

  preview)
    PAGE="${2:-games.html}"
    PORT="${3:-8080}"
    PAGE="${PAGE#/}"
    "$REPO_DIR/sync.sh" open-chrome "$PAGE" "$PORT"
    node "$REPO_DIR/verify-site.mjs" --http-check="http://127.0.0.1:${PORT}/${PAGE}"
    ;;

  open)
    echo "💻 Opening Cloud Shell workspace at $REPO_DIR..."
    cloudshell workspace "$REPO_DIR"
    ;;

  *)
    echo "Usage: ./sync.sh [pull | push \"commit message\" | sync \"commit message\" | status | check | verify [url] | preview [page] [port] | open-chrome [page] [port] | serve [port] | stop-serve [port] | open]"
    exit 1
    ;;
esac

#!/usr/bin/env bash
# =============================================================================
# Cube4Fun Chromebook Linux (Crostini / Debian) Full Bootstrap Script
# Reinstalls everything from a fresh Chromebook Linux environment:
#   - git, git-lfs, nodejs, python3, curl, wget, desktop-file-utils
#   - GitHub CLI (gh) from GitHub's official APT repository
#   - Git identity (simonhua) & Git LFS setup
#   - GitHub auth + clone/sync of colehua/cube4fun into ~/cube4fun
#   - Default Option 2 verification: zero Linux Chrome; runs ./sync.sh verify
#     and previews in Chromebook's built-in Chrome via /usr/bin/garcon-url-handler
#   - Optional Option 1 (--with-chrome-mcp): installs npm + headless Linux
#     chromium in Crostini for local page tests
#
# Usage:
#   ./setup-chromebook.sh                    # Default (Option 2: built-in Chrome)
#   ./setup-chromebook.sh --with-chrome-mcp  # Optional (Option 1: headless Chrome DevTools MCP)
# =============================================================================
set -euo pipefail

WITH_CHROME_MCP="${WITH_CHROME_MCP:-0}"
for arg in "$@"; do
  case "$arg" in
    --with-chrome-mcp)
      WITH_CHROME_MCP=1
      ;;
    -h|--help)
      echo "Usage: $0 [--with-chrome-mcp]"
      echo "  (default)          Zero Linux Chrome; verifies via ./sync.sh verify + built-in Chromebook Chrome preview."
      echo "  --with-chrome-mcp  Also installs npm + headless chromium in Crostini for local page tests."
      exit 0
      ;;
    *)
      echo "Unknown option: $arg (use --help)" >&2
      exit 1
      ;;
  esac
done

GIT_NAME="${GIT_NAME:-simonhua}"
GIT_EMAIL="${GIT_EMAIL:-simon.hua@ubc.ca}"
REPO_SLUG="${REPO_SLUG:-colehua/cube4fun}"
REPO_DIR="${REPO_DIR:-$HOME/cube4fun}"

echo "==> [1/5] Installing base packages (git, git-lfs, nodejs, python3, curl, wget)..."
sudo apt-get update
sudo apt-get install -y \
  ca-certificates \
  curl \
  desktop-file-utils \
  git \
  git-lfs \
  nodejs \
  python3 \
  wget

echo "==> [2/5] Installing GitHub CLI (gh) from official APT repository..."
sudo install -d -m 0755 /etc/apt/keyrings
tmp_keyring="$(mktemp)"
wget -nv -O "$tmp_keyring" https://cli.github.com/packages/githubcli-archive-keyring.gpg
sudo install -m 0644 "$tmp_keyring" /etc/apt/keyrings/githubcli-archive-keyring.gpg
rm -f "$tmp_keyring"

arch="$(dpkg --print-architecture)"
echo "deb [arch=${arch} signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
  | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null

sudo apt-get update
sudo apt-get install -y gh

echo "==> [3/5] Configuring Git author identity and Git LFS..."
git config --global user.name "$GIT_NAME"
git config --global user.email "$GIT_EMAIL"
git config --global init.defaultBranch main
git lfs install

echo "==> [4/5] Checking GitHub CLI authentication..."
if ! gh auth status >/dev/null 2>&1; then
  echo "Please sign in to GitHub in your browser:"
  gh auth login --hostname github.com --git-protocol https --web
fi
gh auth setup-git

echo "==> [5/5] Cloning or syncing ${REPO_SLUG} in ${REPO_DIR}..."
if [ -d "$REPO_DIR/.git" ]; then
  git -C "$REPO_DIR" pull origin main
else
  mkdir -p "$(dirname "$REPO_DIR")"
  gh repo clone "$REPO_SLUG" "$REPO_DIR"
fi
git -C "$REPO_DIR" lfs pull || true

if [ "$WITH_CHROME_MCP" = "1" ]; then
  echo "==> [Optional] Installing npm + headless Chromium..."
  sudo apt-get install -y npm chromium
  CHROMIUM_BIN="$(command -v chromium || command -v chromium-browser || echo /usr/bin/chromium)"
  echo "✅ Installed headless Chromium (${CHROMIUM_BIN})."
fi

echo ""
echo "=== Verification ==="
"$REPO_DIR/sync.sh" check
"$REPO_DIR/sync.sh" verify
echo ""
echo "✅ Chromebook Linux setup complete!"
echo "Next steps:"
echo "  1. Start working in cube4fun:  cd $REPO_DIR"
echo "  2. Option 2 (default, built-in Chromebook Chrome): ./sync.sh preview games.html"
if [ "$WITH_CHROME_MCP" != "1" ]; then
  echo "  3. Optional Option 1 (full headless Chrome DevTools MCP): ./setup-chromebook.sh --with-chrome-mcp"
fi

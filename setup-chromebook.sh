#!/usr/bin/env bash
# =============================================================================
# Cube4Fun Chromebook Linux (Crostini / Debian) Full Bootstrap Script
# Reinstalls everything from a fresh Chromebook Linux environment:
#   - git, git-lfs, nodejs, python3, curl, wget, desktop-file-utils
#   - GitHub CLI (gh) from GitHub's official APT repository
#   - Antigravity CLI (agy) + clean PATH setup + /usr/local/bin/agy symlink
#   - Git identity (simonhua) & Git LFS setup
#   - GitHub auth + clone/sync of colehua/cube4fun into ~/cube4fun
#   - ChromeOS Launcher shortcut (agy.desktop) using built-in ChromeOS Terminal
#   - Default Option 2 verification: zero Linux Chrome; runs ./sync.sh verify
#     and previews in Chromebook's built-in Chrome via /usr/bin/garcon-url-handler
#   - Optional Option 1 (--with-chrome-mcp): installs npm + headless Linux
#     chromium in Crostini and registers chrome-devtools-mcp in agy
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
      echo "  --with-chrome-mcp  Also installs npm + headless chromium in Crostini and registers chrome-devtools-mcp in agy."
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
AGY_START_DIR="${AGY_START_DIR:-$REPO_DIR}"

echo "==> [1/7] Installing base packages (git, git-lfs, nodejs, python3, curl, wget)..."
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

echo "==> [2/7] Installing GitHub CLI (gh) from official APT repository..."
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

echo "==> [3/7] Installing Antigravity CLI (agy) and configuring PATH..."
if [ ! -x "$HOME/.local/bin/agy" ]; then
  curl -fsSL https://antigravity.google/cli/install.sh | bash
fi

ensure_local_bin_path() {
  local rc_file="$1"
  touch "$rc_file"
  if ! grep -Fq '.local/bin' "$rc_file"; then
    cat <<'EOF' >> "$rc_file"

# Added for Antigravity CLI (agy)
case ":$PATH:" in
    *":$HOME/.local/bin:"*) ;;
    *) export PATH="$HOME/.local/bin:$PATH" ;;
esac
EOF
  fi
}

ensure_local_bin_path "$HOME/.bashrc"
ensure_local_bin_path "$HOME/.profile"
export PATH="$HOME/.local/bin:/usr/local/bin:$PATH"

if [ -x "$HOME/.local/bin/agy" ]; then
  sudo ln -sf "$HOME/.local/bin/agy" /usr/local/bin/agy
fi

echo "==> [4/7] Configuring Git author identity and Git LFS..."
git config --global user.name "$GIT_NAME"
git config --global user.email "$GIT_EMAIL"
git config --global init.defaultBranch main
git lfs install

echo "==> [5/7] Checking GitHub CLI authentication..."
if ! gh auth status >/dev/null 2>&1; then
  echo "Please sign in to GitHub in your browser:"
  gh auth login --hostname github.com --git-protocol https --web
fi
gh auth setup-git

echo "==> [6/7] Cloning or syncing ${REPO_SLUG} in ${REPO_DIR}..."
if [ -d "$REPO_DIR/.git" ]; then
  git -C "$REPO_DIR" pull origin main
else
  mkdir -p "$(dirname "$REPO_DIR")"
  gh repo clone "$REPO_SLUG" "$REPO_DIR"
fi
git -C "$REPO_DIR" lfs pull || true

echo "==> [7/7] Creating ChromeOS Launcher shortcut (built-in Terminal)..."
mkdir -p "$HOME/.local/bin" "$HOME/.local/share/applications" "$HOME/.local/share/icons"

python3 - <<'PYEOF'
import os, struct, zlib, math

W, H = 256, 256
rows = []
for y in range(H):
    row = bytearray([0])
    for x in range(W):
        m, r = 16, 48
        dx = max(m + r - x, 0, x - (W - 1 - m - r))
        dy = max(m + r - y, 0, y - (H - 1 - m - r))
        dist = math.hypot(dx, dy)
        if dist > r + 1:
            row.extend((0, 0, 0, 0))
            continue
        alpha = 255 if dist <= r else int(255 * max(0.0, r + 1 - dist))
        t = (x + y) / (W + H)
        bg_r, bg_g, bg_b = int(16 + 22 * t), int(22 + 28 * t), int(50 + 58 * t)
        nx, ny = (x - W / 2) / (W / 2), (y - H / 2) / (H / 2)

        def seg_dist(px, py, ax, ay, bx, by):
            vx, vy = bx - ax, by - ay
            wx, wy = px - ax, py - ay
            c = max(0.0, min(1.0, (wx * vx + wy * vy) / (vx * vx + vy * vy)))
            return math.hypot(px - (ax + c * vx), py - (ay + c * vy))

        d_left = seg_dist(nx, ny, 0.0, -0.48, -0.44, 0.48)
        d_right = seg_dist(nx, ny, 0.0, -0.48, 0.44, 0.48)
        arc_dist = 10.0
        for i in range(40):
            u = -0.27 + 0.54 * (i / 39.0)
            ay = 0.16 - 0.10 * (1.0 - (u / 0.27) ** 2)
            arc_dist = min(arc_dist, math.hypot(nx - u, ny - ay))

        fg_dist = min(d_left, d_right, arc_dist)
        thickness = 0.075
        cr, cg, cb = bg_r, bg_g, bg_b
        if fg_dist < 0.24:
            glow = max(0.0, 1.0 - fg_dist / 0.24) ** 2.2 * 0.45
            cr = min(255, int(cr + glow * 85))
            cg = min(255, int(cg + glow * 175))
            cb = min(255, int(cb + glow * 255))
        if fg_dist < thickness + 0.015:
            gt = (ny + 0.55) / 1.1
            fr, fg, fb = int(120 + 65 * (1 - gt)), int(215 - 50 * gt), 255
            edge = fg_dist - thickness
            mix = 1.0 if edge <= 0 else max(0.0, 1.0 - edge / 0.015)
            cr = int(cr * (1 - mix) + fr * mix)
            cg = int(cg * (1 - mix) + fg * mix)
            cb = int(cb * (1 - mix) + fb * mix)
        row.extend((cr, cg, cb, alpha))
    rows.append(bytes(row))

def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)

ihdr = struct.pack(">IIBBBBB", W, H, 8, 6, 0, 0, 0)
idat = zlib.compress(b"".join(rows), 9)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
out = os.path.expanduser("~/.local/share/icons/agy.png")
with open(out, "wb") as f:
    f.write(png)
PYEOF

cat <<EOF > "$HOME/.local/bin/agy-launcher"
#!/usr/bin/env bash
if [ -f "\$HOME/.profile" ]; then
    . "\$HOME/.profile"
fi
export PATH="\$HOME/.local/bin:/usr/local/bin:\$PATH"
export COLORTERM=truecolor

TARGET_DIR="\${1:-${AGY_START_DIR}}"
cd "\$TARGET_DIR" || cd "\$HOME"

agy
status=\$?
if [ "\$status" -ne 0 ]; then
    echo ""
    echo "agy exited with status \$status."
    exec bash -l
fi
EOF
chmod +x "$HOME/.local/bin/agy-launcher"

cat <<EOF > "$HOME/.local/share/applications/agy.desktop"
[Desktop Entry]
Version=1.0
Type=Application
Name=Antigravity CLI
GenericName=Antigravity AI Agent
Comment=Launch Antigravity CLI (agy) in built-in ChromeOS Terminal
Exec=/usr/bin/garcon-terminal-handler ${HOME}/.local/bin/agy-launcher
Path=${AGY_START_DIR}
Icon=${HOME}/.local/share/icons/agy.png
Terminal=false
StartupNotify=true
Categories=Development;
Keywords=agy;antigravity;ai;cli;terminal;
EOF
chmod +x "$HOME/.local/share/applications/agy.desktop"
update-desktop-database "$HOME/.local/share/applications" || true
if [ -d /usr/share/applications ]; then
  sudo touch /usr/share/applications/.garcon_trigger || true
fi

if [ "$WITH_CHROME_MCP" = "1" ]; then
  echo "==> [Optional] Installing npm + headless Chromium & registering chrome-devtools-mcp in agy..."
  sudo apt-get install -y npm chromium
  CHROMIUM_BIN="$(command -v chromium || command -v chromium-browser || echo /usr/bin/chromium)"
  agy mcp add chrome-devtools -- npx -y chrome-devtools-mcp@latest --headless "--executablePath=${CHROMIUM_BIN}" --chromeArg=--no-sandbox
  echo "✅ Registered chrome-devtools MCP server (headless ${CHROMIUM_BIN})."
fi

echo ""
echo "=== Verification ==="
"$REPO_DIR/sync.sh" check
"$REPO_DIR/sync.sh" verify
echo "agy: $(agy --version)"
agy mcp list || true
echo ""
echo "✅ Chromebook Linux setup complete!"
echo "Next steps:"
echo "  1. Open ChromeOS Launcher -> Linux apps -> right-click 'Antigravity CLI' -> Pin to shelf."
echo "  2. Start working in cube4fun:  cd $REPO_DIR && agy"
echo "  3. Inside agy, run /config -> Tool Permission -> Always Proceed (or launch with agy --dangerously-skip-permissions)."
echo "  4. Option 2 (default, built-in Chromebook Chrome): ./sync.sh preview games.html"
if [ "$WITH_CHROME_MCP" != "1" ]; then
  echo "  5. Optional Option 1 (full headless Chrome DevTools MCP): ./setup-chromebook.sh --with-chrome-mcp"
fi

#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# Ensure non-interactive shells source PATH/env exports in ~/.bashrc.
if [ -f "$HOME/.bashrc" ]; then
  sed -i '/case \$- in/,/esac/d' "$HOME/.bashrc" 2>/dev/null || true
fi

# Install Node.js dependencies if a manifest is present.
if [ -f "package.json" ]; then
  if [ -f "pnpm-lock.yaml" ] && command -v pnpm >/dev/null 2>&1; then
    pnpm install --frozen-lockfile
  elif [ -f "package-lock.json" ]; then
    npm ci --no-audit --no-fund
  else
    npm install --no-audit --no-fund
  fi
fi

# Install Python dependencies into .venv if a manifest is present.
if [ -f "pyproject.toml" ] || [ -f "requirements.txt" ]; then
  if [ ! -d ".venv" ]; then
    python3 -m venv .venv
  fi
  .venv/bin/python -m pip install --upgrade --quiet pip
  if [ -f "requirements.txt" ]; then
    .venv/bin/pip install --quiet -r requirements.txt
  elif [ -f "pyproject.toml" ]; then
    .venv/bin/pip install --quiet -e .
  fi
fi

echo "dnd-ai environment ready (node $(node -v), python $(python3 --version | awk '{print $2}'))"

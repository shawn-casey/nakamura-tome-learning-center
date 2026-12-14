#!/bin/zsh -l
# Double-click to start the Nakamura-Tome Learning Center at http://localhost:5173
# Close this window (or press Ctrl+C) to stop it.

cd "$(dirname "$0")" || exit 1

# Find Node/npm whether it came from Homebrew, nvm or the nodejs.org installer
for d in /opt/homebrew/bin /usr/local/bin "$HOME/.homebrew/bin"; do
  [ -x "$d/npm" ] && export PATH="$d:$PATH"
done
[ -s "$HOME/.nvm/nvm.sh" ] && source "$HOME/.nvm/nvm.sh"

if ! command -v npm >/dev/null 2>&1; then
  echo ""
  echo "Node.js isn't installed on this Mac."
  echo "Install the LTS version from https://nodejs.org, then double-click this file again."
  echo "In the meantime, open 'Learning Center (offline).html' in this folder."
  echo ""
  read -k1 "?Press any key to close."
  exit 1
fi

echo "Node $(node -v)"
if [ ! -d node_modules ]; then
  echo "First run: installing dependencies (about a minute)..."
  if ! npm install; then
    read -k1 "?Install failed (see above). Press any key to close."
    exit 1
  fi
fi

echo ""
echo "Starting the Learning Center at http://localhost:5173"
echo "Leave this window open while you use it. Close it to stop."
echo ""
npm run dev -- --open --port 5173

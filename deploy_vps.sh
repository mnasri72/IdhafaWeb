#!/bin/bash
# Run this script on VPS: ssh root@57.129.112.58
cd /var/www/idhafa/idhafa

# Fix git auth - use SSH instead of HTTPS
git remote set-url origin git@github.com:mnasri72/IdhafaWeb.git 2>/dev/null || true

# Stash and pull
git stash
git pull origin last

# Build client
cd client
npm install
npm run build

# Restart server
cd ../server
npm install
pm2 restart all

echo "=== DEPLOYMENT COMPLETE ==="
pm2 status

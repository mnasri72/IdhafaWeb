#!/bin/bash
# Deployment script for Idhafa VPS
set -e

echo "=== IDHAFA VPS DEPLOYMENT ==="
echo ""

echo "1. Stashing local changes on VPS..."
cd /var/www/idhafa/idhafa
git stash 2>/dev/null || true

echo "2. Pulling latest from origin/last..."
git pull origin last

echo "3. Installing server dependencies..."
cd server
npm install --production 2>&1 | tail -3

echo "4. Building client..."
cd ../client
npm install 2>&1 | tail -3
npm run build 2>&1 | tail -5

echo "5. Restarting server with PM2..."
cd ../server
pm2 restart all 2>/dev/null || pm2 start src/server.js --name idhafa-server

echo ""
echo "=== DEPLOYMENT COMPLETE ==="
pm2 status

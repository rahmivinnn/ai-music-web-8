#!/bin/bash

# Deploy script untuk Fly.io dengan optimasi performa
set -e

echo "🚀 Starting deployment to Fly.io..."

# Check if flyctl is installed
if ! command -v flyctl &> /dev/null; then
    echo "❌ flyctl is not installed. Please install it first:"
    echo "   curl -L https://fly.io/install.sh | sh"
    exit 1
fi

# Check if user is logged in
if ! flyctl auth whoami &> /dev/null; then
    echo "❌ Please login to Fly.io first:"
    echo "   flyctl auth login"
    exit 1
fi

echo "📦 Building optimized production bundle..."
npm run build

echo "🔍 Checking build output..."
if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist directory not found"
    exit 1
fi

echo "📊 Build size analysis:"
du -sh dist/

echo "🛠️ Deploying to Fly.io..."
flyctl deploy --strategy rolling

echo "🌐 Setting up custom domain (optional)..."
read -p "Do you want to add a custom domain? (y/n): " add_domain
if [ "$add_domain" = "y" ]; then
    read -p "Enter your domain name: " domain_name
    flyctl certs create "$domain_name"
    echo "✅ Certificate created for $domain_name"
    echo "📝 Please add these DNS records to your domain:"
    echo "   A record: @ -> [Fly.io IP]"
    echo "   AAAA record: @ -> [Fly.io IPv6]"
    flyctl ips list
fi

echo "🎯 Getting app info..."
flyctl info

echo "📈 Checking app status..."
flyctl status

echo "📋 Recent logs:"
flyctl logs --lines 50

echo "✅ Deployment completed successfully!"
echo "🌍 Your app is available at: https://$(flyctl info --json | jq -r '.Hostname')"

# Performance tips
echo ""
echo "🔥 Performance Tips:"
echo "1. Enable CDN: flyctl extensions create --type cdn"
echo "2. Add more regions: flyctl regions add lax syd"  
echo "3. Scale up: flyctl scale count 2"
echo "4. Monitor: flyctl dashboard"

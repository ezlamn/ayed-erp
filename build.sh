#!/bin/bash
# Build script for Render deployment
# 1. Install frontend dependencies and build React app
echo "📦 Building frontend..."
npm install
npm run build

# 2. Install server dependencies
echo "📦 Installing server dependencies..."
cd server
npm install
echo "✅ Build complete!"

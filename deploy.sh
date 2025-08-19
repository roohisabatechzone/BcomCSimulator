#!/bin/bash

# C/C++ Simulator Deployment Script
echo "🚀 C/C++ Simulator Deployment Script"
echo "====================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
cd backend
npm install
cd ..

echo "✅ Dependencies installed"

# Choose deployment platform
echo ""
echo "🌐 Choose your deployment platform:"
echo "1. Vercel (Recommended - Free)"
echo "2. Netlify (Free)"
echo "3. Railway (Free tier available)"
echo "4. Heroku (Paid)"
echo "5. DigitalOcean App Platform (Paid)"
echo "6. Local testing only"
echo ""

read -p "Enter your choice (1-6): " choice

case $choice in
    1)
        echo "🚀 Deploying to Vercel..."
        if ! command -v vercel &> /dev/null; then
            echo "📦 Installing Vercel CLI..."
            npm install -g vercel
        fi
        vercel
        ;;
    2)
        echo "🚀 Deploying to Netlify..."
        if ! command -v netlify &> /dev/null; then
            echo "📦 Installing Netlify CLI..."
            npm install -g netlify-cli
        fi
        netlify deploy --prod
        ;;
    3)
        echo "🚀 Deploying to Railway..."
        echo "Please connect your GitHub repository to Railway:"
        echo "1. Go to https://railway.app"
        echo "2. Connect your GitHub account"
        echo "3. Select this repository"
        echo "4. Railway will auto-deploy"
        ;;
    4)
        echo "🚀 Deploying to Heroku..."
        if ! command -v heroku &> /dev/null; then
            echo "📦 Installing Heroku CLI..."
            echo "Please install Heroku CLI from: https://devcenter.heroku.com/articles/heroku-cli"
            exit 1
        fi
        heroku create
        git add .
        git commit -m "Deploy to Heroku"
        git push heroku main
        ;;
    5)
        echo "🚀 Deploying to DigitalOcean App Platform..."
        echo "Please deploy manually:"
        echo "1. Go to https://cloud.digitalocean.com/apps"
        echo "2. Connect your GitHub repository"
        echo "3. Select Node.js environment"
        echo "4. Set build command: npm install"
        echo "5. Set run command: npm start"
        ;;
    6)
        echo "🧪 Starting local server..."
        cd backend
        npm start
        ;;
    *)
        echo "❌ Invalid choice. Please run the script again."
        exit 1
        ;;
esac

echo ""
echo "✅ Deployment process completed!"
echo ""
echo "📋 Next steps:"
echo "1. Test your deployed application"
echo "2. Set up a custom domain (optional)"
echo "3. Configure SSL certificate"
echo "4. Set up monitoring and logging"
echo ""
echo "🎉 Your C/C++ Simulator is now live!"

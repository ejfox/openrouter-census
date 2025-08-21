#!/bin/bash

# OpenRouter Census Scraper Runner
# Run this script to start scraping - it handles stop/resume automatically

echo "🚀 OpenRouter Census Scraper"
echo "Press Ctrl+C to stop and save progress"
echo "Run this script again to resume from where you left off"
echo ""

# Copy .env.example to .env if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo "Edit .env to add your OPENROUTER_API_KEY if needed"
    echo ""
fi

# Create artifacts directory
mkdir -p artifacts

# Run the scraper
node scrape.js
#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import { ChartGenerator } from './chart-generator.js';
import { ModelDataProcessor } from './data-processor.js';

/**
 * Generate a complete HTML dashboard with all charts
 * Serves with: npx http-server analysis/
 */

export class DashboardGenerator {
  constructor() {
    this.generator = new ChartGenerator();
  }

  async generateDashboard(datasets, outputPath = 'analysis/dashboard.html') {
    console.log('📊 Generating dashboard with all charts...');
    
    const charts = await this.generator.generateAllCharts(datasets);
    
    const dashboard = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OpenRouter Model Census Dashboard</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
            background: #f8f9fa;
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
            padding: 40px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        
        .header h1 {
            color: #2c3e50;
            margin: 0;
            font-size: 2.5rem;
            font-weight: 700;
        }
        
        .header p {
            color: #7f8c8d;
            margin: 10px 0 0 0;
            font-size: 1.2rem;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .stat-card {
            background: white;
            padding: 25px;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            text-align: center;
        }
        
        .stat-number {
            font-size: 2.5rem;
            font-weight: 700;
            color: #3498db;
            margin: 0;
        }
        
        .stat-label {
            color: #7f8c8d;
            font-size: 0.9rem;
            margin: 5px 0 0 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .chart-container {
            background: white;
            margin-bottom: 40px;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        
        .chart-container svg {
            display: block;
            width: 100%;
            height: auto;
        }
        
        .chart-title {
            padding: 25px 25px 0 25px;
            margin: 0;
            color: #2c3e50;
            font-size: 1.5rem;
            font-weight: 600;
        }
        
        .chart-subtitle {
            padding: 5px 25px 20px 25px;
            margin: 0;
            color: #7f8c8d;
            font-size: 1rem;
        }
        
        .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
        }
        
        .grid-3 {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 30px;
        }
        
        @media (max-width: 768px) {
            .grid-2, .grid-3 {
                grid-template-columns: 1fr;
            }
            
            body {
                padding: 10px;
            }
        }
        
        .footer {
            text-align: center;
            margin-top: 60px;
            padding: 30px;
            color: #7f8c8d;
            border-top: 1px solid #ecf0f1;
        }
        
        .refresh-note {
            background: #e3f2fd;
            border-left: 4px solid #2196f3;
            padding: 15px;
            margin: 20px 0;
            border-radius: 0 8px 8px 0;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🤖 OpenRouter Model Census</h1>
        <p>Complete analysis of ${datasets.basic_stats.total_models} AI models across ${datasets.basic_stats.unique_providers} providers</p>
        <div class="refresh-note">
            <strong>📊 Live Dashboard:</strong> Run <code>node scrape.js && node analysis/dashboard-generator.js && npx http-server analysis/</code> to update data
        </div>
    </div>

    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-number">${datasets.basic_stats.total_models}</div>
            <div class="stat-label">Total Models</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${datasets.basic_stats.unique_providers}</div>
            <div class="stat-label">Providers</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${Math.round(datasets.basic_stats.avg_context_length / 1000)}K</div>
            <div class="stat-label">Avg Context Length</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">$${(datasets.basic_stats.avg_prompt_price * 1000000).toFixed(2)}</div>
            <div class="stat-label">Avg Price per 1M tokens</div>
        </div>
    </div>

    <!-- Price Analysis -->
    <div class="chart-container">
        ${charts.price_histogram}
    </div>

    <div class="grid-2">
        <div class="chart-container">
            ${charts.price_vs_context}
        </div>
        <div class="chart-container">
            ${charts.provider_market_share}
        </div>
    </div>

    <!-- Context and Features -->
    <div class="grid-2">
        <div class="chart-container">
            ${charts.context_distribution}
        </div>
        <div class="chart-container">
            ${charts.modality_distribution}
        </div>
    </div>

    <!-- Feature Analysis -->
    <div class="chart-container">
        ${charts.feature_support}
    </div>

    <!-- Time Series and Comparisons -->
    <div class="chart-container">
        ${charts.release_timeline}
    </div>

    <div class="grid-2">
        <div class="chart-container">
            ${charts.cheapest_models}
        </div>
        <div class="chart-container">
            ${charts.provider_comparison}
        </div>
    </div>

    <!-- Price Comparison -->
    <div class="chart-container">
        ${charts.price_comparison}
    </div>

    <div class="footer">
        <p>Generated on ${new Date().toLocaleString()} | Data from OpenRouter API</p>
        <p>Charts powered by Observable Plot | Analysis by OpenRouter Census</p>
    </div>
</body>
</html>`;

    await fs.writeFile(outputPath, dashboard);
    console.log(`✅ Dashboard generated: ${outputPath}`);
    
    // Also create an index.html for easy serving
    await fs.writeFile('analysis/index.html', dashboard);
    console.log('✅ Created analysis/index.html for http-server');
    
    return outputPath;
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const modelsFile = process.argv[2] || 'artifacts/2025-08-21/models.jsonl';
  
  console.log('🔄 Processing OpenRouter model data...');
  const processor = new ModelDataProcessor(modelsFile);
  await processor.loadData();
  const datasets = await processor.exportAnalysisData();
  
  console.log('🎨 Generating interactive dashboard...');
  const dashboard = new DashboardGenerator();
  await dashboard.generateDashboard(datasets);
  
  console.log('\n🚀 Ready to serve!');
  console.log('Run: npx http-server analysis/');
  console.log('Then visit: http://localhost:8080');
}
#!/usr/bin/env node

import fs from 'fs/promises';
import * as Plot from '@observablehq/plot';
import { JSDOM } from 'jsdom';
import { ModelDataProcessor } from './analysis/data-processor.js';

// Set up JSDOM for Observable Plot
const jsdom = new JSDOM(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>`);
global.document = jsdom.window.document;
global.window = jsdom.window;

async function generateSimpleDashboard() {
  console.log('🔄 Processing model data...');
  
  // Load and process data
  const processor = new ModelDataProcessor('artifacts/2025-08-21/models.jsonl');
  await processor.loadData();
  const datasets = await processor.exportAnalysisData();
  
  console.log('📊 Generating charts...');
  
  // Filter valid pricing data first
  const validPriceData = datasets.price_analysis.filter(d => 
    d.prompt_price_per_million > 0 && d.prompt_price_per_million < 1000
  );
  
  console.log(`Using ${validPriceData.length} models with valid pricing`);

  // Chart 1: Fixed Price Distribution (log scale)
  const priceChart = Plot.plot({
    title: "Model Pricing Distribution (Fixed)",
    subtitle: `${validPriceData.length} models with valid pricing data`,
    width: 800,
    height: 400,
    x: { 
      label: "Price per 1M tokens ($)", 
      type: "log",
      domain: [0.01, 100],
      grid: true
    },
    y: { label: "Number of models" },
    marks: [
      Plot.rectY(validPriceData, 
        Plot.binX({ y: "count" }, { 
          x: "prompt_price_per_million", 
          fill: "#4285f4",
          thresholds: 15
        })
      ),
      Plot.ruleY([0])
    ],
    document: jsdom.window.document
  });

  // Chart 2: Provider Bar Chart (Better readable)
  const providerChart = Plot.plot({
    title: "🏢 AI Model Market Leaders",
    subtitle: "OpenAI dominates, but competition is fierce",
    width: 900,
    height: 600,
    marginLeft: 120,
    x: { label: "Number of models" },
    y: { 
      label: "Provider",
      domain: datasets.provider_analysis.slice(0, 12).map(d => d.provider)
    },
    color: { legend: false },
    marks: [
      Plot.barX(datasets.provider_analysis.slice(0, 12), {
        y: "provider",
        x: "model_count",
        fill: "provider",
        sort: { y: "x", reverse: true },
        title: d => `🏢 ${d.provider}\n📊 ${d.model_count} models offered\n💰 Avg Price: $${d.avg_prompt_price ? (d.avg_prompt_price * 1000000).toFixed(2) : 'N/A'}/1M\n📏 Max Context: ${d.max_context_length ? Math.round(d.max_context_length / 1000) + 'K' : 'N/A'} tokens\n🎨 Modalities: ${d.modalities || 'N/A'} types\n🔥 Multimodal: ${d.has_multimodal ? 'Yes' : 'No'}`
      }),
      Plot.textX(datasets.provider_analysis.slice(0, 12), {
        y: "provider",
        x: "model_count",
        text: d => `${d.model_count} models`,
        textAnchor: "start",
        dx: 8,
        fontSize: 12,
        fontWeight: "bold"
      }),
      Plot.ruleX([0])
    ],
    document: jsdom.window.document
  });

  // Chart 3: Top 15 Cheapest Models (More readable)
  const cheapestChart = Plot.plot({
    title: "💰 Most Affordable AI Models",
    subtitle: "Chinese models dominate the budget category",
    width: 1000,
    height: 700,
    marginLeft: 200,
    x: { label: "Price per 1M tokens ($)" },
    y: { 
      label: "Model",
      domain: validPriceData.slice(0, 15).map(d => 
        d.name.length > 30 ? d.name.slice(0, 30) + '...' : d.name
      )
    },
    marks: [
      Plot.barX(validPriceData.slice(0, 15), {
        y: d => d.name.length > 30 ? d.name.slice(0, 30) + '...' : d.name,
        x: "prompt_price_per_million",
        fill: "provider",
        sort: { y: "x" },
        title: d => `💰 ${d.name}\n🏢 Provider: ${d.provider}\n💵 Prompt: $${d.prompt_price_per_million.toFixed(3)}/1M tokens\n💸 Completion: $${d.completion_price_per_million.toFixed(3)}/1M tokens\n📏 Context: ${d.context_length?.toLocaleString() || 'N/A'} tokens\n⚡ Efficiency Score: ${d.context_length && d.prompt_price_per_million ? Math.round((d.context_length / 1000) / d.prompt_price_per_million) : 'N/A'} (context/price)`
      }),
      Plot.textX(validPriceData.slice(0, 15), {
        y: d => d.name.length > 30 ? d.name.slice(0, 30) + '...' : d.name,
        x: "prompt_price_per_million",
        text: d => `$${d.prompt_price_per_million.toFixed(3)}`,
        textAnchor: "start",
        dx: 8,
        fontSize: 12,
        fontWeight: "bold"
      }),
      Plot.ruleX([0])
    ],
    document: jsdom.window.document
  });

  // Chart 4: Context Length Distribution (Fixed)
  const contextChart = Plot.plot({
    title: "Models by Context Length",
    width: 700,
    height: 400,
    x: { 
      label: "Context Length Category",
      domain: ["Short (<8K)", "Medium (8K-32K)", "Long (32K-128K)", "Very Long (128K-512K)", "Ultra Long (512K+)"]
    },
    y: { label: "Number of models" },
    color: { 
      range: ["#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#feca57"]
    },
    marks: [
      Plot.barY(datasets.context_analysis, 
        Plot.groupX({ y: "count" }, { 
          x: "context_category", 
          fill: "context_category" 
        })
      ),
      Plot.textY(datasets.context_analysis,
        Plot.groupX({ y: "count" }, {
          x: "context_category",
          text: "count",
          textAnchor: "middle",
          dy: -5
        })
      ),
      Plot.ruleY([0])
    ],
    document: jsdom.window.document
  });

  // Chart 5: Price vs Context Scatter (Better)
  const priceContextChart = Plot.plot({
    title: "🔍 The Context-Price Paradox",
    subtitle: "Surprising: Longer context doesn't always mean higher prices",
    width: 900,
    height: 600,
    marginLeft: 80,
    marginBottom: 60,
    x: { 
      label: "Context Length (tokens)", 
      type: "log",
      grid: true,
      tickFormat: d => `${d >= 1000 ? d/1000 + 'K' : d}`
    },
    y: { 
      label: "Price per 1M tokens ($)", 
      type: "log",
      grid: true
    },
    color: { 
      legend: false  // Remove confusing legend bars
    },
    marks: [
      Plot.dot(validPriceData.filter(d => d.context_length > 0), {
        x: "context_length",
        y: "prompt_price_per_million",
        fill: "provider",
        r: 6,
        fillOpacity: 0.8,
        stroke: "white",
        strokeWidth: 1,
        title: d => `${d.name}\nProvider: ${d.provider}\nPrice: $${d.prompt_price_per_million.toFixed(3)}/1M tokens\nContext: ${d.context_length?.toLocaleString() || 'N/A'} tokens\nRatio: ${d.completion_to_prompt_ratio ? d.completion_to_prompt_ratio.toFixed(1) + 'x completion cost' : 'N/A'}`
      }),
      Plot.frame()
    ],
    document: jsdom.window.document
  });

  // Chart 6: Provider Average Pricing Scatter  
  const providerPriceChart = Plot.plot({
    title: "🎯 Provider Strategy Map",
    subtitle: "Volume vs Premium positioning across providers",
    width: 900,
    height: 600,
    marginLeft: 80,
    marginBottom: 60,
    x: { 
      label: "Number of models offered",
      grid: true
    },
    y: { 
      label: "Average price per 1M tokens ($)",
      type: "log",
      grid: true
    },
    color: { legend: false },
    marks: [
      Plot.dot(datasets.provider_analysis.filter(d => d.avg_prompt_price > 0), {
        x: "model_count",
        y: d => d.avg_prompt_price * 1000000,
        fill: "provider",
        r: d => Math.sqrt(d.model_count) * 3,
        fillOpacity: 0.7,
        stroke: "white",
        strokeWidth: 1,
        title: d => `🏢 ${d.provider}\n📊 Models: ${d.model_count}\n💰 Avg Price: $${(d.avg_prompt_price * 1000000).toFixed(2)}/1M tokens\n📏 Avg Context: ${d.avg_context_length ? Math.round(d.avg_context_length / 1000) + 'K' : 'N/A'} tokens\n🎯 Strategy: ${d.model_count > 20 ? 'High Volume Player' : 'Boutique Provider'}\n🔥 Multimodal: ${d.has_multimodal ? 'Yes' : 'No'}\n🎵 Audio Support: ${d.has_audio ? 'Yes' : 'No'}`
      }),
      Plot.text([{ x: 30, y: 10, text: "High Volume\nLow Price" }], { 
        x: "x", y: "y", text: "text", fill: "#666", fontSize: 14, textAnchor: "middle" 
      }),
      Plot.text([{ x: 5, y: 50, text: "Boutique\nPremium" }], { 
        x: "x", y: "y", text: "text", fill: "#666", fontSize: 14, textAnchor: "middle" 
      }),
      Plot.frame()
    ],
    document: jsdom.window.document
  });

  // Chart 7: Simple Feature Analysis (Fixed)
  const featureChart = Plot.plot({
    title: "🔧 Most Common AI Model Features",
    subtitle: "What capabilities do most models offer?",
    width: 900,
    height: 700,
    marginLeft: 150,
    x: { label: "Percentage of models (%)" },
    y: { 
      label: "Feature",
      domain: datasets.feature_analysis.slice(0, 15).map(d => d.feature)
    },
    marks: [
      Plot.barX(datasets.feature_analysis.slice(0, 15), {
        y: "feature",
        x: "percentage",
        fill: d => d.percentage > 50 ? "#4CAF50" : "#FF9800",
        sort: { y: "x", reverse: true }
      }),
      Plot.textX(datasets.feature_analysis.slice(0, 15), {
        y: "feature",
        x: "percentage",
        text: d => `${d.percentage}%`,
        textAnchor: "start",
        dx: 8,
        fontSize: 12,
        fontWeight: "bold"
      }),
      Plot.ruleX([0])
    ],
    document: jsdom.window.document
  });

  // Generate dashboard HTML
  const dashboard = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OpenRouter Model Census - Quick Dashboard</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: #f8f9fa;
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
            padding: 30px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        
        .header h1 {
            color: #2c3e50;
            margin: 0;
            font-size: 2.5rem;
        }
        
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            text-align: center;
        }
        
        .stat-number {
            font-size: 2rem;
            font-weight: 700;
            color: #3498db;
        }
        
        .chart-container {
            background: white;
            margin-bottom: 30px;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            padding: 20px;
        }
        
        .chart-container svg {
            display: block;
            width: 100%;
        }
        
        .serve-note {
            background: #e8f5e8;
            border-left: 4px solid #4CAF50;
            padding: 15px;
            margin: 20px 0;
            border-radius: 0 8px 8px 0;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🤖 OpenRouter Model Census</h1>
        <p>Analysis of ${datasets.basic_stats.total_models} models from ${datasets.basic_stats.unique_providers} providers</p>
        <div class="serve-note">
            <strong>🚀 Quick Start:</strong> Run <code>npm run full-pipeline</code> for complete analysis
        </div>
    </div>

    <div class="stats">
        <div class="stat-card">
            <div class="stat-number">${datasets.basic_stats.total_models}</div>
            <div>Total Models</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${datasets.basic_stats.unique_providers}</div>
            <div>Providers</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${Math.round(datasets.basic_stats.avg_context_length / 1000)}K</div>
            <div>Avg Context Length</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">$${(datasets.basic_stats.avg_prompt_price * 1000000).toFixed(2)}</div>
            <div>Avg Price per 1M tokens</div>
        </div>
    </div>

    <div class="chart-container">
        ${priceChart.outerHTML}
    </div>

    <div class="chart-container">
        ${cheapestChart.outerHTML}
    </div>

    <div class="chart-container">
        ${providerChart.outerHTML}
    </div>

    <div class="chart-container">
        ${priceContextChart.outerHTML}
    </div>

    <div class="chart-container">
        ${providerPriceChart.outerHTML}
    </div>

    <div class="chart-container">
        ${featureChart.outerHTML}
    </div>

    <div class="chart-container">
        ${contextChart.outerHTML}
    </div>

    <p style="text-align: center; margin-top: 40px; color: #666;">
        Generated on ${new Date().toLocaleString()} | 
        <strong>Serve with:</strong> <code>npx http-server analysis/</code>
    </p>
</body>
</html>`;

  await fs.mkdir('analysis', { recursive: true });
  await fs.writeFile('analysis/index.html', dashboard);
  
  console.log('✅ Dashboard generated: analysis/index.html');
  console.log('🚀 Run: npx http-server analysis/ -o');
}

generateSimpleDashboard().catch(console.error);
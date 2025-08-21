#!/usr/bin/env node

import fs from 'fs/promises';
import * as Plot from '@observablehq/plot';
import { JSDOM } from 'jsdom';
import { ModelDataProcessor } from './analysis/data-processor.js';

// Set up JSDOM for Observable Plot
const jsdom = new JSDOM(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>`);
global.document = jsdom.window.document;
global.window = jsdom.window;

async function generateMegaDashboard() {
  console.log('🔄 Processing model data...');
  
  // Load and process data
  const processor = new ModelDataProcessor('artifacts/2025-08-21/models.jsonl');
  await processor.loadData();
  const datasets = await processor.exportAnalysisData();
  
  console.log('📊 Generating MEGA dashboard with tons of charts...');
  
  // Filter valid price data
  const validPriceData = datasets.price_analysis.filter(d => 
    d.prompt_price_per_million > 0 && d.prompt_price_per_million < 1000
  );
  
  console.log(`Using ${validPriceData.length} models with valid pricing`);

  // 1. Fixed Price Distribution (log scale)
  const priceChart = Plot.plot({
    title: "Model Pricing Distribution (Fixed)",
    subtitle: `${validPriceData.length} models with valid pricing`,
    width: 800,
    height: 400,
    x: { 
      label: "Price per 1M tokens ($)", 
      type: "log",
      domain: [0.1, 100]
    },
    y: { label: "Number of models" },
    marks: [
      Plot.rectY(validPriceData, 
        Plot.binX({ y: "count" }, { 
          x: "prompt_price_per_million", 
          fill: "#4285f4",
          thresholds: 20
        })
      ),
      Plot.ruleY([0])
    ],
    document: jsdom.window.document
  });

  // 2. Top 20 Cheapest Models
  const cheapestChart = Plot.plot({
    title: "Top 20 Cheapest Models",
    subtitle: "Most affordable prompt pricing",
    width: 900,
    height: 600,
    x: { label: "Price per 1M tokens ($)" },
    y: { 
      label: "Model",
      domain: validPriceData.slice(0, 20).map(d => d.name.slice(0, 35) + '...')
    },
    marks: [
      Plot.barX(validPriceData.slice(0, 20), {
        y: d => d.name.slice(0, 35) + '...',
        x: "prompt_price_per_million",
        fill: "provider",
        sort: { y: "x" }
      }),
      Plot.textX(validPriceData.slice(0, 20), {
        y: d => d.name.slice(0, 35) + '...',
        x: "prompt_price_per_million",
        text: d => `$${d.prompt_price_per_million.toFixed(2)}`,
        textAnchor: "start",
        dx: 5,
        fontSize: 10
      })
    ],
    document: jsdom.window.document
  });

  // 3. Price vs Context Length Scatter
  const priceContextChart = Plot.plot({
    title: "Price vs Context Length",
    subtitle: "Does longer context = higher price?",
    width: 800,
    height: 500,
    x: { 
      label: "Context Length (tokens)", 
      type: "log",
      grid: true
    },
    y: { 
      label: "Price per 1M tokens ($)", 
      type: "log",
      grid: true
    },
    color: { legend: true },
    marks: [
      Plot.dot(validPriceData, {
        x: "context_length",
        y: "prompt_price_per_million",
        fill: "provider",
        r: 4,
        fillOpacity: 0.7,
        stroke: "white",
        strokeWidth: 0.5,
        title: d => `${d.name}\n$${d.prompt_price_per_million.toFixed(2)}/1M\nContext: ${d.context_length?.toLocaleString() || 'N/A'}`
      }),
      Plot.frame()
    ],
    document: jsdom.window.document
  });

  // 4. Provider Comparison - Average Pricing
  const providerPriceChart = Plot.plot({
    title: "Average Pricing by Provider",
    subtitle: "Which providers are most/least expensive?",
    width: 800,
    height: 500,
    x: { label: "Average Price per 1M tokens ($)" },
    y: { label: "Provider" },
    marks: [
      Plot.barX(datasets.provider_analysis.slice(0, 15), {
        y: "provider",
        x: d => d.avg_prompt_price * 1000000,
        fill: d => d.avg_prompt_price * 1000000,
        sort: { y: "x", reverse: true }
      }),
      Plot.textX(datasets.provider_analysis.slice(0, 15), {
        y: "provider",
        x: d => d.avg_prompt_price * 1000000,
        text: d => `$${(d.avg_prompt_price * 1000000).toFixed(2)}`,
        textAnchor: "start",
        dx: 5,
        fontSize: 11
      })
    ],
    document: jsdom.window.document
  });

  // 5. Context Length Categories (Fixed)
  const contextChart = Plot.plot({
    title: "Models by Context Length Category",
    width: 800,
    height: 400,
    x: { 
      label: "Context Length Category",
      domain: ["Short (<8K)", "Medium (8K-32K)", "Long (32K-128K)", "Very Long (128K-512K)", "Ultra Long (512K+)"]
    },
    y: { label: "Number of models" },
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
          text: (d, i) => datasets.context_analysis.filter(x => x.context_category === d.context_category).length,
          textAnchor: "middle",
          dy: -5
        })
      )
    ],
    document: jsdom.window.document
  });

  // 6. Feature Support Analysis
  const featureChart = Plot.plot({
    title: "Most Supported Features",
    subtitle: "What capabilities do models offer?",
    width: 900,
    height: 600,
    x: { label: "Percentage of models supporting feature (%)" },
    y: { 
      label: "Feature",
      domain: datasets.feature_analysis.slice(0, 20).map(d => d.feature)
    },
    marks: [
      Plot.barX(datasets.feature_analysis.slice(0, 20), {
        y: "feature",
        x: "percentage",
        fill: d => d.percentage > 50 ? "#4CAF50" : "#FF9800",
        sort: { y: "x", reverse: true }
      }),
      Plot.textX(datasets.feature_analysis.slice(0, 20), {
        y: "feature",
        x: "percentage",
        text: d => `${d.percentage}%`,
        textAnchor: "start",
        dx: 5,
        fontSize: 11
      })
    ],
    document: jsdom.window.document
  });

  // 7. Modality Distribution
  const modalityChart = Plot.plot({
    title: "Model Capabilities by Input/Output Type",
    width: 800,
    height: 400,
    x: { label: "Number of models" },
    y: { label: "Modality" },
    color: { legend: true },
    marks: [
      Plot.barX(datasets.modality_analysis, {
        y: "modality",
        x: "count",
        fill: "modality",
        sort: { y: "x", reverse: true }
      }),
      Plot.textX(datasets.modality_analysis, {
        y: "modality",
        x: "count",
        text: d => `${d.count} (${d.percentage}%)`,
        textAnchor: "start",
        dx: 5,
        fontSize: 12
      })
    ],
    document: jsdom.window.document
  });

  // 8. Provider Model Count vs Avg Price
  const providerBubbleChart = Plot.plot({
    title: "Provider Strategy: Volume vs Pricing",
    subtitle: "Bubble size = number of models",
    width: 800,
    height: 600,
    x: { 
      label: "Number of models offered",
      grid: true
    },
    y: { 
      label: "Average price per 1M tokens ($)",
      type: "log",
      grid: true
    },
    color: { legend: true },
    marks: [
      Plot.dot(datasets.provider_analysis.filter(d => d.avg_prompt_price > 0), {
        x: "model_count",
        y: d => d.avg_prompt_price * 1000000,
        fill: "provider",
        r: d => Math.sqrt(d.model_count) * 2,
        fillOpacity: 0.7,
        stroke: "white",
        strokeWidth: 1,
        title: d => `${d.provider}\nModels: ${d.model_count}\nAvg Price: $${(d.avg_prompt_price * 1000000).toFixed(2)}/1M`
      }),
      Plot.frame()
    ],
    document: jsdom.window.document
  });

  // 9. Premium vs Budget Models
  const premiumBudgetChart = Plot.plot({
    title: "Premium vs Budget Model Distribution",
    subtitle: "Models categorized by pricing tier",
    width: 700,
    height: 400,
    x: { label: "Pricing Tier" },
    y: { label: "Number of models" },
    marks: [
      Plot.barY(validPriceData, 
        Plot.groupX({ y: "count" }, { 
          x: d => {
            const price = d.prompt_price_per_million;
            if (price < 1) return "Free/Cheap (<$1)";
            if (price < 5) return "Budget ($1-5)";
            if (price < 20) return "Mid-range ($5-20)";
            return "Premium ($20+)";
          },
          fill: d => {
            const price = d.prompt_price_per_million;
            if (price < 1) return "#4CAF50";
            if (price < 5) return "#FF9800";
            if (price < 20) return "#f44336";
            return "#9C27B0";
          }
        })
      ),
      Plot.ruleY([0])
    ],
    document: jsdom.window.document
  });

  // 10. Latest Model Releases Timeline
  const timelineChart = Plot.plot({
    title: "Model Release Timeline (Recent)",
    subtitle: "When were the latest models released?",
    width: 900,
    height: 400,
    x: { 
      label: "Release Date",
      type: "time"
    },
    y: { label: "Cumulative Models Released" },
    marks: [
      Plot.lineY(datasets.time_series.slice(-50), 
        Plot.mapY("cumsum", {
          x: d => new Date(d.created_date),
          y: () => 1,
          stroke: "#4285f4",
          strokeWidth: 3
        })
      ),
      Plot.dot(datasets.time_series.slice(-20), {
        x: d => new Date(d.created_date),
        y: (d, i) => datasets.time_series.slice(-50).length - 20 + i,
        fill: "provider",
        r: 3,
        title: d => `${d.name} (${d.created_date})`
      })
    ],
    document: jsdom.window.document
  });

  // Generate MEGA dashboard HTML
  const dashboard = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OpenRouter MEGA Dashboard - ${datasets.basic_stats.total_models} Models</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
            padding: 40px;
            background: rgba(255,255,255,0.95);
            border-radius: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            backdrop-filter: blur(10px);
        }
        
        .header h1 {
            color: #2c3e50;
            margin: 0;
            font-size: 3rem;
            font-weight: 800;
            background: linear-gradient(45deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        .header p {
            color: #7f8c8d;
            margin: 10px 0;
            font-size: 1.3rem;
        }
        
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 25px;
            margin-bottom: 50px;
        }
        
        .stat-card {
            background: rgba(255,255,255,0.95);
            padding: 30px;
            border-radius: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            text-align: center;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.2);
        }
        
        .stat-number {
            font-size: 3rem;
            font-weight: 800;
            background: linear-gradient(45deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin: 0;
        }
        
        .stat-label {
            color: #7f8c8d;
            font-size: 1rem;
            margin: 10px 0 0 0;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-weight: 600;
        }
        
        .chart-container {
            background: rgba(255,255,255,0.95);
            margin-bottom: 40px;
            border-radius: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            padding: 30px;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.2);
        }
        
        .chart-container svg {
            display: block;
            width: 100%;
            border-radius: 10px;
        }
        
        .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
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
            
            .header h1 {
                font-size: 2rem;
            }
        }
        
        .mega-note {
            background: linear-gradient(45deg, #667eea, #764ba2);
            color: white;
            padding: 20px;
            margin: 20px 0;
            border-radius: 15px;
            text-align: center;
            font-weight: 600;
            font-size: 1.1rem;
        }
        
        .footer {
            text-align: center;
            margin-top: 60px;
            padding: 30px;
            color: rgba(255,255,255,0.8);
            background: rgba(0,0,0,0.1);
            border-radius: 15px;
            backdrop-filter: blur(10px);
        }
        
        code {
            background: rgba(0,0,0,0.1);
            padding: 2px 8px;
            border-radius: 4px;
            font-family: 'Monaco', 'Menlo', monospace;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚀 OpenRouter MEGA Dashboard</h1>
        <p>Complete analysis of <strong>${datasets.basic_stats.total_models}</strong> AI models from <strong>${datasets.basic_stats.unique_providers}</strong> providers</p>
        <div class="mega-note">
            📊 <strong>10 Interactive Charts</strong> • 🔥 Fresh Data • 💎 Observable Plot Visualizations
        </div>
    </div>

    <div class="stats">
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

    <!-- Fixed Price Analysis -->
    <div class="chart-container">
        ${priceChart.outerHTML}
    </div>

    <!-- Price vs Context and Cheapest Models -->
    <div class="grid-2">
        <div class="chart-container">
            ${priceContextChart.outerHTML}
        </div>
        <div class="chart-container">
            ${providerPriceChart.outerHTML}
        </div>
    </div>

    <!-- Top Cheapest Models -->
    <div class="chart-container">
        ${cheapestChart.outerHTML}
    </div>

    <!-- Context and Modality -->
    <div class="grid-2">
        <div class="chart-container">
            ${contextChart.outerHTML}
        </div>
        <div class="chart-container">
            ${modalityChart.outerHTML}
        </div>
    </div>

    <!-- Feature Support -->
    <div class="chart-container">
        ${featureChart.outerHTML}
    </div>

    <!-- Provider Analysis -->
    <div class="grid-2">
        <div class="chart-container">
            ${providerBubbleChart.outerHTML}
        </div>
        <div class="chart-container">
            ${premiumBudgetChart.outerHTML}
        </div>
    </div>

    <!-- Timeline -->
    <div class="chart-container">
        ${timelineChart.outerHTML}
    </div>

    <div class="footer">
        <p><strong>Generated:</strong> ${new Date().toLocaleString()} | <strong>Fresh Data:</strong> ${datasets.basic_stats.total_models} models analyzed</p>
        <p>🔥 <strong>MEGA Dashboard</strong> powered by Observable Plot & OpenRouter Census</p>
    </div>
</body>
</html>`;

  await fs.mkdir('analysis', { recursive: true });
  await fs.writeFile('analysis/index.html', dashboard);
  
  console.log('🎉 MEGA Dashboard generated: analysis/index.html');
  console.log(`📊 Generated ${10} interactive charts with fixed pricing!`);
  console.log('🚀 Refresh your browser to see the new charts!');
}

generateMegaDashboard().catch(console.error);
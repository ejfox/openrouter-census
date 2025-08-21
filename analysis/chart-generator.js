#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import * as Plot from '@observablehq/plot';
import { JSDOM } from 'jsdom';
import { ModelDataProcessor } from './data-processor.js';

/**
 * Observable Plot chart generator for OpenRouter model data
 * Generates a TON of charts like Python matplotlib/seaborn
 */

export class ChartGenerator {
  constructor() {
    // Create virtual DOM for server-side rendering
    this.jsdom = new JSDOM(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>`);
    this.document = this.jsdom.window.document;
    
    // Set global document for Observable Plot
    global.document = this.document;
    global.window = this.jsdom.window;
  }

  // Generate chart and return HTML string
  generateChart(plotOptions) {
    const chart = Plot.plot({ ...plotOptions, document: this.document });
    return chart.outerHTML;
  }

  // 1. Price Distribution Histogram
  createPriceHistogram(priceData) {
    return this.generateChart({
        title: "Model Pricing Distribution (Prompt Tokens)",
        subtitle: "Price per 1M tokens",
        width: 800,
        height: 400,
        x: { 
          label: "Price per 1M tokens ($)",
          transform: (d) => Math.log10(d + 1), // Log scale
          tickFormat: (d) => `$${Math.pow(10, d).toFixed(0)}`
        },
        y: { label: "Number of models" },
        marks: [
          Plot.rectY(priceData, 
            Plot.binX({ y: "count" }, { x: "prompt_price_per_million", fill: "#4285f4" })
          ),
          Plot.ruleY([0])
        ]
      });
  }

  // 2. Price vs Context Length Scatter
  createPriceVsContextScatter(priceData) {
    return this.generateChart({
        title: "Price vs Context Length",
        subtitle: "Each dot is a model - hover shows details",
        width: 900,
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
        color: { legend: true, label: "Provider" },
        marks: [
          Plot.dot(priceData, {
            x: "context_length",
            y: "prompt_price_per_million",
            fill: "provider",
            r: 4,
            fillOpacity: 0.7,
            stroke: "white",
            strokeWidth: 0.5,
            title: d => `${d.name}\nProvider: ${d.provider}\nContext: ${d.context_length.toLocaleString()}\nPrice: $${d.prompt_price_per_million.toFixed(2)}/1M`
          }),
          Plot.frame()
        ]
      });
  }

  // 3. Provider Market Share Bar Chart
  createProviderBarChart(providerData) {
    return this.generateChart({
        title: "Models by Provider",
        subtitle: "Number of models offered by each provider",
        width: 800,
        height: 600,
        x: { label: "Number of models" },
        y: { label: "Provider", domain: providerData.map(d => d.provider) },
        color: { legend: true },
        marks: [
          Plot.barX(providerData.slice(0, 15), {
            y: "provider",
            x: "model_count",
            fill: "provider",
            sort: { y: "x", reverse: true }
          }),
          Plot.textX(providerData.slice(0, 15), {
            y: "provider",
            x: "model_count",
            text: "model_count",
            textAnchor: "start",
            dx: 5,
            fontSize: 12
          }),
          Plot.ruleX([0])
        ]
      })
    );
  }

  // 4. Context Length Distribution
  createContextLengthChart(contextData) {
    return this.generateChart(
      Plot.plot({
        title: "Context Length Categories",
        subtitle: "Distribution of models by context window size",
        width: 700,
        height: 400,
        x: { 
          label: "Context Length Category",
          domain: ["Short (<8K)", "Medium (8K-32K)", "Long (32K-128K)", "Very Long (128K-512K)", "Ultra Long (512K+)"]
        },
        y: { label: "Number of models" },
        color: { range: ["#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#feca57"] },
        marks: [
          Plot.barY(contextData, 
            Plot.groupX({ y: "count" }, { 
              x: "context_category", 
              fill: "context_category" 
            })
          ),
          Plot.textY(contextData,
            Plot.groupX({ y: "count" }, {
              x: "context_category",
              y: "count",
              text: "count",
              textAnchor: "middle",
              dy: -5
            })
          ),
          Plot.ruleY([0])
        ]
      })
    );
  }

  // 5. Feature Support Heatmap
  createFeatureChart(featureData) {
    const topFeatures = featureData.slice(0, 20);
    return this.generateChart(
      Plot.plot({
        title: "Most Common Model Features",
        subtitle: "Supported parameters across models",
        width: 800,
        height: 500,
        x: { label: "Percentage of models supporting feature" },
        y: { 
          label: "Feature",
          domain: topFeatures.map(d => d.feature),
          tickRotate: 0
        },
        marks: [
          Plot.barX(topFeatures, {
            y: "feature",
            x: "percentage",
            fill: d => d.percentage > 50 ? "#4CAF50" : "#FF9800",
            sort: { y: "x", reverse: true }
          }),
          Plot.textX(topFeatures, {
            y: "feature",
            x: "percentage",
            text: d => `${d.percentage}%`,
            textAnchor: "start",
            dx: 5,
            fontSize: 11
          }),
          Plot.ruleX([0])
        ]
      })
    );
  }

  // 6. Modality Distribution Pie-like Chart
  createModalityChart(modalityData) {
    return this.generateChart(
      Plot.plot({
        title: "Model Capabilities by Modality",
        subtitle: "Input → Output modality support",
        width: 700,
        height: 400,
        x: { label: "Number of models" },
        y: { 
          label: "Modality",
          domain: modalityData.map(d => d.modality)
        },
        color: { 
          legend: true,
          range: ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#1abc9c"]
        },
        marks: [
          Plot.barX(modalityData, {
            y: "modality",
            x: "count",
            fill: "modality",
            sort: { y: "x", reverse: true }
          }),
          Plot.textX(modalityData, {
            y: "modality",
            x: "count",
            text: d => `${d.count} (${d.percentage}%)`,
            textAnchor: "start",
            dx: 5,
            fontSize: 12
          }),
          Plot.ruleX([0])
        ]
      })
    );
  }

  // 7. Time Series of Model Releases
  createTimeSeriesChart(timeData) {
    return this.generateChart(
      Plot.plot({
        title: "Model Release Timeline",
        subtitle: "When models were created over time",
        width: 900,
        height: 400,
        x: { 
          label: "Release Date",
          type: "time"
        },
        y: { label: "Cumulative Model Count" },
        marks: [
          Plot.lineY(timeData, 
            Plot.mapY("cumsum", {
              x: d => new Date(d.created_date),
              y: () => 1,
              stroke: "#4285f4",
              strokeWidth: 3
            })
          ),
          Plot.dot(timeData.filter((_, i) => i % 10 === 0), {
            x: d => new Date(d.created_date),
            y: (d, i) => i + 1,
            fill: "provider",
            r: 3,
            title: d => `${d.name} (${d.created_date})`
          }),
          Plot.frame()
        ]
      })
    );
  }

  // 8. Top 20 Cheapest Models
  createCheapestModelsChart(priceData) {
    const cheapest = priceData.slice(0, 20);
    return this.generateChart(
      Plot.plot({
        title: "Top 20 Most Affordable Models",
        subtitle: "Prompt pricing per 1M tokens",
        width: 1000,
        height: 600,
        x: { label: "Price per 1M tokens ($)" },
        y: { 
          label: "Model",
          domain: cheapest.map(d => d.name.slice(0, 40) + (d.name.length > 40 ? '...' : ''))
        },
        marks: [
          Plot.barX(cheapest, {
            y: d => d.name.slice(0, 40) + (d.name.length > 40 ? '...' : ''),
            x: "prompt_price_per_million",
            fill: "provider",
            sort: { y: "x" }
          }),
          Plot.textX(cheapest, {
            y: d => d.name.slice(0, 40) + (d.name.length > 40 ? '...' : ''),
            x: "prompt_price_per_million",
            text: d => `$${d.prompt_price_per_million.toFixed(2)}`,
            textAnchor: "start",
            dx: 5,
            fontSize: 10
          }),
          Plot.ruleX([0])
        ]
      })
    );
  }

  // 9. Provider Feature Comparison
  createProviderFeatureChart(providerData) {
    return this.generateChart(
      Plot.plot({
        title: "Provider Capabilities Overview",
        subtitle: "Average pricing and features by provider (top 10)",
        width: 900,
        height: 500,
        x: { 
          label: "Average Context Length",
          type: "log",
          grid: true
        },
        y: { 
          label: "Average Prompt Price per 1M tokens ($)",
          type: "log",
          grid: true
        },
        color: { legend: true },
        marks: [
          Plot.dot(providerData.slice(0, 10), {
            x: "avg_context_length",
            y: d => d.avg_prompt_price * 1000000,
            fill: "provider",
            r: d => Math.sqrt(d.model_count) * 3,
            fillOpacity: 0.7,
            stroke: "white",
            strokeWidth: 1,
            title: d => `${d.provider}\nModels: ${d.model_count}\nAvg Price: $${(d.avg_prompt_price * 1000000).toFixed(2)}/1M\nAvg Context: ${d.avg_context_length?.toLocaleString() || 'N/A'}`
          }),
          Plot.frame()
        ]
      })
    );
  }

  // 10. Price Comparison: Prompt vs Completion
  createPriceComparisonChart(priceData) {
    return this.generateChart(
      Plot.plot({
        title: "Prompt vs Completion Pricing",
        subtitle: "How completion pricing compares to prompt pricing",
        width: 800,
        height: 500,
        x: { 
          label: "Prompt Price per 1M tokens ($)",
          type: "log"
        },
        y: { 
          label: "Completion Price per 1M tokens ($)",
          type: "log"
        },
        marks: [
          Plot.dot(priceData, {
            x: "prompt_price_per_million",
            y: "completion_price_per_million",
            fill: "provider",
            r: 3,
            fillOpacity: 0.6,
            stroke: "white",
            strokeWidth: 0.5,
            title: d => `${d.name}\nPrompt: $${d.prompt_price_per_million.toFixed(2)}/1M\nCompletion: $${d.completion_price_per_million.toFixed(2)}/1M`
          }),
          Plot.line([[0.01, 0.01], [1000, 1000]], { stroke: "red", strokeDasharray: "5,5" }),
          Plot.text([{ x: 100, y: 200, text: "1:1 ratio line" }], { 
            x: "x", 
            y: "y", 
            text: "text", 
            fill: "red", 
            fontSize: 12 
          }),
          Plot.frame()
        ]
      })
    );
  }

  // Generate all charts
  async generateAllCharts(datasets) {
    const charts = {
      price_histogram: this.createPriceHistogram(datasets.price_analysis),
      price_vs_context: this.createPriceVsContextScatter(datasets.price_analysis),
      provider_market_share: this.createProviderBarChart(datasets.provider_analysis),
      context_distribution: this.createContextLengthChart(datasets.context_analysis),
      feature_support: this.createFeatureChart(datasets.feature_analysis),
      modality_distribution: this.createModalityChart(datasets.modality_analysis),
      release_timeline: this.createTimeSeriesChart(datasets.time_series),
      cheapest_models: this.createCheapestModelsChart(datasets.price_analysis),
      provider_comparison: this.createProviderFeatureChart(datasets.provider_analysis),
      price_comparison: this.createPriceComparisonChart(datasets.price_analysis)
    };

    return charts;
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const modelsFile = process.argv[2] || 'artifacts/2025-08-21/models.jsonl';
  
  console.log('🔄 Processing data...');
  const processor = new ModelDataProcessor(modelsFile);
  await processor.loadData();
  const datasets = await processor.exportAnalysisData();
  
  console.log('📊 Generating charts...');
  const generator = new ChartGenerator();
  const charts = await generator.generateAllCharts(datasets);
  
  // Export chart HTML
  await fs.mkdir('analysis/charts', { recursive: true });
  for (const [name, html] of Object.entries(charts)) {
    await fs.writeFile(`analysis/charts/${name}.html`, `
<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${name}</title></head>
<body>${html}</body></html>
    `);
    console.log(`✓ Generated ${name}.html`);
  }
  
  console.log(`\n✅ Generated ${Object.keys(charts).length} charts in analysis/charts/`);
}
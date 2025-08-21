#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import _ from 'lodash';

/**
 * Data processing utilities for OpenRouter model analysis
 * Python-style data manipulation for model census data
 */

export class ModelDataProcessor {
  constructor(modelsFilePath) {
    this.modelsFilePath = modelsFilePath;
    this.models = [];
  }

  // Load JSONL data (like pandas.read_json)
  async loadData() {
    const content = await fs.readFile(this.modelsFilePath, 'utf8');
    this.models = content
      .split('\n')
      .filter(line => line.trim())
      .map(line => JSON.parse(line));
    
    console.log(`Loaded ${this.models.length} models`);
    return this.models;
  }

  // Basic stats (like pandas.describe)
  getBasicStats() {
    const stats = {
      total_models: this.models.length,
      unique_providers: _.uniqBy(this.models, m => m.id.split('/')[0]).length,
      avg_context_length: _.meanBy(this.models, 'context_length'),
      median_context_length: this.getMedian(this.models.map(m => m.context_length)),
      avg_prompt_price: _.meanBy(
        this.models.filter(m => m.pricing?.prompt && parseFloat(m.pricing.prompt) > 0), 
        m => parseFloat(m.pricing.prompt)
      ),
      avg_completion_price: _.meanBy(
        this.models.filter(m => m.pricing?.completion && parseFloat(m.pricing.completion) > 0), 
        m => parseFloat(m.pricing.completion)
      ),
      modalities: _.countBy(this.models, m => m.architecture?.modality || 'unknown'),
      tokenizers: _.countBy(this.models, m => m.architecture?.tokenizer || 'unknown')
    };

    return stats;
  }

  // Get median value
  getMedian(values) {
    const sorted = values.filter(v => v != null).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  // Group by provider (like pandas.groupby)
  groupByProvider() {
    return _.groupBy(this.models, model => {
      const provider = model.id.split('/')[0];
      return provider;
    });
  }

  // Price analysis data
  getPriceAnalysisData() {
    return this.models
      .filter(m => m.pricing?.prompt && m.pricing?.completion)
      .map(m => ({
        name: m.name,
        id: m.id,
        provider: m.id.split('/')[0],
        prompt_price: parseFloat(m.pricing.prompt),
        completion_price: parseFloat(m.pricing.completion),
        context_length: m.context_length,
        // Price per 1M tokens
        prompt_price_per_million: parseFloat(m.pricing.prompt) * 1000000,
        completion_price_per_million: parseFloat(m.pricing.completion) * 1000000,
        // Price ratio
        completion_to_prompt_ratio: parseFloat(m.pricing.completion) / parseFloat(m.pricing.prompt)
      }))
      .sort((a, b) => a.prompt_price_per_million - b.prompt_price_per_million);
  }

  // Context length analysis
  getContextAnalysisData() {
    return this.models
      .filter(m => m.context_length)
      .map(m => ({
        name: m.name,
        id: m.id,
        provider: m.id.split('/')[0],
        context_length: m.context_length,
        modality: m.architecture?.modality || 'text->text',
        context_category: this.categorizeContextLength(m.context_length)
      }))
      .sort((a, b) => b.context_length - a.context_length);
  }

  // Categorize context lengths for better visualization
  categorizeContextLength(length) {
    if (length < 8000) return 'Short (<8K)';
    if (length < 32000) return 'Medium (8K-32K)';
    if (length < 128000) return 'Long (32K-128K)';
    if (length < 512000) return 'Very Long (128K-512K)';
    return 'Ultra Long (512K+)';
  }

  // Provider market share analysis
  getProviderAnalysisData() {
    const providerGroups = this.groupByProvider();
    
    return Object.entries(providerGroups).map(([provider, models]) => ({
      provider,
      model_count: models.length,
      avg_prompt_price: _.meanBy(models, m => parseFloat(m.pricing?.prompt || 0)),
      avg_completion_price: _.meanBy(models, m => parseFloat(m.pricing?.completion || 0)),
      avg_context_length: _.meanBy(models, 'context_length'),
      max_context_length: _.maxBy(models, 'context_length')?.context_length || 0,
      modalities: _.uniq(models.map(m => m.architecture?.modality)).length,
      has_multimodal: models.some(m => 
        m.architecture?.input_modalities?.includes('image') || 
        m.architecture?.modality?.includes('image')
      ),
      has_audio: models.some(m => 
        m.architecture?.input_modalities?.includes('audio') || 
        m.pricing?.audio > 0
      )
    }))
    .sort((a, b) => b.model_count - a.model_count);
  }

  // Feature analysis (supported parameters)
  getFeatureAnalysisData() {
    const allFeatures = new Set();
    
    // Collect all unique parameters
    this.models.forEach(m => {
      if (m.supported_parameters) {
        m.supported_parameters.forEach(param => allFeatures.add(param));
      }
    });

    const featureArray = Array.from(allFeatures);
    
    return featureArray.map(feature => {
      const modelsWithFeature = this.models.filter(m => 
        m.supported_parameters?.includes(feature)
      );
      
      return {
        feature,
        model_count: modelsWithFeature.length,
        percentage: (modelsWithFeature.length / this.models.length * 100).toFixed(1),
        providers: _.uniq(modelsWithFeature.map(m => m.id.split('/')[0])).length,
        avg_price: _.meanBy(modelsWithFeature, m => parseFloat(m.pricing?.prompt || 0))
      };
    })
    .sort((a, b) => b.model_count - a.model_count);
  }

  // Modality distribution
  getModalityAnalysisData() {
    const modalityData = _.countBy(this.models, m => m.architecture?.modality || 'unknown');
    
    return Object.entries(modalityData).map(([modality, count]) => ({
      modality,
      count,
      percentage: (count / this.models.length * 100).toFixed(1),
      avg_price: _.meanBy(
        this.models.filter(m => (m.architecture?.modality || 'unknown') === modality),
        m => parseFloat(m.pricing?.prompt || 0)
      )
    }))
    .sort((a, b) => b.count - a.count);
  }

  // Time series data (by creation date)
  getTimeSeriesData() {
    return this.models
      .filter(m => m.created)
      .map(m => ({
        name: m.name,
        provider: m.id.split('/')[0],
        created_date: new Date(m.created * 1000).toISOString().split('T')[0],
        context_length: m.context_length,
        prompt_price: parseFloat(m.pricing?.prompt || 0)
      }))
      .sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
  }

  // Export processed data for charts
  async exportAnalysisData(outputDir = 'analysis/processed') {
    await fs.mkdir(outputDir, { recursive: true });
    
    const datasets = {
      basic_stats: this.getBasicStats(),
      price_analysis: this.getPriceAnalysisData(),
      context_analysis: this.getContextAnalysisData(),
      provider_analysis: this.getProviderAnalysisData(),
      feature_analysis: this.getFeatureAnalysisData(),
      modality_analysis: this.getModalityAnalysisData(),
      time_series: this.getTimeSeriesData()
    };

    // Write each dataset
    for (const [name, data] of Object.entries(datasets)) {
      await fs.writeFile(
        path.join(outputDir, `${name}.json`),
        JSON.stringify(data, null, 2)
      );
      console.log(`✓ Exported ${name}.json`);
    }

    return datasets;
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const modelsFile = process.argv[2] || 'artifacts/2025-08-21/models.jsonl';
  
  const processor = new ModelDataProcessor(modelsFile);
  await processor.loadData();
  
  console.log('\n📊 Basic Stats:');
  console.log(processor.getBasicStats());
  
  console.log('\n💰 Top 10 Cheapest Models (Prompt):');
  const priceData = processor.getPriceAnalysisData();
  priceData.slice(0, 10).forEach(m => {
    console.log(`  ${m.name}: $${m.prompt_price_per_million.toFixed(2)}/1M tokens`);
  });
  
  console.log('\n🏢 Top Providers by Model Count:');
  const providerData = processor.getProviderAnalysisData();
  providerData.slice(0, 10).forEach(p => {
    console.log(`  ${p.provider}: ${p.model_count} models`);
  });
  
  await processor.exportAnalysisData();
  console.log('\n✅ Analysis data exported to analysis/processed/');
}
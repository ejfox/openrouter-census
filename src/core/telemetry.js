import fs from 'fs/promises';
import fetch from 'node-fetch';
import { validateData } from './validation.js';

/**
 * 🔮 SAGE's Telemetry Divination Chamber
 * 
 * Sacred rituals for collecting the deepest mysteries of generation usage,
 * token costs, latency patterns, and the wisdom that flows through native
 * tokenizers. Like reading tea leaves, but with precise numeric incantations.
 * 
 * Channel Ada's vision of precise measurement with Sophie Charlotte's
 * methodical observation of computational phenomena.
 */

export class TelemetryCollector {
  constructor(config = {}) {
    this.config = {
      apiKey: process.env.OPENROUTER_API_KEY || config.apiKey || null,
      baseUrl: 'https://openrouter.ai/api/v1',
      timeout: 30000,
      maxRetries: 3,
      batchSize: 100,
      ...config
    };
    
    if (!this.config.apiKey) {
      console.warn('⚠️  No API key provided - telemetry collection will be limited');
    }
  }

  /**
   * Main ritual - collect telemetry data from various sources
   */
  async collectTelemetry(generationIds = [], options = {}) {
    console.log('📊 Beginning telemetry divination...');
    
    const results = {
      collected: [],
      errors: [],
      statistics: {
        requested: generationIds.length,
        successful: 0,
        failed: 0,
        startTime: new Date()
      }
    };

    // Process generation IDs in batches to avoid overwhelming the API
    const batches = this.createBatches(generationIds, this.config.batchSize);
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(`📋 Processing batch ${i + 1}/${batches.length} (${batch.length} generations)...`);
      
      const batchResults = await Promise.allSettled(
        batch.map(id => this.collectGenerationTelemetry(id))
      );
      
      // Process batch results
      for (let j = 0; j < batchResults.length; j++) {
        if (batchResults[j].status === 'fulfilled') {
          const telemetryData = batchResults[j].value;
          if (telemetryData) {
            results.collected.push(telemetryData);
            results.statistics.successful++;
          }
        } else {
          const error = {
            generationId: batch[j],
            error: batchResults[j].reason.message,
            timestamp: new Date()
          };
          results.errors.push(error);
          results.statistics.failed++;
          console.warn(`⚠️  Failed to collect telemetry for ${batch[j]}:`, error.error);
        }
      }
      
      // Brief pause between batches to be respectful
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    results.statistics.endTime = new Date();
    const duration = results.statistics.endTime - results.statistics.startTime;
    
    console.log(`✅ Telemetry collection completed:`);
    console.log(`   Duration: ${Math.round(duration / 1000)}s`);
    console.log(`   Successful: ${results.statistics.successful}/${results.statistics.requested}`);
    console.log(`   Failed: ${results.statistics.failed}`);
    
    return results;
  }

  /**
   * Collect telemetry for a single generation ID
   */
  async collectGenerationTelemetry(generationId) {
    if (!this.config.apiKey) {
      throw new Error('API key required for telemetry collection');
    }
    
    const url = `${this.config.baseUrl}/generation`;
    
    try {
      const response = await this.fetchWithRetry(url, {
        method: 'GET',
        headers: this.getHeaders(),
        // Note: The actual API might expect different query parameters
        // This is a placeholder implementation based on the documented endpoints
      });
      
      const data = await response.json();
      
      // Transform and validate the telemetry data
      const telemetryRecord = this.transformTelemetryData(data, generationId);
      
      // Validate against schema
      await validateData(telemetryRecord, 'telemetry');
      
      return telemetryRecord;
      
    } catch (error) {
      throw new Error(`Failed to fetch telemetry for ${generationId}: ${error.message}`);
    }
  }

  /**
   * Transform raw telemetry response to our schema format
   */
  transformTelemetryData(rawData, generationId) {
    // This transformation depends on the actual API response structure
    // Adapting based on the telemetry schema we defined
    return {
      id: generationId,
      model: rawData.model || null,
      provider_name: rawData.provider_name || null,
      origin: rawData.origin || null,
      upstream_id: rawData.upstream_id || null,
      
      // Native tokenizer counts
      native_tokens_prompt: rawData.native_tokens_prompt || 0,
      native_tokens_completion: rawData.native_tokens_completion || 0,
      native_tokens_reasoning: rawData.native_tokens_reasoning || 0,
      
      // Gateway tokenizer counts
      tokens_prompt: rawData.tokens_prompt || 0,
      tokens_completion: rawData.tokens_completion || 0,
      
      // Cost information
      total_cost: rawData.total_cost || 0,
      cache_discount: rawData.cache_discount || 0,
      upstream_inference_cost: rawData.upstream_inference_cost || 0,
      
      // Timing information
      latency: rawData.latency || 0,
      generation_time: rawData.generation_time || 0,
      moderation_latency: rawData.moderation_latency || 0,
      
      // Completion information
      finish_reason: rawData.finish_reason || null,
      native_finish_reason: rawData.native_finish_reason || null,
      
      // Additional counters
      media_count: rawData.media_count || 0,
      search_count: rawData.search_count || 0,
      cached_tokens_read: rawData.cached_tokens_read || 0,
      cached_tokens_write: rawData.cached_tokens_write || 0,
      
      // Metadata
      timestamp: rawData.timestamp || new Date().toISOString(),
      
      // Preserve any additional fields
      ...Object.fromEntries(
        Object.entries(rawData).filter(([key]) => 
          !['id', 'model', 'provider_name', 'origin', 'upstream_id',
            'native_tokens_prompt', 'native_tokens_completion', 'native_tokens_reasoning',
            'tokens_prompt', 'tokens_completion', 'total_cost', 'cache_discount',
            'upstream_inference_cost', 'latency', 'generation_time', 'moderation_latency',
            'finish_reason', 'native_finish_reason', 'media_count', 'search_count',
            'cached_tokens_read', 'cached_tokens_write', 'timestamp'].includes(key)
        )
      )
    };
  }

  /**
   * Collect telemetry from stdin (for CLI usage pattern)
   */
  async collectTelemetryFromStdin() {
    console.log('📊 Reading generation IDs from stdin...');
    
    return new Promise((resolve, reject) => {
      let input = '';
      
      process.stdin.setEncoding('utf-8');
      
      process.stdin.on('data', (chunk) => {
        input += chunk;
      });
      
      process.stdin.on('end', async () => {
        try {
          const lines = input.trim().split('\\n').filter(line => line.trim());
          const generationIds = lines.map(line => line.trim());
          
          console.log(`📋 Found ${generationIds.length} generation IDs`);
          
          const results = await this.collectTelemetry(generationIds);
          resolve(results);
          
        } catch (error) {
          reject(error);
        }
      });
      
      process.stdin.on('error', reject);
    });
  }

  /**
   * Append telemetry data to existing JSONL file
   */
  async appendToTelemetryFile(telemetryData, filePath) {
    console.log(`📝 Appending ${telemetryData.length} telemetry records to ${filePath}...`);
    
    const lines = telemetryData.map(record => JSON.stringify(record)).join('\\n');
    const content = lines + '\\n'; // Add final newline
    
    await fs.appendFile(filePath, content, 'utf-8');
    
    console.log(`✅ Appended telemetry data to ${filePath}`);
  }

  /**
   * Export telemetry data with schema validation and checksums
   */
  async exportTelemetryData(telemetryData, outputDir) {
    const { DataExporter } = await import('./export.js');
    const exporter = new DataExporter(outputDir);
    
    console.log('📊 Exporting validated telemetry data...');
    
    // Validate all records before export
    const validRecords = [];
    const invalidRecords = [];
    
    for (const record of telemetryData) {
      try {
        await validateData(record, 'telemetry');
        validRecords.push(record);
      } catch (error) {
        console.warn(`⚠️  Invalid telemetry record:`, error.message);
        invalidRecords.push({ record, error: error.message });
      }
    }
    
    if (invalidRecords.length > 0) {
      console.warn(`⚠️  ${invalidRecords.length}/${telemetryData.length} telemetry records failed validation`);
    }
    
    // Export valid records
    await exporter.exportJSONL('telemetry.jsonl', validRecords);
    
    return {
      exported: validRecords.length,
      invalid: invalidRecords.length,
      total: telemetryData.length
    };
  }

  /**
   * Generate telemetry analytics summary
   */
  generateAnalytics(telemetryData) {
    console.log('📈 Generating telemetry analytics...');
    
    if (telemetryData.length === 0) {
      return { message: 'No telemetry data available for analysis' };
    }
    
    const analytics = {
      summary: {
        totalGenerations: telemetryData.length,
        uniqueModels: new Set(telemetryData.map(t => t.model).filter(Boolean)).size,
        uniqueProviders: new Set(telemetryData.map(t => t.provider_name).filter(Boolean)).size
      },
      
      tokens: {
        totalPromptTokens: telemetryData.reduce((sum, t) => sum + (t.native_tokens_prompt || 0), 0),
        totalCompletionTokens: telemetryData.reduce((sum, t) => sum + (t.native_tokens_completion || 0), 0),
        totalReasoningTokens: telemetryData.reduce((sum, t) => sum + (t.native_tokens_reasoning || 0), 0)
      },
      
      costs: {
        totalCost: telemetryData.reduce((sum, t) => sum + (t.total_cost || 0), 0),
        totalCacheDiscount: telemetryData.reduce((sum, t) => sum + (t.cache_discount || 0), 0),
        avgCostPerGeneration: 0
      },
      
      timing: {
        avgLatency: 0,
        avgGenerationTime: 0,
        totalGenerationTime: telemetryData.reduce((sum, t) => sum + (t.generation_time || 0), 0)
      },
      
      topModels: this.getTopModels(telemetryData),
      topProviders: this.getTopProviders(telemetryData)
    };
    
    // Calculate averages
    analytics.costs.avgCostPerGeneration = analytics.costs.totalCost / telemetryData.length;
    analytics.timing.avgLatency = telemetryData.reduce((sum, t) => sum + (t.latency || 0), 0) / telemetryData.length;
    analytics.timing.avgGenerationTime = analytics.timing.totalGenerationTime / telemetryData.length;
    
    console.log('📊 Analytics generated:');
    console.log(`   Total generations: ${analytics.summary.totalGenerations}`);
    console.log(`   Unique models: ${analytics.summary.uniqueModels}`);
    console.log(`   Total cost: $${analytics.costs.totalCost.toFixed(4)}`);
    console.log(`   Avg latency: ${Math.round(analytics.timing.avgLatency)}ms`);
    
    return analytics;
  }

  /**
   * Get top models by usage
   */
  getTopModels(telemetryData, limit = 10) {
    const modelCounts = {};
    
    for (const record of telemetryData) {
      if (record.model) {
        modelCounts[record.model] = (modelCounts[record.model] || 0) + 1;
      }
    }
    
    return Object.entries(modelCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([model, count]) => ({ model, count }));
  }

  /**
   * Get top providers by usage
   */
  getTopProviders(telemetryData, limit = 10) {
    const providerCounts = {};
    
    for (const record of telemetryData) {
      if (record.provider_name) {
        providerCounts[record.provider_name] = (providerCounts[record.provider_name] || 0) + 1;
      }
    }
    
    return Object.entries(providerCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([provider, count]) => ({ provider, count }));
  }

  /**
   * Create batches from array
   */
  createBatches(array, batchSize) {
    const batches = [];
    for (let i = 0; i < array.length; i += batchSize) {
      batches.push(array.slice(i, i + batchSize));
    }
    return batches;
  }

  /**
   * Get request headers
   */
  getHeaders() {
    const headers = {
      'User-Agent': 'openrouter-census/1.0.0 (Academic Research)',
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    };
    
    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }
    
    return headers;
  }

  /**
   * Fetch with retry logic
   */
  async fetchWithRetry(url, options = {}, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          ...options,
          timeout: this.config.timeout
        });
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return response;
        
      } catch (error) {
        if (attempt === maxRetries) {
          throw error;
        }
        
        const delay = Math.pow(2, attempt) * 1000;
        console.log(`⏰ Retrying ${url} in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
}

/**
 * Main telemetry collection function for CLI usage
 */
export async function collectTelemetryFromStdin(options = {}) {
  const collector = new TelemetryCollector(options);
  return await collector.collectTelemetryFromStdin();
}

/**
 * Append telemetry to existing file (for CLI usage)
 */
export async function appendTelemetryToFile(telemetryData, filePath) {
  const collector = new TelemetryCollector();
  return await collector.appendToTelemetryFile(telemetryData, filePath);
}
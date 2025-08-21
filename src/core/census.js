/**
 * OpenRouter Census - Main orchestrator for the complete data collection pipeline
 * 
 * This is the primary entry point that coordinates the three-layer data collection:
 * 1. Models API (foundation layer)
 * 2. Endpoints API (provider expansion layer)  
 * 3. Telemetry API (optional usage layer)
 * 
 * Architecture principles:
 * - Clean separation of concerns
 * - Observable progress for TUI integration
 * - Graceful degradation on partial failures
 * - Deterministic, reproducible outputs
 */

import { OpenRouterDataCollector } from './data-collector.js';

/**
 * Execute complete OpenRouter census collection
 * 
 * @param {Object} options Configuration options
 * @param {string} options.outDir Output directory for immutable snapshot
 * @param {number} options.concurrency Max concurrent API requests (default: 8)
 * @param {number} options.reservoir Rate limit reservoir (default: 100)
 * @param {number} options.intervalMs Rate limit interval in ms (default: 60000)
 * @param {boolean} options.compress Enable zstd compression (default: false)
 * @param {string[]} options.telemetryIds Optional generation IDs for telemetry
 * @param {string} options.apiKey OpenRouter API key (for telemetry)
 * @param {function} options.onProgress Progress callback for TUI integration
 * @returns {Promise<Object>} Collection summary with metrics and file paths
 */
export async function runCensus(options = {}) {
  const collector = new OpenRouterDataCollector({
    apiClient: {
      apiKey: options.apiKey,
      reservoir: options.reservoir,
      intervalMs: options.intervalMs,
      concurrency: options.concurrency,
      maxRetries: options.maxRetries || 3,
      backoffMs: options.backoffMs || 1000,
    },
    dataWriter: {
      compress: options.compress,
      compressionLevel: options.compressionLevel || 3,
    }
  });
  
  // Forward progress events to callback (for TUI integration)
  if (options.onProgress) {
    const progressEvents = [
      'collectionStarted',
      'phaseStarted', 
      'phaseCompleted',
      'modelsCollected',
      'modelEndpointsCollected',
      'endpointFailed',
      'telemetryCollected',
      'telemetryFailed',
      'requestQueued',
      'requestStarted', 
      'requestCompleted',
      'requestFailed',
      'requestRetry',
      'collectionCompleted',
      'collectionFailed'
    ];
    
    progressEvents.forEach(event => {
      collector.on(event, (data) => options.onProgress(event, data));
    });
  }
  
  try {
    // Execute the complete collection pipeline
    const result = await collector.collectCensus({
      outDir: options.outDir,
      telemetryIds: options.telemetryIds,
    });
    
    // Cleanup
    await collector.shutdown();
    
    return result;
    
  } catch (error) {
    // Ensure cleanup even on failure
    try {
      await collector.shutdown();
    } catch (shutdownError) {
      console.warn('Warning: Collector shutdown failed:', shutdownError.message);
    }
    
    throw error;
  }
}

/**
 * Create a census collector instance for programmatic use
 * Useful for TUI or custom orchestration scenarios
 * 
 * @param {Object} options Configuration options (same as runCensus)
 * @returns {OpenRouterDataCollector} Configured collector instance
 */
export function createCensusCollector(options = {}) {
  return new OpenRouterDataCollector({
    apiClient: {
      apiKey: options.apiKey,
      reservoir: options.reservoir,
      intervalMs: options.intervalMs,
      concurrency: options.concurrency,
      maxRetries: options.maxRetries || 3,
      backoffMs: options.backoffMs || 1000,
    },
    dataWriter: {
      compress: options.compress,
      compressionLevel: options.compressionLevel || 3,
    }
  });
}

/**
 * Utility function to collect only telemetry data (for the 'usage' command)
 * 
 * @param {string[]} generationIds List of generation IDs to fetch
 * @param {Object} options Configuration options
 * @returns {Promise<Object>} Telemetry collection results
 */
export async function collectTelemetry(generationIds, options = {}) {
  if (!options.apiKey) {
    throw new Error('API key required for telemetry collection');
  }
  
  const collector = new OpenRouterDataCollector({
    apiClient: {
      apiKey: options.apiKey,
      reservoir: options.reservoir || 50, // More conservative for telemetry
      intervalMs: options.intervalMs || 60_000,
      concurrency: options.concurrency || 4, // Lower concurrency for auth'd requests
    },
    dataWriter: {
      compress: options.compress,
    }
  });
  
  try {
    // Collect only telemetry data (skip models/endpoints phases)
    const result = await collector._collectTelemetry(generationIds);
    
    if (options.appendFile) {
      // Append to existing telemetry file
      await collector.dataWriter._writeJsonLines(options.appendFile, result.data);
      
      return {
        success: true,
        collected: result.data.length,
        failed: collector.collectionMetrics.telemetryFailed,
        appendedTo: options.appendFile
      };
    } else if (options.outDir) {
      // Write to new snapshot directory
      const writeResult = await collector.dataWriter.writeCollectionData({
        outDir: options.outDir,
        models: [],
        endpoints: [], 
        telemetryData: result.data,
        metrics: collector.collectionMetrics
      });
      
      return {
        success: true,
        collected: result.data.length,
        failed: collector.collectionMetrics.telemetryFailed,
        files: writeResult.files
      };
    } else {
      // Return data only (for programmatic use)
      return {
        success: true,
        data: result.data,
        collected: result.data.length,
        failed: collector.collectionMetrics.telemetryFailed
      };
    }
    
  } finally {
    await collector.shutdown();
  }
}

/**
 * Validate census output directory for completeness and integrity
 * 
 * @param {string} censusDir Path to census output directory
 * @returns {Promise<Object>} Validation results
 */
export async function validateCensusOutput(censusDir) {
  const fs = await import('fs/promises');
  const path = await import('path');
  const crypto = await import('crypto');
  
  try {
    // Check required files exist
    const requiredFiles = [
      'models.jsonl',
      'endpoints.jsonl', 
      'MANIFEST.sha256',
      'FETCH_METADATA.json',
      'CITATION.cff',
      'NOTICE.txt'
    ];
    
    const validation = {
      success: true,
      directory: censusDir,
      files: {},
      checksums: {},
      errors: []
    };
    
    // Verify file existence
    for (const fileName of requiredFiles) {
      const filePath = path.join(censusDir, fileName);
      try {
        const stats = await fs.stat(filePath);
        validation.files[fileName] = {
          exists: true,
          size: stats.size,
          modified: stats.mtime.toISOString()
        };
      } catch (error) {
        validation.files[fileName] = { exists: false };
        validation.errors.push(`Missing required file: ${fileName}`);
        validation.success = false;
      }
    }
    
    // Verify checksums if manifest exists
    if (validation.files['MANIFEST.sha256']?.exists) {
      try {
        const manifestPath = path.join(censusDir, 'MANIFEST.sha256');
        const manifestContent = await fs.readFile(manifestPath, 'utf8');
        
        for (const line of manifestContent.trim().split('\\n')) {
          const [expectedChecksum, fileName] = line.split('  ');
          const filePath = path.join(censusDir, fileName);
          
          try {
            const fileContent = await fs.readFile(filePath);
            const actualChecksum = crypto.createHash('sha256').update(fileContent).digest('hex');
            
            validation.checksums[fileName] = {
              expected: expectedChecksum,
              actual: actualChecksum,
              valid: expectedChecksum === actualChecksum
            };
            
            if (expectedChecksum !== actualChecksum) {
              validation.errors.push(`Checksum mismatch for ${fileName}`);
              validation.success = false;
            }
          } catch (error) {
            validation.checksums[fileName] = {
              expected: expectedChecksum,
              error: error.message,
              valid: false
            };
            validation.errors.push(`Could not verify checksum for ${fileName}: ${error.message}`);
            validation.success = false;
          }
        }
      } catch (error) {
        validation.errors.push(`Could not read manifest: ${error.message}`);
        validation.success = false;
      }
    }
    
    return validation;
    
  } catch (error) {
    return {
      success: false,
      directory: censusDir,
      error: error.message,
      errors: [error.message]
    };
  }
}
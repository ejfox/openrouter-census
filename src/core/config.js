/**
 * Environment configuration and validation
 * Built like a solid engine - checks everything before it starts
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Get configuration from environment with sensible defaults
 * @returns {Object} Configuration object
 */
export function getConfig() {
  const config = {
    // API Configuration
    openRouterApiKey: process.env.OPENROUTER_API_KEY || null,
    openRouterBaseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    
    // Rate limiting (Bottleneck) - conservative defaults
    reservoir: parseInt(process.env.CENSUS_RESERVOIR) || 100,
    intervalMs: parseInt(process.env.CENSUS_INTERVAL_MS) || 60_000,
    maxConcurrency: parseInt(process.env.CENSUS_MAX_CONCURRENCY) || 8,
    
    // Request configuration
    requestTimeout: parseInt(process.env.CENSUS_TIMEOUT_MS) || 30_000,
    retryAttempts: parseInt(process.env.CENSUS_RETRY_ATTEMPTS) || 3,
    retryDelayMs: parseInt(process.env.CENSUS_RETRY_DELAY_MS) || 1000,
    
    // Output configuration
    defaultOutputDir: process.env.CENSUS_OUTPUT_DIR || join(process.cwd(), 'artifacts'),
    compressionEnabled: process.env.CENSUS_COMPRESS === 'true',
    
    // User agent for requests
    userAgent: `openrouter-census/1.0.0 (Node.js ${process.version})`,
    
    // Project root for schema files, etc.
    projectRoot: join(__dirname, '../..')
  };
  
  // Validate critical settings
  if (config.reservoir <= 0) {
    throw new Error('CENSUS_RESERVOIR must be positive');
  }
  
  if (config.intervalMs <= 0) {
    throw new Error('CENSUS_INTERVAL_MS must be positive');
  }
  
  if (config.maxConcurrency <= 0) {
    throw new Error('CENSUS_MAX_CONCURRENCY must be positive');
  }
  
  return config;
}

/**
 * Get current timestamp in ISO format
 * @returns {string} ISO timestamp
 */
export function getCurrentTimestamp() {
  return new Date().toISOString();
}

/**
 * Get today's date in YYYY-MM-DD format for output directories
 * @returns {string} Date string
 */
export function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Validate API key is present when needed
 * @param {boolean} requireApiKey - Whether API key is required
 */
export function validateApiKey(requireApiKey = false) {
  const config = getConfig();
  if (requireApiKey && !config.openRouterApiKey) {
    throw new Error(
      'OPENROUTER_API_KEY environment variable is required for this operation'
    );
  }
}
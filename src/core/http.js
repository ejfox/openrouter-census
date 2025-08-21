/**
 * HTTP client with retry logic and proper error handling
 * Built like a reliable tool - handles the rough stuff gracefully
 */

import fetch from 'node-fetch';
import { getConfig, getCurrentTimestamp } from './config.js';

/**
 * Make an HTTP request with retry logic
 * @param {string} url - URL to fetch
 * @param {Object} options - Request options
 * @returns {Promise<Object>} Response data and metadata
 */
export async function makeRequest(url, options = {}) {
  const config = getConfig();
  const startTime = Date.now();
  
  const requestOptions = {
    method: 'GET',
    timeout: config.requestTimeout,
    headers: {
      'User-Agent': config.userAgent,
      'Accept': 'application/json',
      ...options.headers
    },
    ...options
  };
  
  // Add API key if available and needed
  if (config.openRouterApiKey && url.includes('openrouter.ai')) {
    requestOptions.headers['Authorization'] = `Bearer ${config.openRouterApiKey}`;
  }
  
  let lastError;
  
  // Retry logic - like checking the engine a few times before giving up
  for (let attempt = 1; attempt <= config.retryAttempts; attempt++) {
    try {
      const response = await fetch(url, requestOptions);
      const endTime = Date.now();
      
      // Collect response metadata
      const metadata = {
        url,
        method: requestOptions.method,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        attempt,
        duration: endTime - startTime,
        timestamp: getCurrentTimestamp()
      };
      
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
        error.status = response.status;
        error.response = response;
        error.metadata = metadata;
        
        // Don't retry on client errors (4xx)
        if (response.status >= 400 && response.status < 500) {
          throw error;
        }
        
        lastError = error;
        
        // Exponential backoff for server errors
        if (attempt < config.retryAttempts) {
          const delay = config.retryDelayMs * Math.pow(2, attempt - 1);
          console.log(`⏳ Retrying ${url} in ${delay}ms (attempt ${attempt + 1}/${config.retryAttempts})`);
          await sleep(delay);
          continue;
        }
        
        throw error;
      }
      
      // Parse JSON response
      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        const error = new Error(`Failed to parse JSON response: ${parseError.message}`);
        error.metadata = metadata;
        throw error;
      }
      
      return {
        data,
        metadata
      };
      
    } catch (error) {
      lastError = error;
      
      // Don't retry on certain errors
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw error;
      }
      
      if (attempt < config.retryAttempts) {
        const delay = config.retryDelayMs * Math.pow(2, attempt - 1);
        console.log(`⏳ Network error, retrying ${url} in ${delay}ms (attempt ${attempt + 1}/${config.retryAttempts})`);
        await sleep(delay);
        continue;
      }
      
      throw lastError;
    }
  }
  
  throw lastError;
}

/**
 * Fetch models from OpenRouter API
 * @returns {Promise<Object>} Models data with metadata
 */
export async function fetchModels() {
  const config = getConfig();
  const url = `${config.openRouterBaseUrl}/models`;
  
  console.log('🔍 Fetching models from OpenRouter...');
  return await makeRequest(url);
}

/**
 * Fetch endpoints for a specific model
 * @param {string} modelId - Model ID (e.g., "meta-llama/llama-3.2-3b-instruct")
 * @returns {Promise<Object>} Endpoints data with metadata
 */
export async function fetchModelEndpoints(modelId) {
  const config = getConfig();
  const url = `${config.openRouterBaseUrl}/models/${modelId}/endpoints`;
  
  console.log(`🔍 Fetching endpoints for ${modelId}...`);
  return await makeRequest(url);
}

/**
 * Fetch generation telemetry data
 * @param {string} generationId - Generation ID
 * @returns {Promise<Object>} Generation data with metadata
 */
export async function fetchGeneration(generationId) {
  const config = getConfig();
  const url = `${config.openRouterBaseUrl}/generation/${generationId}`;
  
  // This requires API key
  if (!config.openRouterApiKey) {
    throw new Error('API key required for fetching generation data');
  }
  
  console.log(`📊 Fetching generation ${generationId}...`);
  return await makeRequest(url);
}

/**
 * Simple sleep function
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise} Resolves after delay
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
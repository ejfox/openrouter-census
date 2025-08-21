/**
 * OpenRouter API Client - Core HTTP layer with rate limiting and error handling
 * 
 * Design principles:
 * - Single responsibility: HTTP operations only
 * - Deterministic behavior: stable ordering, reproducible retries
 * - Graceful degradation: detailed error context for upstream decision-making
 * - Observable: emit events for monitoring and TUI integration
 */

import { EventEmitter } from 'events';
import Bottleneck from 'bottleneck';
import fetch from 'node-fetch';

/**
 * Core API client with integrated rate limiting and error handling
 * 
 * Architecture notes:
 * - Uses Bottleneck for reservoir/interval/concurrency control
 * - Emits events for progress tracking and TUI integration
 * - Returns detailed error context instead of throwing
 * - Maintains request ordering guarantees for reproducibility
 */
export class OpenRouterApiClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.baseUrl = options.baseUrl || 'https://openrouter.ai/api/v1';
    this.apiKey = options.apiKey || process.env.OPENROUTER_API_KEY;
    
    // Rate limiting configuration
    this.limiter = new Bottleneck({
      reservoir: options.reservoir || parseInt(process.env.CENSUS_RESERVOIR) || 100,
      reservoirRefreshInterval: options.intervalMs || parseInt(process.env.CENSUS_INTERVAL_MS) || 60_000,
      reservoirRefreshAmount: options.reservoir || parseInt(process.env.CENSUS_RESERVOIR) || 100,
      maxConcurrent: options.concurrency || parseInt(process.env.CENSUS_MAX_CONCURRENCY) || 8,
      minTime: 100, // Minimum 100ms between requests for politeness
    });
    
    // Request retry configuration
    this.retryConfig = {
      maxAttempts: options.maxRetries || 3,
      backoffMs: options.backoffMs || 1000,
      backoffMultiplier: options.backoffMultiplier || 2,
      retryOn: new Set([429, 500, 502, 503, 504]), // Rate limit + server errors
    };
    
    // Metrics for observability
    this.metrics = {
      requestsQueued: 0,
      requestsInflight: 0,
      requestsCompleted: 0,
      requestsFailed: 0,
      totalRetries: 0,
    };
    
    // Bind event handlers
    this._setupLimiterEvents();
  }
  
  /**
   * Fetch all models from the Models API
   * Returns: { success: boolean, data?: object, error?: Error }
   */
  async fetchModels() {
    return this._makeRequest('/models', 'models');
  }
  
  /**
   * Fetch endpoints for a specific model
   * modelPath: string like "anthropic/claude-3-sonnet"
   * Returns: { success: boolean, data?: object, error?: Error }
   */
  async fetchModelEndpoints(modelPath) {
    return this._makeRequest(`/models/${modelPath}/endpoints`, `endpoints:${modelPath}`);
  }
  
  /**
   * Fetch generation telemetry data
   * generationId: string
   * Returns: { success: boolean, data?: object, error?: Error }
   */
  async fetchGenerationTelemetry(generationId) {
    if (!this.apiKey) {
      return {
        success: false,
        error: new Error('API key required for telemetry data'),
        context: { generationId, requiresAuth: true }
      };
    }
    
    return this._makeRequest(`/generation?id=${generationId}`, `telemetry:${generationId}`);
  }
  
  /**
   * Update rate limiting parameters at runtime (for TUI controls)
   */
  updateRateLimit(params = {}) {
    if (params.reservoir !== undefined) {
      this.limiter.reservoir = params.reservoir;
      this.limiter.reservoirRefreshAmount = params.reservoir;
    }
    if (params.intervalMs !== undefined) {
      this.limiter.reservoirRefreshInterval = params.intervalMs;
    }
    if (params.concurrency !== undefined) {
      this.limiter.maxConcurrent = params.concurrency;
    }
    
    this.emit('rateLimitUpdated', params);
  }
  
  /**
   * Get current limiter status for TUI display
   */
  getLimiterStatus() {
    return {
      reservoir: this.limiter.reservoir,
      reservoirRefreshAmount: this.limiter.reservoirRefreshAmount,
      reservoirRefreshInterval: this.limiter.reservoirRefreshInterval,
      maxConcurrent: this.limiter.maxConcurrent,
      running: this.limiter.running,
      queued: this.limiter.queued,
      ...this.metrics
    };
  }
  
  /**
   * Core HTTP request method with retries and error handling
   * 
   * Design decisions:
   * - Returns result objects instead of throwing (easier error handling upstream)
   * - Detailed error context for debugging and metrics
   * - Preserves HTTP response details for caching/etag support
   */
  async _makeRequest(path, requestId) {
    const url = `${this.baseUrl}${path}`;
    
    this.metrics.requestsQueued++;
    this.emit('requestQueued', { requestId, url });
    
    // Wrap in rate limiter
    return this.limiter.schedule(async () => {
      this.metrics.requestsQueued--;
      this.metrics.requestsInflight++;
      this.emit('requestStarted', { requestId, url });
      
      try {
        const result = await this._attemptRequest(url, requestId);
        
        this.metrics.requestsInflight--;
        if (result.success) {
          this.metrics.requestsCompleted++;
          this.emit('requestCompleted', { requestId, url, statusCode: result.statusCode });
        } else {
          this.metrics.requestsFailed++;
          this.emit('requestFailed', { requestId, url, error: result.error });
        }
        
        return result;
      } catch (error) {
        this.metrics.requestsInflight--;
        this.metrics.requestsFailed++;
        this.emit('requestFailed', { requestId, url, error });
        
        return {
          success: false,
          error,
          context: { requestId, url, timestamp: Date.now() }
        };
      }
    });
  }
  
  /**
   * Single request attempt with retry logic
   */
  async _attemptRequest(url, requestId, attempt = 1) {
    try {
      const headers = {
        'User-Agent': 'openrouter-census/1.0.0',
        'Accept': 'application/json',
      };
      
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }
      
      const response = await fetch(url, {
        headers,
        timeout: 30_000, // 30 second timeout
      });
      
      const responseText = await response.text();
      let data;
      
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        return {
          success: false,
          error: new Error(`Invalid JSON response: ${parseError.message}`),
          context: { 
            requestId, 
            url, 
            statusCode: response.status,
            responseText: responseText.slice(0, 500) // Truncate for logging
          }
        };
      }
      
      // Handle HTTP errors with retry logic
      if (!response.ok) {
        if (this.retryConfig.retryOn.has(response.status) && attempt < this.retryConfig.maxAttempts) {
          const delayMs = this.retryConfig.backoffMs * Math.pow(this.retryConfig.backoffMultiplier, attempt - 1);
          
          this.metrics.totalRetries++;
          this.emit('requestRetry', { 
            requestId, 
            url, 
            attempt, 
            delayMs, 
            statusCode: response.status 
          });
          
          await this._delay(delayMs);
          return this._attemptRequest(url, requestId, attempt + 1);
        }
        
        return {
          success: false,
          error: new Error(`HTTP ${response.status}: ${data.error?.message || 'Request failed'}`),
          context: {
            requestId,
            url,
            statusCode: response.status,
            headers: Object.fromEntries(response.headers.entries()),
            responseData: data,
            finalAttempt: attempt
          }
        };
      }
      
      return {
        success: true,
        data,
        context: {
          requestId,
          url,
          statusCode: response.status,
          headers: Object.fromEntries(response.headers.entries()),
          attempt,
          timestamp: Date.now()
        }
      };
      
    } catch (error) {
      if (attempt < this.retryConfig.maxAttempts) {
        const delayMs = this.retryConfig.backoffMs * Math.pow(this.retryConfig.backoffMultiplier, attempt - 1);
        
        this.metrics.totalRetries++;
        this.emit('requestRetry', { requestId, url, attempt, delayMs, error: error.message });
        
        await this._delay(delayMs);
        return this._attemptRequest(url, requestId, attempt + 1);
      }
      
      return {
        success: false,
        error,
        context: { requestId, url, finalAttempt: attempt, timestamp: Date.now() }
      };
    }
  }
  
  /**
   * Setup bottleneck event forwarding for observability
   */
  _setupLimiterEvents() {
    this.limiter.on('failed', (error, jobInfo) => {
      this.emit('limiterFailed', { error, jobInfo });
    });
    
    this.limiter.on('retry', (error, jobInfo) => {
      this.emit('limiterRetry', { error, jobInfo });
    });
    
    this.limiter.on('depleted', () => {
      this.emit('rateLimitDepleted');
    });
  }
  
  /**
   * Utility method for delays
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Graceful shutdown - wait for inflight requests
   */
  async shutdown(timeoutMs = 30_000) {
    this.emit('shutdownStarted');
    
    try {
      await this.limiter.stop({ dropWaitingJobs: false, timeout: timeoutMs });
      this.emit('shutdownCompleted');
    } catch (error) {
      this.emit('shutdownFailed', error);
      throw error;
    }
  }
}
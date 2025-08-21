/**
 * Rate limiting with Bottleneck
 * Like a throttle control on a good engine - smooth and predictable
 */

import Bottleneck from 'bottleneck';
import { getConfig } from './config.js';

/**
 * Create a configured Bottleneck instance
 * @param {Object} options - Override options
 * @returns {Bottleneck} Configured limiter
 */
export function createLimiter(options = {}) {
  const config = getConfig();
  
  const limiterOptions = {
    reservoir: options.reservoir || config.reservoir,
    reservoirRefreshInterval: options.intervalMs || config.intervalMs,
    reservoirRefreshAmount: options.reservoir || config.reservoir,
    maxConcurrent: options.maxConcurrency || config.maxConcurrency,
    minTime: 100, // Minimum 100ms between requests
    ...options
  };
  
  const limiter = new Bottleneck(limiterOptions);
  
  // Error handling - don't let rate limiting break everything
  limiter.on('error', (error) => {
    console.error('⚠️  Rate limiter error:', error.message);
  });
  
  // Useful debugging info
  limiter.on('depleted', () => {
    console.log('🚦 Rate limit reservoir depleted, waiting for refresh...');
  });
  
  limiter.on('debug', (message, data) => {
    if (process.env.DEBUG_BOTTLENECK) {
      console.log('🔧 Bottleneck:', message, data);
    }
  });
  
  return limiter;
}

/**
 * Wrap a function with rate limiting
 * @param {Function} fn - Function to wrap
 * @param {Bottleneck} limiter - Limiter instance
 * @returns {Function} Rate-limited function
 */
export function withRateLimit(fn, limiter) {
  return limiter.wrap(fn);
}

/**
 * Get current limiter status
 * @param {Bottleneck} limiter - Limiter to check
 * @returns {Object} Status info
 */
export function getLimiterStatus(limiter) {
  return {
    queued: limiter.queued(),
    running: limiter.running(),
    executedJobs: limiter.executedJobs,
    done: limiter.done,
    reservoir: limiter.reservoir
  };
}

/**
 * Update limiter settings on the fly
 * @param {Bottleneck} limiter - Limiter to update
 * @param {Object} newSettings - New settings
 */
export function updateLimiterSettings(limiter, newSettings) {
  if (newSettings.reservoir !== undefined) {
    limiter.reservoir = newSettings.reservoir;
  }
  
  if (newSettings.maxConcurrent !== undefined) {
    limiter.updateSettings({ 
      maxConcurrent: newSettings.maxConcurrent 
    });
  }
  
  if (newSettings.intervalMs !== undefined) {
    limiter.updateSettings({
      reservoirRefreshInterval: newSettings.intervalMs,
      reservoirRefreshAmount: newSettings.reservoir || limiter.reservoir
    });
  }
}
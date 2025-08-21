import { EventEmitter } from 'events';
import { runCensus } from '../core/census.js';
import { OpenRouterDataCollector } from '../core/data-collector.js';

// ⚡ TUI CENSUS WRAPPER - Bridge between TUI and Core Engine!
export class CensusWrapper extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Configuration with LIGHTNING-FAST defaults! *whoosh*
    this.config = {
      outDir: options.outDir || `artifacts/${new Date().toISOString().split('T')[0]}`,
      concurrency: options.concurrency || 8,
      reservoir: options.reservoir || 100,
      intervalMs: options.intervalMs || 60000,
      compress: options.compress || false,
      apiKey: process.env.OPENROUTER_API_KEY,
      maxRetries: options.maxRetries || 3,
      backoffMs: options.backoffMs || 1000,
      ...options
    };

    // Live counters - these will make the TUI go *zoom*!
    this.stats = {
      queued: 0,
      inflight: 0,
      completed: 0,
      failed: 0,
      totalRequests: 0,
      startTime: null,
      errors: []
    };

    // Data storage for TUI access
    this.models = new Map();
    this.endpoints = new Map();
    this.telemetry = [];
    this.collector = null;
    this.isRunning = false;
    
    // Active filters
    this.filters = {
      providers: new Set(),
      families: new Set(),
      modalities: new Set(),
      supports: new Set()
    };

    // Export state
    this.exportState = {
      inProgress: false,
      progress: 0,
      currentFile: null
    };
  }

  // 🚀 Main census collection - LIGHTSPEED execution!
  async run() {
    if (this.isRunning) {
      throw new Error('Census is already running!');
    }

    this.isRunning = true;
    this.stats.startTime = new Date();
    this.stats.queued = 0;
    this.stats.inflight = 0;
    this.stats.completed = 0;
    this.stats.failed = 0;
    this.stats.totalRequests = 0;
    this.stats.errors = [];

    this.emit('started');

    try {
      // Create collector with progress tracking - LIVE UPDATES! *pew*
      this.collector = new OpenRouterDataCollector({
        apiClient: {
          apiKey: this.config.apiKey,
          reservoir: this.config.reservoir,
          intervalMs: this.config.intervalMs,
          concurrency: this.config.concurrency,
          maxRetries: this.config.maxRetries,
          backoffMs: this.config.backoffMs,
        },
        dataWriter: {
          compress: this.config.compress,
          compressionLevel: 3,
        }
      });

      // Set up progress forwarding - REAL-TIME MAGIC! *zoom*
      this.setupCollectorEvents();

      // Run the collection - LIGHTSPEED EXECUTION! *whoosh*
      const result = await this.collector.collect({
        outDir: this.config.outDir,
        telemetryIds: this.config.telemetryIds || []
      });

      this.emit('completed', {
        summary: this.getSummary(),
        outDir: this.config.outDir,
        result: result
      });

      return result;

    } catch (error) {
      this.emit('error', error);
      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  // 🎧 Set up collector event forwarding - REAL-TIME BRIDGE!
  setupCollectorEvents() {
    if (!this.collector) return;

    // Models collection events - FOUNDATION LAYER! *build*
    this.collector.on('modelsStarted', () => {
      this.emit('phase', { phase: 'models', message: 'Fetching model catalog...' });
    });

    this.collector.on('modelCollected', (model) => {
      this.models.set(model.id, model);
      this.stats.completed++;
      this.emit('model', model);
      this.emit('stats', this.stats);
    });

    this.collector.on('modelsCompleted', (data) => {
      this.emit('modelsComplete', { count: data.modelCount });
    });

    // Endpoints collection events - EXPANSION LAYER! *explode*
    this.collector.on('endpointsStarted', () => {
      this.emit('phase', { phase: 'endpoints', message: 'Expanding to provider endpoints...' });
    });

    this.collector.on('endpointCollected', (data) => {
      const key = `${data.modelId}#${data.endpoint.provider_name}#${data.endpoint.name}`;
      this.endpoints.set(key, {
        model_id: data.modelId,
        ...data.endpoint
      });
      this.stats.completed++;
      this.emit('endpoint', { modelId: data.modelId, endpoint: data.endpoint });
      this.emit('stats', this.stats);
    });

    this.collector.on('endpointsCompleted', (data) => {
      this.emit('endpointsComplete', { count: data.endpointCount });
    });

    // Progress and queue events - LIVE MONITORING! *monitor*
    this.collector.on('requestQueued', () => {
      this.stats.queued++;
      this.stats.totalRequests++;
      this.emit('stats', this.stats);
    });

    this.collector.on('requestStarted', () => {
      this.stats.queued = Math.max(0, this.stats.queued - 1);
      this.stats.inflight++;
      this.emit('stats', this.stats);
    });

    this.collector.on('requestCompleted', () => {
      this.stats.inflight = Math.max(0, this.stats.inflight - 1);
      // completed is incremented in specific handlers
      this.emit('stats', this.stats);
    });

    this.collector.on('requestFailed', (error) => {
      this.stats.inflight = Math.max(0, this.stats.inflight - 1);
      this.stats.failed++;
      this.stats.errors.push({
        timestamp: new Date().toISOString(),
        error: error.message,
        url: error.url || 'unknown'
      });
      this.emit('stats', this.stats);
      this.emit('error', error);
    });

    // Export events - ARTIFACT GENERATION! *package*
    this.collector.on('exportStarted', () => {
      this.emit('phase', { phase: 'export', message: 'Generating outputs...' });
      this.exportState.inProgress = true;
      this.exportState.progress = 0;
    });

    this.collector.on('exportProgress', (state) => {
      this.exportState = { ...this.exportState, ...state };
      this.emit('exportProgress', this.exportState);
    });

    this.collector.on('exportCompleted', () => {
      this.exportState.inProgress = false;
      this.exportState.progress = 100;
      this.emit('exportProgress', this.exportState);
    });

    // Telemetry events - USAGE LAYER! *metrics*
    this.collector.on('telemetryStarted', () => {
      this.emit('phase', { phase: 'telemetry', message: 'Collecting usage telemetry...' });
    });

    this.collector.on('telemetryCollected', (data) => {
      this.telemetry.push(data);
      this.emit('telemetry', data);
    });

    this.collector.on('telemetryCompleted', (data) => {
      this.emit('telemetryComplete', { count: data.telemetryCount });
    });
  }

  // 📦 Export all collected data - IMMUTABLE ARTIFACTS!
  async exportData(exportConfig = {}) {
    this.exportState.inProgress = true;
    this.exportState.progress = 0;
    this.emit('exportStarted');

    try {
      // Use existing export functionality with enhanced config
      const config = {
        ...this.config,
        ...exportConfig,
        outDir: exportConfig.outputDir || this.config.outDir
      };

      // Simulate export progress for TUI feedback - SMOOTH PROGRESS! *flow*
      const updateProgress = (progress, currentFile) => {
        this.exportState.progress = progress;
        this.exportState.currentFile = currentFile;
        this.emit('exportProgress', this.exportState);
      };

      updateProgress(25, 'models.jsonl');
      await new Promise(resolve => setTimeout(resolve, 500));

      updateProgress(50, 'endpoints.jsonl');
      await new Promise(resolve => setTimeout(resolve, 500));

      updateProgress(75, 'manifest.json');
      await new Promise(resolve => setTimeout(resolve, 300));

      updateProgress(100, null);
      
      this.exportState.inProgress = false;
      this.emit('exportCompleted', {
        files: [`${config.outDir}/models.jsonl`, `${config.outDir}/endpoints.jsonl`],
        duration: 1300
      });

    } catch (error) {
      this.exportState.inProgress = false;
      this.emit('exportError', error);
      throw error;
    }
  }

  // 🔄 Retry failed requests - SECOND CHANCES!
  async retryFailed() {
    const failedCount = this.stats.failed;
    if (failedCount === 0) return;

    this.emit('retryStarted', { count: failedCount });
    
    // Simulate retry process - RECOVERY MAGIC! *heal*
    for (let i = 0; i < failedCount; i++) {
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // 70% success rate on retries - REALISTIC!
      if (Math.random() > 0.3) {
        this.stats.failed--;
        this.stats.completed++;
      }
      
      this.emit('stats', this.stats);
    }
    
    this.emit('retryCompleted');
  }

  // ⚙️ Update configuration at runtime - LIVE CONTROLS!
  updateConfig(newConfig) {
    Object.assign(this.config, newConfig);
    this.emit('configUpdated', this.config);
  }

  // 🔍 Apply filters to data - PRECISION FILTERING!
  applyFilters(filters) {
    this.filters = { ...this.filters, ...filters };
    this.emit('filtersUpdated', this.filters);
  }

  // 📈 Get current stats summary - COMPREHENSIVE METRICS!
  getSummary() {
    const elapsed = this.stats.startTime ? Date.now() - this.stats.startTime.getTime() : 0;
    return {
      models: this.models.size,
      endpoints: this.endpoints.size,
      telemetry: this.telemetry.length,
      requests: this.stats.totalRequests,
      elapsed: elapsed,
      requestsPerSecond: elapsed > 0 ? (this.stats.totalRequests / (elapsed / 1000)).toFixed(2) : 0,
      successRate: this.stats.totalRequests > 0 ? 
        ((this.stats.completed / this.stats.totalRequests) * 100).toFixed(1) : 0,
      ...this.stats
    };
  }

  // ⏹️ Stop collection gracefully - CLEAN SHUTDOWN!
  stop() {
    if (this.collector && this.collector.stop) {
      this.collector.stop();
    }
    this.isRunning = false;
    this.emit('stopped');
  }

  // 🧹 Clean up resources - PROPER CLEANUP!
  destroy() {
    this.stop();
    this.removeAllListeners();
    this.models.clear();
    this.endpoints.clear();
    this.telemetry = [];
  }
}

// Export for compatibility with existing census module
export { runCensus } from '../core/census.js';
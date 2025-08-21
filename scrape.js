#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import Bottleneck from 'bottleneck';
import fetch from 'node-fetch';
import chalk from 'chalk';
import { createHash } from 'crypto';

// Configuration from environment
const config = {
  apiKey: process.env.OPENROUTER_API_KEY || '',
  baseUrl: 'https://openrouter.ai/api/v1',
  outputDir: process.env.OUTPUT_DIR || `artifacts/${new Date().toISOString().split('T')[0]}`,
  
  // Rate limiting - VERY conservative (OpenRouter free tier is 20/min)
  reservoir: parseInt(process.env.CENSUS_RESERVOIR) || 15,  // 15/min vs OpenRouter's 20/min
  intervalMs: parseInt(process.env.CENSUS_INTERVAL_MS) || 60000,
  maxConcurrency: parseInt(process.env.CENSUS_MAX_CONCURRENCY) || 2,  // Very conservative
  
  // Resume/state
  stateFile: '.scrape-state.json',
  resumeFromFailure: true
};

// Rate limiter
const limiter = new Bottleneck({
  reservoir: config.reservoir,
  reservoirRefreshAmount: config.reservoir,
  reservoirRefreshInterval: config.intervalMs,
  maxConcurrent: config.maxConcurrency,
  minTime: 500 // 500ms between requests (extra politeness)
});

// State management for resume functionality
let state = {
  modelsComplete: false,
  modelsData: [],
  startTime: null,
  lastSave: null,
  errors: []
};

// Stats
let stats = {
  modelsRequests: 0,
  errors: 0,
  started: Date.now()
};

// HTTP client with proper headers
async function makeRequest(url, options = {}) {
  const headers = {
    'User-Agent': 'openrouter-census/1.0.0 (academic research)',
    'Accept': 'application/json',
    ...options.headers
  };
  
  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  try {
    const response = await fetch(url, { ...options, headers });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    return { success: true, data, status: response.status };
  } catch (error) {
    stats.errors++;
    state.errors.push({
      url,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    return { success: false, error: error.message };
  }
}

// Save state for resume capability
async function saveState() {
  try {
    await fs.writeFile(config.stateFile, JSON.stringify(state, null, 2));
    state.lastSave = Date.now();
    console.log(chalk.dim('State saved'));
  } catch (error) {
    console.error(chalk.red('Failed to save state:'), error.message);
  }
}

// Load previous state
async function loadState() {
  try {
    const stateData = await fs.readFile(config.stateFile, 'utf8');
    const loadedState = JSON.parse(stateData);
    
    // Merge with defaults
    state = { ...state, ...loadedState };
    console.log(chalk.green('Resumed from previous state'));
    console.log(chalk.dim(`Models: ${state.modelsComplete ? 'complete' : 'pending'}`));
  } catch (error) {
    console.log(chalk.yellow('Starting fresh (no previous state)'));
  }
}

// Ensure output directory exists
async function ensureOutputDir() {
  try {
    await fs.mkdir(config.outputDir, { recursive: true });
    console.log(chalk.blue(`Output directory: ${config.outputDir}`));
  } catch (error) {
    console.error(chalk.red('Failed to create output directory:'), error.message);
    process.exit(1);
  }
}

// Fetch all models
async function fetchModels() {
  if (state.modelsComplete) {
    console.log(chalk.green('Models already fetched, skipping...'));
    return;
  }

  console.log(chalk.blue('Fetching models...'));
  
  const result = await limiter.schedule(() => 
    makeRequest(`${config.baseUrl}/models`)
  );
  
  if (!result.success) {
    console.error(chalk.red('Failed to fetch models:'), result.error);
    return;
  }

  state.modelsData = result.data.data || [];
  state.modelsComplete = true;
  stats.modelsRequests = 1;
  
  console.log(chalk.green(`✓ Fetched ${state.modelsData.length} models`));
  await saveState();
}


// Write JSONL file
async function writeJSONL(filename, data) {
  const filepath = path.join(config.outputDir, filename);
  const lines = data.map(item => JSON.stringify(item)).join('\n');
  await fs.writeFile(filepath, lines);
  console.log(chalk.green(`✓ Wrote ${data.length} records to ${filename}`));
}

// Generate SHA-256 checksum
async function generateChecksum(filename) {
  const filepath = path.join(config.outputDir, filename);
  try {
    const content = await fs.readFile(filepath);
    const hash = createHash('sha256').update(content).digest('hex');
    return `${hash}  ${filename}`;
  } catch (error) {
    return `# Error reading ${filename}: ${error.message}`;
  }
}

// Write manifest and metadata
async function writeManifest() {
  const files = ['models.jsonl'];
  const checksums = [];
  
  for (const file of files) {
    checksums.push(await generateChecksum(file));
  }
  
  // Write manifest
  await fs.writeFile(
    path.join(config.outputDir, 'MANIFEST.sha256'),
    checksums.join('\n')
  );
  
  // Write metadata
  const metadata = {
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    models_count: state.modelsData.length,
    requests_made: stats.modelsRequests,
    errors: stats.errors,
    duration_ms: Date.now() - stats.started,
    rate_limit_config: {
      reservoir: config.reservoir,
      interval_ms: config.intervalMs,
      max_concurrency: config.maxConcurrency
    }
  };
  
  await fs.writeFile(
    path.join(config.outputDir, 'FETCH_METADATA.json'),
    JSON.stringify(metadata, null, 2)
  );
  
  console.log(chalk.green('✓ Manifest and metadata written'));
}

// Progress display (simplified for models-only)
function showProgress() {
  const elapsed = ((Date.now() - stats.started) / 1000).toFixed(0);
  const rate = stats.modelsRequests / (elapsed / 60) || 0;
  
  console.log(chalk.blue(`Status: ${state.modelsData.length} models fetched | ${stats.modelsRequests} requests | ${rate.toFixed(1)} req/min | ${stats.errors} errors`));
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log(chalk.yellow('\nGraceful shutdown...'));
  await saveState();
  console.log(chalk.green('State saved. Resume with the same command.'));
  process.exit(0);
});

// Progress timer
const progressTimer = setInterval(showProgress, 10000); // Every 10 seconds

// Main execution
async function main() {
  console.log(chalk.bold.blue('OpenRouter Census Scraper'));
  console.log(chalk.dim(`Rate limit: ${config.reservoir} requests per ${config.intervalMs/1000}s, ${config.maxConcurrency} concurrent`));
  
  state.startTime = Date.now();
  
  try {
    await ensureOutputDir();
    await loadState();
    
    // Step 1: Fetch models
    await fetchModels();
    
    if (state.modelsData.length === 0) {
      console.error(chalk.red('No models found, exiting'));
      return;
    }
    
    clearInterval(progressTimer);
    
    // Step 2: Write outputs
    console.log(chalk.blue('Writing outputs...'));
    await writeJSONL('models.jsonl', state.modelsData);
    await writeManifest();
    
    // Clean up state file
    try {
      await fs.unlink(config.stateFile);
    } catch (error) {
      // Ignore cleanup errors
    }
    
    const duration = ((Date.now() - stats.started) / 1000).toFixed(0);
    console.log(chalk.green.bold(`✓ Census complete in ${duration}s!`));
    console.log(chalk.green(`Models: ${state.modelsData.length}`));
    console.log(chalk.green(`Output: ${config.outputDir}`));
    
    if (stats.errors > 0) {
      console.log(chalk.yellow(`⚠ ${stats.errors} errors occurred`));
    }
    
  } catch (error) {
    console.error(chalk.red('Fatal error:'), error.message);
    await saveState();
    process.exit(1);
  }
}

main().catch(console.error);
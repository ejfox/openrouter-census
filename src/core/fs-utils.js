/**
 * File system utilities for artifact management
 * Like organizing a proper tool shed - everything in its place
 */

import { promises as fs } from 'fs';
import { createWriteStream, createReadStream } from 'fs';
import { join, dirname } from 'path';
import { createHash } from 'crypto';
import { pipeline } from 'stream/promises';
import { getCurrentTimestamp, getTodayString } from './config.js';

/**
 * Ensure directory exists, create if needed
 * @param {string} dirPath - Directory path
 */
export async function ensureDir(dirPath) {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (error) {
    if (error.code !== 'EEXIST') {
      throw error;
    }
  }
}

/**
 * Write data to a JSONL file (one JSON object per line)
 * @param {string} filePath - File path
 * @param {Array} data - Array of objects to write
 * @param {boolean} append - Whether to append or overwrite
 */
export async function writeJsonl(filePath, data, append = false) {
  await ensureDir(dirname(filePath));
  
  const lines = data.map(item => JSON.stringify(item)).join('\n');
  const content = append ? '\n' + lines : lines;
  
  if (append) {
    await fs.appendFile(filePath, content);
  } else {
    await fs.writeFile(filePath, content);
  }
  
  console.log(`📝 Wrote ${data.length} records to ${filePath}`);
}

/**
 * Read data from a JSONL file
 * @param {string} filePath - File path
 * @returns {Promise<Array>} Array of parsed objects
 */
export async function readJsonl(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return content
      .split('\n')
      .filter(line => line.trim())
      .map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * Write JSON data to file with pretty formatting
 * @param {string} filePath - File path
 * @param {*} data - Data to write
 */
export async function writeJson(filePath, data) {
  await ensureDir(dirname(filePath));
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  console.log(`📝 Wrote JSON to ${filePath}`);
}

/**
 * Calculate SHA-256 hash of a file
 * @param {string} filePath - File path
 * @returns {Promise<string>} Hex hash
 */
export async function calculateFileHash(filePath) {
  const hash = createHash('sha256');
  const stream = createReadStream(filePath);
  
  await pipeline(stream, hash);
  return hash.digest('hex');
}

/**
 * Create manifest file with checksums
 * @param {string} outputDir - Output directory
 * @param {Array<string>} filePaths - Relative file paths to include
 */
export async function createManifest(outputDir, filePaths) {
  const manifest = {};
  
  for (const filePath of filePaths) {
    const fullPath = join(outputDir, filePath);
    try {
      const hash = await calculateFileHash(fullPath);
      manifest[filePath] = hash;
      console.log(`🔧 Added ${filePath} to manifest (${hash.substring(0, 8)}...)`);
    } catch (error) {
      console.warn(`⚠️  Could not hash ${filePath}:`, error.message);
    }
  }
  
  const manifestPath = join(outputDir, 'MANIFEST.sha256');
  await writeJson(manifestPath, manifest);
  
  return manifest;
}

/**
 * Create metadata file with fetch information
 * @param {string} outputDir - Output directory
 * @param {Object} metadata - Metadata to write
 */
export async function writeFetchMetadata(outputDir, metadata) {
  const metadataPath = join(outputDir, 'FETCH_METADATA.json');
  const enrichedMetadata = {
    ...metadata,
    timestamp: getCurrentTimestamp(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch
  };
  
  await writeJson(metadataPath, enrichedMetadata);
}

/**
 * Create citation file (CITATION.cff)
 * @param {string} outputDir - Output directory
 * @param {Object} options - Citation options
 */
export async function createCitation(outputDir, options = {}) {
  const today = getTodayString();
  const citation = `cff-version: 1.2.0
message: "If you use this dataset, please cite it as below."
type: dataset
title: "OpenRouter Model Census - ${today}"
authors:
  - family-names: "OpenRouter Census Team"
date-released: "${today}"
version: "1.0.0"
abstract: "A reproducible, academically-citable census of every model and endpoint on OpenRouter, capturing all public metadata and per-endpoint details."
keywords:
  - "artificial intelligence"
  - "language models" 
  - "api census"
  - "openrouter"
license: "MIT"
repository-code: "https://github.com/yourorg/openrouter-census"
${options.doi ? `doi: "${options.doi}"` : '# doi: "10.placeholder/your-doi"'}
`;

  const citationPath = join(outputDir, 'CITATION.cff');
  await fs.writeFile(citationPath, citation);
  console.log(`📄 Created citation file: ${citationPath}`);
}

/**
 * Create notice file with licensing information
 * @param {string} outputDir - Output directory
 */
export async function createNotice(outputDir) {
  const notice = `OPENROUTER MODEL CENSUS - LICENSE AND TERMS NOTICE

This dataset was collected from publicly available OpenRouter APIs.

Code License: MIT (see package.json)
Data License: The data contained in this census inherits the terms and conditions
from the OpenRouter API and the respective model providers.

API Documentation Sources (accessed ${getCurrentTimestamp()}):
- OpenRouter API: https://openrouter.ai/docs/api-reference
- Models API: https://openrouter.ai/docs/models  
- Endpoints API: https://openrouter.ai/docs/api-reference/list-endpoints-for-a-model
- Usage API: https://openrouter.ai/docs/api-reference/overview

Terms of Use:
- Respect OpenRouter's rate limits and terms of service
- Individual model usage is subject to each provider's terms
- This dataset is for research and analysis purposes
- Commercial use should verify compliance with all applicable terms

Data Provenance:
- All data collected via official OpenRouter public APIs
- No private or restricted information included
- Timestamps and metadata preserved for reproducibility
- No modification of original API responses

For questions about licensing or terms, consult:
1. OpenRouter documentation: https://openrouter.ai/docs
2. Individual model provider terms (linked in API responses)
3. This project's MIT license for the collection code
`;

  const noticePath = join(outputDir, 'NOTICE.txt');
  await fs.writeFile(noticePath, notice);
  console.log(`📄 Created notice file: ${noticePath}`);
}

/**
 * Get file size in bytes
 * @param {string} filePath - File path
 * @returns {Promise<number>} File size in bytes
 */
export async function getFileSize(filePath) {
  try {
    const stats = await fs.stat(filePath);
    return stats.size;
  } catch {
    return 0;
  }
}

/**
 * Format bytes as human readable string
 * @param {number} bytes - Bytes
 * @returns {string} Formatted string
 */
export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
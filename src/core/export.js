import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import parquet from 'parquetjs';
import { getAllSchemas } from './validation.js';

/**
 * 🔮 SAGE's Sacred Export Rituals
 * 
 * Final transmutation ceremonies that transform our collected knowledge
 * into immutable offerings for future scholars and data alchemists.
 * Each output file is blessed with checksums and provenance tracking.
 */

export class DataExporter {
  constructor(outputDir) {
    this.outputDir = outputDir;
    this.manifest = {
      files: {},
      schemas: {},
      generated: new Date().toISOString(),
      version: '1.0.0'
    };
  }

  /**
   * Export data as JSONL (JSON Lines) format
   */
  async exportJSONL(filename, data) {
    const filepath = path.join(this.outputDir, filename);
    
    console.log(`📝 Exporting ${data.length} records to ${filename}...`);
    
    const lines = data.map(item => JSON.stringify(item)).join('\\n');
    await fs.writeFile(filepath, lines, 'utf-8');
    
    // Calculate checksum and store in manifest
    const checksum = await this.calculateChecksum(filepath);
    this.manifest.files[filename] = {
      path: filepath,
      size: (await fs.stat(filepath)).size,
      records: data.length,
      format: 'jsonl',
      checksum,
      generated: new Date().toISOString()
    };
    
    console.log(`✅ Exported ${filename} (${data.length} records, ${checksum.substring(0, 8)}...)`);
  }

  /**
   * Export data as Parquet format
   */
  async exportParquet(filename, data) {
    const filepath = path.join(this.outputDir, filename);
    
    console.log(`🗃️  Exporting ${data.length} records to ${filename}...`);
    
    try {
      // Define Parquet schema based on the first record
      if (data.length === 0) {
        console.log('⚠️  No data to export to Parquet');
        return;
      }
      
      const schema = this.inferParquetSchema(data[0]);
      const writer = await parquet.ParquetWriter.openFile(schema, filepath);
      
      // Write all records
      for (const record of data) {
        await writer.appendRow(this.flattenRecord(record));
      }
      
      await writer.close();
      
      // Calculate checksum and store in manifest
      const checksum = await this.calculateChecksum(filepath);
      this.manifest.files[filename] = {
        path: filepath,
        size: (await fs.stat(filepath)).size,
        records: data.length,
        format: 'parquet',
        checksum,
        generated: new Date().toISOString()
      };
      
      console.log(`✅ Exported ${filename} (${data.length} records, ${checksum.substring(0, 8)}...)`);
      
    } catch (error) {
      console.error(`💥 Failed to export Parquet file ${filename}:`, error.message);
      // Fallback to JSONL
      console.log(`🔄 Falling back to JSONL export...`);
      await this.exportJSONL(filename.replace('.parquet', '.jsonl'), data);
    }
  }

  /**
   * Infer Parquet schema from data structure
   */
  inferParquetSchema(record, prefix = '') {
    const schema = new parquet.ParquetSchema({});
    
    const addField = (key, value, path = '') => {
      const fieldPath = path ? `${path}.${key}` : key;
      
      if (value === null || value === undefined) {
        schema[fieldPath] = { type: 'UTF8', optional: true };
      } else if (typeof value === 'string') {
        schema[fieldPath] = { type: 'UTF8', optional: true };
      } else if (typeof value === 'number') {
        schema[fieldPath] = Number.isInteger(value) ? 
          { type: 'INT64', optional: true } : 
          { type: 'DOUBLE', optional: true };
      } else if (typeof value === 'boolean') {
        schema[fieldPath] = { type: 'BOOLEAN', optional: true };
      } else if (Array.isArray(value)) {
        schema[fieldPath] = { type: 'UTF8', optional: true }; // Store as JSON string
      } else if (typeof value === 'object') {
        // Flatten nested objects
        for (const [nestedKey, nestedValue] of Object.entries(value)) {
          addField(nestedKey, nestedValue, fieldPath);
        }
      }
    };
    
    for (const [key, value] of Object.entries(record)) {
      addField(key, value);
    }
    
    return new parquet.ParquetSchema(schema);
  }

  /**
   * Flatten nested record for Parquet export
   */
  flattenRecord(record, prefix = '') {
    const flattened = {};
    
    for (const [key, value] of Object.entries(record)) {
      const fieldKey = prefix ? `${prefix}.${key}` : key;
      
      if (value === null || value === undefined) {
        flattened[fieldKey] = null;
      } else if (Array.isArray(value) || (typeof value === 'object' && value !== null && Object.keys(value).length > 10)) {
        // Store arrays and complex objects as JSON strings
        flattened[fieldKey] = JSON.stringify(value);
      } else if (typeof value === 'object' && value !== null) {
        // Recursively flatten simple objects
        const nested = this.flattenRecord(value, fieldKey);
        Object.assign(flattened, nested);
      } else {
        flattened[fieldKey] = value;
      }
    }
    
    return flattened;
  }

  /**
   * Export all JSON schemas to the output directory
   */
  async exportSchemas() {
    console.log('📋 Exporting schemas...');
    
    const schemaDir = path.join(this.outputDir, 'schema');
    await fs.mkdir(schemaDir, { recursive: true });
    
    const schemas = await getAllSchemas();
    
    for (const schemaInfo of schemas) {
      if (schemaInfo.error) {
        console.warn(`⚠️  Skipping schema ${schemaInfo.name}: ${schemaInfo.error}`);
        continue;
      }
      
      const sourceFile = path.resolve(`schema/${schemaInfo.name}.schema.json`);
      const targetFile = path.join(schemaDir, `${schemaInfo.name}.schema.json`);
      
      try {
        await fs.copyFile(sourceFile, targetFile);
        
        const checksum = await this.calculateChecksum(targetFile);
        this.manifest.schemas[schemaInfo.name] = {
          file: `schema/${schemaInfo.name}.schema.json`,
          id: schemaInfo.id,
          title: schemaInfo.title,
          checksum
        };
        
      } catch (error) {
        console.warn(`⚠️  Failed to copy schema ${schemaInfo.name}:`, error.message);
      }
    }
    
    console.log(`✅ Exported ${Object.keys(this.manifest.schemas).length} schemas`);
  }

  /**
   * Generate and export manifest with checksums
   */
  async exportManifest() {
    console.log('📋 Generating manifest...');
    
    const manifestPath = path.join(this.outputDir, 'MANIFEST.sha256');
    
    const lines = [];
    for (const [filename, info] of Object.entries(this.manifest.files)) {
      lines.push(`${info.checksum}  ${filename}`);
    }
    
    for (const [schemaName, info] of Object.entries(this.manifest.schemas)) {
      lines.push(`${info.checksum}  ${info.file}`);
    }
    
    await fs.writeFile(manifestPath, lines.join('\\n') + '\\n', 'utf-8');
    
    // Also export detailed manifest as JSON
    const detailedManifest = path.join(this.outputDir, 'MANIFEST.json');
    await fs.writeFile(detailedManifest, JSON.stringify(this.manifest, null, 2), 'utf-8');
    
    console.log(`✅ Generated manifest with ${lines.length} files`);
  }

  /**
   * Export metadata about the collection process
   */
  async exportMetadata(metadata) {
    console.log('📊 Exporting metadata...');
    
    const metadataPath = path.join(this.outputDir, 'FETCH_METADATA.json');
    
    const fullMetadata = {
      collection: {
        timestamp: new Date().toISOString(),
        tool: 'openrouter-census',
        version: '1.0.0',
        environment: {
          node: process.version,
          platform: process.platform,
          arch: process.arch
        }
      },
      openrouter: {
        endpoints: [
          'https://openrouter.ai/api/v1/models',
          'https://openrouter.ai/api/v1/models/:author/:slug/endpoints'
        ],
        userAgent: 'openrouter-census/1.0.0 (Academic Research)'
      },
      manifest: this.manifest,
      ...metadata
    };
    
    await fs.writeFile(metadataPath, JSON.stringify(fullMetadata, null, 2), 'utf-8');
    
    const checksum = await this.calculateChecksum(metadataPath);
    this.manifest.files['FETCH_METADATA.json'] = {
      path: metadataPath,
      size: (await fs.stat(metadataPath)).size,
      format: 'json',
      checksum,
      generated: new Date().toISOString()
    };
    
    console.log('✅ Exported collection metadata');
  }

  /**
   * Export citation file in CFF format
   */
  async exportCitation() {
    console.log('📄 Generating citation...');
    
    const citationPath = path.join(this.outputDir, 'CITATION.cff');
    const today = new Date().toISOString().split('T')[0];
    
    const citation = `cff-version: 1.2.0
message: "If you use this dataset, please cite it as below."
type: dataset
title: "OpenRouter Model and Endpoint Census"
authors:
  - family-names: "OpenRouter Census Team"
version: "${this.manifest.version}"
date-released: "${today}"
url: "https://github.com/yourorg/openrouter-census"
repository-code: "https://github.com/yourorg/openrouter-census"
abstract: >
  A comprehensive, reproducible census of AI models and provider endpoints
  available through OpenRouter, including pricing, capabilities, and metadata.
  Collected using automated scraping with rate limiting and validation.
keywords:
  - "artificial intelligence"
  - "language models"
  - "api census"
  - "openrouter"
  - "model comparison"
license: "MIT"
references:
  - type: website
    title: "OpenRouter API Documentation"
    url: "https://openrouter.ai/docs"
    date-accessed: "${today}"
`;

    await fs.writeFile(citationPath, citation, 'utf-8');
    
    const checksum = await this.calculateChecksum(citationPath);
    this.manifest.files['CITATION.cff'] = {
      path: citationPath,
      size: (await fs.stat(citationPath)).size,
      format: 'cff',
      checksum,
      generated: new Date().toISOString()
    };
    
    console.log('✅ Generated citation file');
  }

  /**
   * Calculate SHA-256 checksum of a file
   */
  async calculateChecksum(filepath) {
    const content = await fs.readFile(filepath);
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * Get current manifest state
   */
  getManifest() {
    return this.manifest;
  }
}
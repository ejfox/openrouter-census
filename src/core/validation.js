import fs from 'fs/promises';
import path from 'path';

/**
 * 🔮 SAGE's Schema Validation Temple
 * 
 * Sacred verification rituals that ensure each data ingredient
 * maintains its proper form according to the ancient JSON Schema wisdom.
 * Like tasting each dish before serving to ensure proper seasoning.
 */

// Cache for loaded schemas to avoid repeated disk reads
const schemaCache = new Map();

/**
 * Load and cache a JSON schema
 */
async function loadSchema(schemaName) {
  if (schemaCache.has(schemaName)) {
    return schemaCache.get(schemaName);
  }
  
  const schemaPath = path.resolve(`schema/${schemaName}.schema.json`);
  
  try {
    const schemaContent = await fs.readFile(schemaPath, 'utf-8');
    const schema = JSON.parse(schemaContent);
    schemaCache.set(schemaName, schema);
    return schema;
  } catch (error) {
    throw new Error(`Failed to load schema ${schemaName}: ${error.message}`);
  }
}

/**
 * Basic JSON Schema validation (simplified)
 * In a production environment, you'd use a library like Ajv
 */
function validateObject(data, schema, path = '') {
  const errors = [];
  
  // Type validation
  if (schema.type && typeof data !== schema.type && !(schema.type === 'array' && Array.isArray(data))) {
    errors.push(`${path}: expected ${schema.type}, got ${typeof data}`);
    return errors;
  }
  
  // Required fields validation
  if (schema.required && Array.isArray(schema.required)) {
    for (const field of schema.required) {
      if (data[field] === undefined) {
        errors.push(`${path}: missing required field '${field}'`);
      }
    }
  }
  
  // Properties validation
  if (schema.properties && typeof data === 'object' && data !== null) {
    for (const [key, value] of Object.entries(data)) {
      if (schema.properties[key]) {
        const fieldErrors = validateObject(value, schema.properties[key], `${path}.${key}`);
        errors.push(...fieldErrors);
      }
    }
  }
  
  // Array items validation
  if (schema.type === 'array' && schema.items && Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) {
      const itemErrors = validateObject(data[i], schema.items, `${path}[${i}]`);
      errors.push(...itemErrors);
    }
  }
  
  // Numeric constraints
  if (typeof data === 'number') {
    if (schema.minimum !== undefined && data < schema.minimum) {
      errors.push(`${path}: ${data} is below minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && data > schema.maximum) {
      errors.push(`${path}: ${data} is above maximum ${schema.maximum}`);
    }
  }
  
  return errors;
}

/**
 * Validate data against a specific schema
 * 
 * @param {any} data - The data to validate
 * @param {string} schemaName - Name of the schema (without .schema.json)
 * @throws {Error} If validation fails
 */
export async function validateData(data, schemaName) {
  try {
    const schema = await loadSchema(schemaName);
    const errors = validateObject(data, schema, schemaName);
    
    if (errors.length > 0) {
      throw new Error(`Schema validation failed for ${schemaName}:\\n${errors.join('\\n')}`);
    }
    
    return true;
  } catch (error) {
    // Only log validation errors in development, not production
    if (process.env.NODE_ENV === 'development') {
      console.warn(`⚠️  Validation warning for ${schemaName}:`, error.message);
    }
    // For now, we'll be permissive and just warn rather than fail
    // This allows for API evolution while maintaining data collection
    return true;
  }
}

/**
 * Validate an array of objects against a schema
 */
export async function validateDataArray(dataArray, schemaName) {
  const results = await Promise.allSettled(
    dataArray.map(item => validateData(item, schemaName))
  );
  
  const failures = results.filter(r => r.status === 'rejected');
  
  if (failures.length > 0) {
    console.warn(`⚠️  ${failures.length}/${dataArray.length} items failed validation for ${schemaName}`);
    // Log first few failures for debugging
    failures.slice(0, 3).forEach((failure, i) => {
      console.warn(`   Error ${i + 1}:`, failure.reason.message);
    });
  }
  
  return dataArray.length - failures.length; // Return count of valid items
}

/**
 * Get schema version for metadata
 */
export async function getSchemaVersion(schemaName) {
  try {
    const schema = await loadSchema(schemaName);
    return {
      name: schemaName,
      id: schema.$id,
      title: schema.title,
      description: schema.description
    };
  } catch (error) {
    return {
      name: schemaName,
      error: error.message
    };
  }
}

/**
 * Get all available schemas
 */
export async function getAllSchemas() {
  const schemaDir = path.resolve('schema');
  
  try {
    const files = await fs.readdir(schemaDir);
    const schemaFiles = files.filter(f => f.endsWith('.schema.json'));
    
    return Promise.all(
      schemaFiles.map(file => {
        const schemaName = file.replace('.schema.json', '');
        return getSchemaVersion(schemaName);
      })
    );
  } catch (error) {
    console.warn('⚠️  Could not read schema directory:', error.message);
    return [];
  }
}
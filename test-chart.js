#!/usr/bin/env node

import * as Plot from '@observablehq/plot';
import { JSDOM } from 'jsdom';

// Simple test to verify Observable Plot works
const jsdom = new JSDOM(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>`);
const document = jsdom.window.document;

// Set global document for Observable Plot
global.document = document;
global.window = jsdom.window;

// Simple test data
const testData = [
  { x: 1, y: 2 },
  { x: 2, y: 4 },
  { x: 3, y: 3 },
  { x: 4, y: 5 }
];

try {
  console.log('Testing Observable Plot...');
  
  const chart = Plot.plot({
    title: "Test Chart",
    width: 400,
    height: 300,
    marks: [
      Plot.dot(testData, { x: "x", y: "y", fill: "steelblue" }),
      Plot.frame()
    ],
    document
  });
  
  console.log('✅ Chart generated successfully!');
  console.log(`Chart HTML length: ${chart.outerHTML.length} characters`);
  
  // Write to file for testing
  const fs = await import('fs/promises');
  await fs.writeFile('test-chart.html', `
<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Test</title></head>
<body>${chart.outerHTML}</body></html>
  `);
  
  console.log('✅ Test chart saved to test-chart.html');
  
} catch (error) {
  console.error('❌ Error:', error.message);
}
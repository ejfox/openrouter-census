#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { startTUI } from './tui/dashboard.js';
import { runCensus } from './core/census.js';

const program = new Command();

program
  .name('openrouter-census')
  .description('🔍 A reproducible, academically-citable census of every model and endpoint on OpenRouter')
  .version('1.0.0');

// Interactive mode - default when no command given
program
  .command('explore')
  .alias('tui')
  .description('🎯 Launch interactive mode to explore models and endpoints')
  .action(async () => {
    console.log(chalk.cyan('🎯 Welcome to OpenRouter Census'));
    console.log(chalk.gray('   Interactive mode - press Ctrl+C to exit anytime\n'));
    
    try {
      await startTUI();
    } catch (error) {
      console.error(chalk.red('❌ Interactive mode failed:'), error.message);
      process.exit(1);
    }
  });

// Quick snapshot - most common use case
program
  .command('snapshot')
  .description('📸 Create a complete snapshot of all models and endpoints')
  .option('-o, --out <dir>', 'Output directory', `artifacts/${new Date().toISOString().split('T')[0]}`)
  .option('--compress', 'Compress outputs with zstd', false)
  .option('--citation', 'Include academic citation file', false)
  .option('--models-only', 'Collect only model data (skip endpoints)', false)
  .option('--endpoints-only', 'Collect only endpoint data (requires existing models)', false)
  .option('-v, --verbose', 'Verbose output', false)
  .action(async (options) => {
    console.log(chalk.cyan('📸 Creating OpenRouter snapshot...'));
    console.log(chalk.gray(`   Output: ${options.out}`));
    if (options.compress) console.log(chalk.gray('   Compression: zstd enabled'));
    console.log();
    
    try {
      const result = await runCensus({
        outDir: options.out,
        compress: options.compress,
        citation: options.citation,
        modelsOnly: options.modelsOnly,
        endpointsOnly: options.endpointsOnly,
        verbose: options.verbose,
        // Default rate limiting - conservative but effective
        concurrency: 6,
        reservoir: 80,
        intervalMs: 60000
      });
      
      console.log(chalk.green('✅ Snapshot completed!'));
      console.log(chalk.gray('Files created:'), result.files.length);
      console.log(chalk.gray('Models collected:'), result.summary.modelsFound);
      console.log(chalk.gray('Endpoints mapped:'), result.summary.endpointsFound);
    } catch (error) {
      console.error(chalk.red('❌ Snapshot failed:'), error.message);
      process.exit(1);
    }
  });

// Streaming telemetry collection
program
  .command('stream')
  .description('📊 Collect real-time telemetry from generation IDs (stdin or file)')
  .option('-a, --append <file>', 'Append to existing telemetry file')
  .option('-i, --input <file>', 'Read generation IDs from file (instead of stdin)')
  .option('--filter <models>', 'Only collect for specific models (comma-separated)')
  .option('--batch-size <num>', 'Process IDs in batches', '50')
  .action(async (options) => {
    console.log(chalk.cyan('📊 Starting telemetry stream...'));
    
    if (!options.append && !options.input) {
      console.log(chalk.yellow('💡 Tip: Pipe generation IDs via stdin or use --input <file>'));
      console.log(chalk.gray('   Example: echo "gen_123\\ngen_456" | openrouter-census stream --append telemetry.jsonl\n'));
    }
    
    try {
      // TODO: Implement telemetry streaming
      console.log(chalk.yellow('🚧 Telemetry streaming not yet implemented'));
      console.log(chalk.gray('   This will read generation IDs and fetch detailed usage metrics'));
    } catch (error) {
      console.error(chalk.red('❌ Telemetry stream failed:'), error.message);
      process.exit(1);
    }
  });

// Advanced batch mode - for power users and automation
program
  .command('collect')
  .description('⚙️  Advanced batch collection with fine-grained control')
  .option('-o, --out <dir>', 'Output directory', `artifacts/${new Date().toISOString().split('T')[0]}`)
  .option('-c, --concurrency <num>', 'Max concurrent requests', '8')
  .option('-r, --reservoir <num>', 'Rate limit reservoir', '100')
  .option('-i, --interval <ms>', 'Rate limit interval (ms)', '60000')
  .option('--compress', 'Compress outputs with zstd')
  .option('--no-models', 'Skip model collection')
  .option('--no-endpoints', 'Skip endpoint collection')
  .option('--telemetry', 'Include telemetry collection')
  .action(async (options) => {
    console.log(chalk.cyan('⚙️  Starting advanced collection...'));
    console.log(chalk.gray(`   Concurrency: ${options.concurrency}, Reservoir: ${options.reservoir}`));
    
    try {
      const result = await runCensus({
        outDir: options.out,
        concurrency: parseInt(options.concurrency),
        reservoir: parseInt(options.reservoir),
        intervalMs: parseInt(options.interval),
        compress: options.compress,
        collectModels: !options.noModels,
        collectEndpoints: !options.noEndpoints,
        collectTelemetry: options.telemetry
      });
      
      console.log(chalk.green('✅ Collection completed!'));
      console.log(result.summary);
    } catch (error) {
      console.error(chalk.red('❌ Collection failed:'), error.message);
      process.exit(1);
    }
  });

// Smart default behavior - guide new users
async function handleDefaultAction() {
  console.log(chalk.cyan('🔍 OpenRouter Census\n'));
  
  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { name: '🎯 Explore interactively (recommended for first-time users)', value: 'explore' },
        { name: '📸 Create a quick snapshot of all models', value: 'snapshot' },
        { name: '📊 Stream telemetry data', value: 'stream' },
        { name: '⚙️  Advanced batch collection', value: 'collect' },
        { name: '❓ Show full help', value: 'help' }
      ]
    }
  ]);
  
  switch (action) {
    case 'explore':
      await startTUI();
      break;
    case 'snapshot':
      program.parse(['node', 'cli.js', 'snapshot']);
      break;
    case 'help':
      program.help();
      break;
    default:
      console.log(chalk.yellow(`🚧 ${action} mode coming soon! Use --help for available commands.`));
  }
}

// Show interactive prompt if no command provided
if (process.argv.length <= 2) {
  handleDefaultAction().catch(error => {
    console.error(chalk.red('❌ Failed:'), error.message);
    process.exit(1);
  });
} else {
  program.parse();
}
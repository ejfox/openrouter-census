import blessed from 'blessed';
import contrib from 'blessed-contrib';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

// 📦 EXPORT PANEL - IMMUTABLE ARTIFACT GENERATOR!
export class ExportPanel {
  constructor(parent, engine) {
    this.parent = parent;
    this.engine = engine;
    this.widgets = {};
    
    // Export configuration - PRECISION CONTROL! *whoosh*
    this.config = {
      outputDir: `artifacts/${new Date().toISOString().split('T')[0]}`,
      formats: {
        jsonl: true,
        parquet: false,
        compressed: false
      },
      includes: {
        schemas: true,
        manifest: true,
        checksums: true,
        citation: true,
        notice: true
      },
      compression: 'zstd', // or 'gzip', 'none'
      splitFiles: false,
      maxFileSize: '100MB'
    };

    // Export state - LIVE PROGRESS! *zoom*
    this.exportState = {
      inProgress: false,
      currentPhase: '',
      currentFile: '',
      progress: 0,
      filesWritten: [],
      errors: [],
      startTime: null,
      estimatedTimeRemaining: 0
    };

    this.createLayout();
    this.setupKeyBindings();
    this.setupEventListeners();
  }

  // 🏗️ Create the main layout - EXPORT COMMAND CENTER!
  createLayout() {
    // Main container
    this.container = blessed.box({
      parent: this.parent,
      top: 0,
      left: 0,
      right: 0,
      height: '100%',
      border: { type: 'line' },
      label: '📦 Export Panel - IMMUTABLE ARTIFACTS GENERATOR!',
      style: { border: { fg: 'green' } }
    });

    // Output directory configuration
    this.createOutputConfig();

    // Format selection - CHOOSE YOUR WEAPON! *pew*
    this.createFormatSelection();

    // Include options - COMPREHENSIVE EXPORTS!
    this.createIncludeOptions();

    // Compression settings - SPACE EFFICIENCY!
    this.createCompressionSettings();

    // Export progress - LIVE UPDATES! *zoom zoom*
    this.createProgressDisplay();

    // File list - WHAT'S BEEN CREATED!
    this.createFilesList();

    // Action buttons - MAKE IT HAPPEN!
    this.createActionButtons();
  }

  // 📁 Create output directory configuration
  createOutputConfig() {
    const configBox = blessed.box({
      parent: this.container,
      top: 1,
      left: 1,
      right: 1,
      height: 5,
      border: { type: 'line' },
      label: '📁 Output Configuration',
      style: { border: { fg: 'cyan' } }
    });

    // Directory path input
    blessed.text({
      parent: configBox,
      top: 1,
      left: 1,
      content: 'Output Directory:'
    });

    this.widgets.outputPath = blessed.textbox({
      parent: configBox,
      top: 2,
      left: 1,
      right: 12,
      height: 1,
      value: this.config.outputDir,
      inputOnFocus: true,
      style: {
        bg: 'black',
        fg: 'white',
        focus: { bg: 'blue' }
      }
    });

    // Browse button - DIRECTORY PICKER! *click*
    this.widgets.browseButton = blessed.button({
      parent: configBox,
      top: 2,
      right: 1,
      width: 10,
      height: 1,
      content: '📂 Browse',
      style: {
        bg: 'blue',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' }
      },
      mouse: true
    });

    // Path validation status
    this.widgets.pathStatus = blessed.text({
      parent: configBox,
      top: 3,
      left: 1,
      right: 1,
      height: 1,
      content: '✅ Valid output directory'
    });

    this.widgets.outputPath.on('submit', (value) => {
      this.config.outputDir = value;
      this.validateOutputPath();
    });

    this.widgets.browseButton.on('press', () => {
      this.showDirectoryPicker();
    });
  }

  // 📊 Create format selection - CHOOSE YOUR FORMAT!
  createFormatSelection() {
    const formatBox = blessed.box({
      parent: this.container,
      top: 6,
      left: 1,
      width: '48%',
      height: 8,
      border: { type: 'line' },
      label: '📊 Export Formats',
      style: { border: { fg: 'yellow' } }
    });

    // JSONL checkbox - LINE-DELIMITED JSON! *zip*
    this.widgets.jsonlCheck = blessed.checkbox({
      parent: formatBox,
      top: 1,
      left: 1,
      text: '📄 JSONL (Line-delimited JSON)',
      checked: this.config.formats.jsonl,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Parquet checkbox - COLUMNAR POWER! *whoosh*
    this.widgets.parquetCheck = blessed.checkbox({
      parent: formatBox,
      top: 2,
      left: 1,
      text: '📊 Parquet (Columnar format)',
      checked: this.config.formats.parquet,
      style: {
        selected: { fg: 'green' }
      }
    });

    // CSV checkbox - UNIVERSAL COMPATIBILITY!
    this.widgets.csvCheck = blessed.checkbox({
      parent: formatBox,
      top: 3,
      left: 1,
      text: '📋 CSV (Comma-separated)',
      checked: false,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Split files option - MANAGEABLE CHUNKS!
    this.widgets.splitCheck = blessed.checkbox({
      parent: formatBox,
      top: 5,
      left: 1,
      text: '✂️ Split large files (100MB max)',
      checked: this.config.splitFiles,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Format info
    blessed.text({
      parent: formatBox,
      bottom: 1,
      left: 1,
      content: '💡 JSONL recommended for streaming',
      style: { fg: 'gray' }
    });
  }

  // ☑️ Create include options - COMPREHENSIVE EXPORTS!
  createIncludeOptions() {
    const includeBox = blessed.box({
      parent: this.container,
      top: 6,
      right: 1,
      width: '48%',
      height: 8,
      border: { type: 'line' },
      label: '☑️ Include Options',
      style: { border: { fg: 'magenta' } }
    });

    // Schema files - STRUCTURE DOCUMENTATION! *pew*
    this.widgets.schemasCheck = blessed.checkbox({
      parent: includeBox,
      top: 1,
      left: 1,
      text: '📋 JSON Schemas',
      checked: this.config.includes.schemas,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Manifest file - COMPLETE INVENTORY!
    this.widgets.manifestCheck = blessed.checkbox({
      parent: includeBox,
      top: 2,
      left: 1,
      text: '📄 Manifest file',
      checked: this.config.includes.manifest,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Checksums - INTEGRITY VERIFICATION!
    this.widgets.checksumsCheck = blessed.checkbox({
      parent: includeBox,
      top: 3,
      left: 1,
      text: '🔍 SHA-256 checksums',
      checked: this.config.includes.checksums,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Citation file - ACADEMIC READY! *zoom*
    this.widgets.citationCheck = blessed.checkbox({
      parent: includeBox,
      top: 4,
      left: 1,
      text: '📚 CITATION.cff',
      checked: this.config.includes.citation,
      style: {
        selected: { fg: 'green' }
      }
    });

    // Notice file - LEGAL COMPLIANCE!
    this.widgets.noticeCheck = blessed.checkbox({
      parent: includeBox,
      top: 5,
      left: 1,
      text: '⚖️ NOTICE.txt',
      checked: this.config.includes.notice,
      style: {
        selected: { fg: 'green' }
      }
    });
  }

  // 🗜️ Create compression settings - SPACE EFFICIENCY!
  createCompressionSettings() {
    const compressionBox = blessed.box({
      parent: this.container,
      top: 14,
      left: 1,
      right: 1,
      height: 6,
      border: { type: 'line' },
      label: '🗜️ Compression Settings',
      style: { border: { fg: 'red' } }
    });

    // Compression radio buttons - CHOOSE YOUR CODEC! *whoosh*
    this.widgets.compressionRadio = blessed.radioset({
      parent: compressionBox,
      top: 1,
      left: 1,
      width: '70%',
      height: 4,
      style: {
        selected: { fg: 'green' }
      }
    });

    const noneRadio = blessed.radiobutton({
      parent: this.widgets.compressionRadio,
      top: 0,
      text: '📦 None (faster export)',
      checked: this.config.compression === 'none'
    });

    const gzipRadio = blessed.radiobutton({
      parent: this.widgets.compressionRadio,
      top: 1,
      text: '🗜️ GZIP (universal)',
      checked: this.config.compression === 'gzip'
    });

    const zstdRadio = blessed.radiobutton({
      parent: this.widgets.compressionRadio,
      top: 2,
      text: '⚡ ZSTD (recommended)',
      checked: this.config.compression === 'zstd'
    });

    // Compression info
    blessed.text({
      parent: compressionBox,
      top: 1,
      right: 1,
      width: '28%',
      height: 4,
      content: '💡 ZSTD offers best\ncompression ratio\nand speed balance',
      style: { fg: 'gray' }
    });
  }

  // 📈 Create progress display - LIVE EXPORT STATUS!
  createProgressDisplay() {
    const progressBox = blessed.box({
      parent: this.container,
      top: 20,
      left: 1,
      right: 1,
      height: 8,
      border: { type: 'line' },
      label: '📈 Export Progress',
      style: { border: { fg: 'green' } }
    });

    // Overall progress gauge - VISUAL AWESOMENESS! *zoom*
    this.widgets.progressGauge = contrib.gauge({
      parent: progressBox,
      top: 1,
      left: 1,
      width: '48%',
      height: 4,
      label: 'Overall Progress',
      stroke: 'green',
      fill: 'white'
    });

    // Speed gauge - PERFORMANCE METRICS!
    this.widgets.speedGauge = contrib.gauge({
      parent: progressBox,
      top: 1,
      right: 1,
      width: '48%',
      height: 4,
      label: 'Export Speed (MB/s)',
      stroke: 'cyan',
      fill: 'white'
    });

    // Status text - WHAT'S HAPPENING! *pew*
    this.widgets.statusText = blessed.text({
      parent: progressBox,
      top: 5,
      left: 1,
      right: 1,
      height: 2,
      content: '⚡ Ready to export - click "Start Export" to begin!',
      style: { fg: 'white' }
    });
  }

  // 📄 Create files list - EXPORT INVENTORY!
  createFilesList() {
    this.widgets.filesList = blessed.list({
      parent: this.container,
      top: 28,
      left: 1,
      right: 1,
      height: 8,
      border: { type: 'line' },
      label: '📄 Generated Files',
      style: { 
        border: { fg: 'yellow' },
        selected: { bg: 'cyan', fg: 'black' }
      },
      mouse: true,
      keys: true,
      scrollable: true
    });
  }

  // 🔘 Create action buttons - EXPORT CONTROLS!
  createActionButtons() {
    const buttonBox = blessed.box({
      parent: this.container,
      bottom: 1,
      left: 1,
      right: 1,
      height: 3,
      border: { type: 'line' },
      label: '⚡ Export Actions',
      style: { border: { fg: 'red' } }
    });

    // Start export button - MAKE IT HAPPEN! *whoosh*
    this.widgets.startButton = blessed.button({
      parent: buttonBox,
      top: 1,
      left: 2,
      width: 15,
      height: 1,
      content: '🚀 Start Export',
      style: {
        bg: 'green',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Stop export button - EMERGENCY BRAKE!
    this.widgets.stopButton = blessed.button({
      parent: buttonBox,
      top: 1,
      left: 19,
      width: 12,
      height: 1,
      content: '⏹️ Stop',
      style: {
        bg: 'red',
        fg: 'white',
        hover: { bg: 'magenta', fg: 'white' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true,
      hidden: true
    });

    // Open folder button - REVEAL ARTIFACTS!
    this.widgets.openButton = blessed.button({
      parent: buttonBox,
      top: 1,
      left: 33,
      width: 15,
      height: 1,
      content: '📂 Open Folder',
      style: {
        bg: 'blue',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Validate button - CHECK BEFORE EXPORT!
    this.widgets.validateButton = blessed.button({
      parent: buttonBox,
      top: 1,
      right: 2,
      width: 12,
      height: 1,
      content: '✅ Validate',
      style: {
        bg: 'yellow',
        fg: 'black',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'green', fg: 'white' }
      },
      mouse: true
    });

    // Button event handlers - INSTANT RESPONSE! *pew pew*
    this.widgets.startButton.on('press', () => this.startExport());
    this.widgets.stopButton.on('press', () => this.stopExport());
    this.widgets.openButton.on('press', () => this.openOutputFolder());
    this.widgets.validateButton.on('press', () => this.validateConfiguration());
  }

  // 🎹 Set up keyboard bindings - LIGHTNING-FAST CONTROL!
  setupKeyBindings() {
    // Quick actions - INSTANT CONTROL! *zoom*
    this.parent.key(['s'], () => this.startExport());
    this.parent.key(['x'], () => this.stopExport());
    this.parent.key(['o'], () => this.openOutputFolder());
    this.parent.key(['v'], () => this.validateConfiguration());
    
    // Format toggles - RAPID SWITCHING!
    this.parent.key(['j'], () => this.toggleFormat('jsonl'));
    this.parent.key(['p'], () => this.toggleFormat('parquet'));
    this.parent.key(['c'], () => this.toggleFormat('csv'));
    
    // Compression shortcuts - QUICK SELECTION!
    this.parent.key(['1'], () => this.setCompression('none'));
    this.parent.key(['2'], () => this.setCompression('gzip'));
    this.parent.key(['3'], () => this.setCompression('zstd'));
  }

  // 🎧 Set up event listeners - REAL-TIME UPDATES!
  setupEventListeners() {
    if (this.engine) {
      // Export progress events - LIVE FEEDBACK! *zoom zoom*
      this.engine.on('exportProgress', (state) => {
        this.updateProgress(state);
      });

      this.engine.on('exportComplete', (result) => {
        this.handleExportComplete(result);
      });

      this.engine.on('exportError', (error) => {
        this.handleExportError(error);
      });
    }
  }

  // 🚀 Start the export process - MAKE IT HAPPEN!
  async startExport() {
    // Validate configuration first - SAFETY FIRST!
    if (!this.validateConfiguration()) {
      return;
    }

    // Update UI state - EXPORT MODE ACTIVATED! *whoosh*
    this.exportState.inProgress = true;
    this.exportState.startTime = new Date();
    this.exportState.progress = 0;
    this.exportState.filesWritten = [];
    this.exportState.errors = [];

    // Update buttons - SHOW STOP OPTION!
    this.widgets.startButton.hide();
    this.widgets.stopButton.show();

    // Update status - LET'S GO! *pew*
    this.updateStatusText('🚀 Starting export process...');

    try {
      // Create output directory - PREPARE THE STAGE!
      this.createOutputDirectory();

      // Collect current configuration - CAPTURE SETTINGS!
      const exportConfig = this.collectConfiguration();

      // Start the export - LIGHTSPEED EXECUTION! *zoom*
      if (this.engine) {
        await this.engine.exportData(exportConfig);
      } else {
        // Simulate export for demo - MOCK EXPORT!
        await this.simulateExport();
      }

    } catch (error) {
      this.handleExportError(error);
    }
  }

  // ⏹️ Stop the export process - EMERGENCY BRAKE!
  stopExport() {
    if (!this.exportState.inProgress) return;

    this.exportState.inProgress = false;
    
    // Update UI - STOP MODE! *screech*
    this.widgets.startButton.show();
    this.widgets.stopButton.hide();
    
    this.updateStatusText('⏹️ Export stopped by user');
    this.widgets.progressGauge.setPercent(0);
    
    // Stop engine if possible
    if (this.engine && this.engine.stopExport) {
      this.engine.stopExport();
    }
  }

  // 📂 Open output folder - REVEAL THE ARTIFACTS!
  openOutputFolder() {
    const path = this.config.outputDir;
    
    // Platform-specific folder opening - CROSS-PLATFORM! *whoosh*
    const command = process.platform === 'darwin' ? 'open' :
                   process.platform === 'win32' ? 'explorer' : 'xdg-open';
    
    try {
      require('child_process').exec(`${command} "${path}"`);
      this.updateStatusText(`📂 Opened folder: ${path}`);
    } catch (error) {
      this.updateStatusText(`❌ Could not open folder: ${error.message}`);
    }
  }

  // ✅ Validate configuration - CHECK EVERYTHING!
  validateConfiguration() {
    const errors = [];
    
    // Check output directory - PATH VALIDATION!
    if (!this.config.outputDir || this.config.outputDir.trim() === '') {
      errors.push('Output directory cannot be empty');
    }
    
    // Check at least one format selected - NEED SOMETHING!
    const hasFormat = this.config.formats.jsonl || 
                     this.config.formats.parquet || 
                     this.config.formats.csv;
    if (!hasFormat) {
      errors.push('At least one export format must be selected');
    }
    
    // Check data availability - SOMETHING TO EXPORT!
    if (this.engine && (!this.engine.models || this.engine.models.size === 0)) {
      errors.push('No model data available to export');
    }
    
    if (errors.length > 0) {
      this.showValidationErrors(errors);
      return false;
    }
    
    this.updateStatusText('✅ Configuration validated successfully');
    return true;
  }

  // 📋 Collect current configuration
  collectConfiguration() {
    // Update config from UI elements - SYNC STATE!
    this.config.formats.jsonl = this.widgets.jsonlCheck.checked;
    this.config.formats.parquet = this.widgets.parquetCheck.checked;
    this.config.formats.csv = this.widgets.csvCheck ? this.widgets.csvCheck.checked : false;
    
    this.config.includes.schemas = this.widgets.schemasCheck.checked;
    this.config.includes.manifest = this.widgets.manifestCheck.checked;
    this.config.includes.checksums = this.widgets.checksumsCheck.checked;
    this.config.includes.citation = this.widgets.citationCheck.checked;
    this.config.includes.notice = this.widgets.noticeCheck.checked;
    
    this.config.splitFiles = this.widgets.splitCheck.checked;
    this.config.outputDir = this.widgets.outputPath.getValue();
    
    return { ...this.config };
  }

  // 📁 Create output directory - PREPARE THE STAGE!
  createOutputDirectory() {
    try {
      if (!existsSync(this.config.outputDir)) {
        mkdirSync(this.config.outputDir, { recursive: true });
      }
      this.updateStatusText(`📁 Output directory ready: ${this.config.outputDir}`);
    } catch (error) {
      throw new Error(`Failed to create output directory: ${error.message}`);
    }
  }

  // 🎭 Simulate export for demo - MOCK EXPORT!
  async simulateExport() {
    const phases = [
      { name: 'models.jsonl', duration: 2000 },
      { name: 'endpoints.jsonl', duration: 3000 },
      { name: 'schemas', duration: 1000 },
      { name: 'manifest.json', duration: 500 },
      { name: 'checksums', duration: 800 }
    ];
    
    let totalProgress = 0;
    const progressStep = 100 / phases.length;
    
    for (const phase of phases) {
      this.updateStatusText(`📤 Exporting: ${phase.name}...`);
      
      // Simulate progress within phase - SMOOTH ANIMATION! *swoosh*
      const steps = 20;
      const stepTime = phase.duration / steps;
      
      for (let i = 0; i <= steps; i++) {
        const phaseProgress = (i / steps) * progressStep;
        this.widgets.progressGauge.setPercent(totalProgress + phaseProgress);
        
        // Update speed gauge randomly - DYNAMIC FEEDBACK!
        const speed = Math.random() * 50 + 10;
        this.widgets.speedGauge.setPercent(speed);
        
        this.parent.render();
        await new Promise(resolve => setTimeout(resolve, stepTime));
        
        if (!this.exportState.inProgress) return; // Check for stop
      }
      
      totalProgress += progressStep;
      this.exportState.filesWritten.push(`${this.config.outputDir}/${phase.name}`);
      this.updateFilesList();
    }
    
    this.handleExportComplete({
      files: this.exportState.filesWritten,
      duration: Date.now() - this.exportState.startTime.getTime()
    });
  }

  // 📈 Update progress display - LIVE FEEDBACK!
  updateProgress(state) {
    this.exportState = { ...this.exportState, ...state };
    
    // Update gauges - VISUAL AWESOMENESS! *zoom*
    this.widgets.progressGauge.setPercent(state.progress);
    
    // Update status text - WHAT'S HAPPENING!
    if (state.currentFile) {
      this.updateStatusText(`📤 Exporting: ${state.currentFile}...`);
    }
    
    // Update files list if new files added
    if (state.filesWritten && state.filesWritten.length > this.exportState.filesWritten.length) {
      this.updateFilesList();
    }
    
    this.parent.render();
  }

  // ✅ Handle export completion - SUCCESS CELEBRATION!
  handleExportComplete(result) {
    this.exportState.inProgress = false;
    
    // Update UI - SUCCESS MODE! *fireworks*
    this.widgets.startButton.show();
    this.widgets.stopButton.hide();
    this.widgets.progressGauge.setPercent(100);
    
    const duration = result.duration || 0;
    const durationText = duration > 0 ? ` in ${(duration / 1000).toFixed(1)}s` : '';
    
    this.updateStatusText(`✅ Export completed successfully${durationText}! ${result.files?.length || 0} files generated.`);
    
    // Show completion notification - CELEBRATE! *whoosh*
    const notification = blessed.message({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: '60%',
      height: 10,
      border: { type: 'line' },
      label: '🎉 Export Complete!',
      style: { 
        border: { fg: 'green' },
        bg: 'black'
      },
      content: `Export completed successfully!\n\n` +
               `Files: ${result.files?.length || 0}\n` +
               `Duration: ${durationText}\n` +
               `Output: ${this.config.outputDir}\n\n` +
               `Press any key to continue...`
    });

    this.parent.render();
  }

  // ❌ Handle export error - GRACEFUL FAILURE!
  handleExportError(error) {
    this.exportState.inProgress = false;
    this.exportState.errors.push(error);
    
    // Update UI - ERROR MODE! *alert*
    this.widgets.startButton.show();
    this.widgets.stopButton.hide();
    
    this.updateStatusText(`❌ Export failed: ${error.message}`);
    
    // Show error dialog - HELPFUL FEEDBACK!
    const errorDialog = blessed.message({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: '60%',
      height: 12,
      border: { type: 'line' },
      label: '❌ Export Error',
      style: { 
        border: { fg: 'red' },
        bg: 'black'
      },
      content: `Export failed with error:\n\n` +
               `${error.message}\n\n` +
               `Stack trace:\n${error.stack || 'Not available'}\n\n` +
               `Press any key to continue...`
    });

    this.parent.render();
  }

  // 📄 Update files list display
  updateFilesList() {
    const items = this.exportState.filesWritten.map(file => {
      const filename = file.split('/').pop();
      const size = '-- KB'; // Would show actual size in real implementation
      return `📄 ${filename} (${size})`;
    });
    
    this.widgets.filesList.setItems(items);
    this.parent.render();
  }

  // 📝 Update status text
  updateStatusText(text) {
    this.widgets.statusText.setContent(text);
    this.parent.render();
  }

  // ❌ Show validation errors
  showValidationErrors(errors) {
    const errorText = errors.map(error => `• ${error}`).join('\n');
    
    const errorDialog = blessed.message({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: '50%',
      height: Math.min(15, errors.length + 8),
      border: { type: 'line' },
      label: '❌ Configuration Errors',
      style: { 
        border: { fg: 'red' },
        bg: 'black'
      },
      content: `Please fix the following errors:\n\n${errorText}\n\nPress any key to continue...`
    });

    this.parent.render();
  }

  // 📂 Show directory picker
  showDirectoryPicker() {
    // Simplified directory picker - in reality would use file dialog
    const picker = blessed.list({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: 60,
      height: 15,
      border: { type: 'line' },
      label: '📂 Select Output Directory',
      style: { 
        border: { fg: 'cyan' },
        selected: { bg: 'cyan', fg: 'black' }
      },
      items: [
        '📁 artifacts/',
        '📁 exports/',
        '📁 data/',
        '📁 output/',
        '📁 ~/Desktop/',
        '📁 ~/Documents/',
        '✏️ Custom path...',
        '❌ Cancel'
      ],
      keys: true,
      mouse: true
    });

    picker.on('select', (item, index) => {
      picker.destroy();
      
      if (index === 6) { // Custom path
        this.widgets.outputPath.focus();
      } else if (index < 6) { // Predefined paths
        const paths = [
          'artifacts',
          'exports', 
          'data',
          'output',
          require('os').homedir() + '/Desktop',
          require('os').homedir() + '/Documents'
        ];
        this.config.outputDir = paths[index];
        this.widgets.outputPath.setValue(this.config.outputDir);
        this.validateOutputPath();
      }
      
      this.parent.render();
    });

    picker.focus();
    this.parent.render();
  }

  // ✅ Validate output path
  validateOutputPath() {
    const path = this.config.outputDir;
    
    if (!path || path.trim() === '') {
      this.widgets.pathStatus.setContent('❌ Path cannot be empty');
      return false;
    }
    
    try {
      // Check if path is valid and writable
      if (!existsSync(path)) {
        this.widgets.pathStatus.setContent('⚠️ Directory will be created');
      } else {
        this.widgets.pathStatus.setContent('✅ Valid output directory');
      }
      return true;
    } catch (error) {
      this.widgets.pathStatus.setContent(`❌ Invalid path: ${error.message}`);
      return false;
    }
  }

  // 🔄 Toggle format selection
  toggleFormat(format) {
    this.config.formats[format] = !this.config.formats[format];
    // Update corresponding checkbox
    const checkboxMap = {
      jsonl: this.widgets.jsonlCheck,
      parquet: this.widgets.parquetCheck,
      csv: this.widgets.csvCheck
    };
    
    if (checkboxMap[format]) {
      checkboxMap[format].checked = this.config.formats[format];
    }
    
    this.parent.render();
  }

  // 🗜️ Set compression type
  setCompression(type) {
    this.config.compression = type;
    // Update radio buttons - would need to implement proper radio button handling
    this.parent.render();
  }

  // 🎨 Render the panel
  render() {
    this.parent.render();
  }
}

export default ExportPanel;
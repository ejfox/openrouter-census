import blessed from 'blessed';
import contrib from 'blessed-contrib';
import chalk from 'chalk';
import { CensusWrapper } from './census-wrapper.js';
import ThrottleControls from './throttle-controls.js';
import FiltersPanel from './filters-panel.js';
import ExportPanel from './export-panel.js';
import RetryPanel from './retry-panel.js';

// ⚡ MAIN TUI DASHBOARD - LIGHTNING-FAST INTERFACE!
export class TUIDashboard {
  constructor() {
    this.engine = null;
    this.screen = null;
    this.widgets = {};
    this.components = {};
    this.currentTab = 0;
    this.data = {
      stats: { queued: 0, inflight: 0, completed: 0, failed: 0, totalRequests: 0 },
      models: [],
      endpoints: [],
      config: {},
      filters: {},
      exportState: { inProgress: false, progress: 0 }
    };
    
    // Animation state - because everything needs to go *swoosh*!
    this.animations = {
      counters: { current: {}, target: {}, speed: 0.1 },
      sparklines: { requests: [], errors: [], maxLength: 50 },
      transitions: { fadeSpeed: 100, slideSpeed: 150 }
    };

    // Performance tracking - OPTIMIZE EVERYTHING! *zoom*
    this.performance = {
      lastRender: Date.now(),
      renderCount: 0,
      fps: 0
    };
  }

  // 🚀 Initialize the TUI - THIS IS WHERE THE MAGIC BEGINS!
  async start() {
    this.createScreen();
    this.createLayout();
    this.setupEventHandlers();
    this.setupKeyBindings();
    
    // Initialize the census engine - POWER UP! *zoom*
    this.engine = new CensusWrapper();
    this.setupEngineEvents();
    
    // Initialize component panels - MODULAR POWER! *whoosh*
    this.initializeComponents();
    
    // Start animation loop - SMOOTH AS BUTTER!
    this.startAnimationLoop();
    
    // Start with a SPECTACULAR welcome message!
    this.showWelcome();
    
    // Render the screen - LET THE SHOW BEGIN!
    this.render();
  }

  // 🎨 Create the main screen container
  createScreen() {
    this.screen = blessed.screen({
      smartCSR: true,
      title: '⚡ OpenRouter Census TUI - LIGHTNING EDITION v2.0',
      debug: false,
      dockBorders: true,
      fullUnicode: true,
      autoPadding: false,
      cursor: {
        artificial: true,
        shape: 'line',
        blink: true,
        color: null
      }
    });

    // Handle screen resize with SMOOTH transitions! *whoosh*
    this.screen.on('resize', () => {
      this.animateResize();
    });

    // Track performance metrics - OPTIMIZATION OBSESSION! *pew*
    this.screen.on('render', () => {
      this.updatePerformanceMetrics();
    });
  }

  // 🏗️ Create the main layout - BEAUTIFUL ORGANIZATION!
  createLayout() {
    // Main container with gradient-like styling - VISUAL APPEAL! *sparkle*
    this.widgets.mainContainer = blessed.box({
      parent: this.screen,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      style: { bg: 'black' }
    });

    // Header bar with real-time status - ALWAYS INFORMED! *ping*
    this.createHeader();

    // Main tab navigation - SMOOTH SWITCHING! *swoosh*
    this.createTabNavigation();

    // Content area for tab panels
    this.createContentArea();

    // Status bar with live updates - ESSENTIAL INFO!
    this.createStatusBar();

    // Performance overlay (toggle with P key) - GEEK MODE! *nerd*
    this.createPerformanceOverlay();
  }

  // 📊 Create animated header - LIVE STATUS BAR!
  createHeader() {
    this.widgets.header = blessed.box({
      parent: this.widgets.mainContainer,
      top: 0,
      left: 0,
      right: 0,
      height: 3,
      border: { type: 'line' },
      style: { 
        border: { fg: 'cyan' },
        bg: 'black'
      }
    });

    // Title with animated gradient effect - SPECTACULAR! *rainbow*
    this.widgets.title = blessed.text({
      parent: this.widgets.header,
      top: 1,
      left: 2,
      content: '⚡ OpenRouter Census - LIGHTNING MODE ACTIVATED!',
      style: { fg: 'cyan', bold: true }
    });

    // Live stats ticker - REAL-TIME AWESOMENESS! *ticker*
    this.widgets.liveTicker = blessed.text({
      parent: this.widgets.header,
      top: 1,
      right: 2,
      width: 60,
      content: this.formatLiveTicker(),
      style: { fg: 'yellow' }
    });
  }

  // 📑 Create tab navigation - SMOOTH SWITCHING!
  createTabNavigation() {
    this.widgets.tabs = blessed.listbar({
      parent: this.widgets.mainContainer,
      top: 3,
      left: 0,
      right: 0,
      height: 3,
      mouse: true,
      keys: true,
      style: {
        bg: 'black',
        item: { 
          bg: 'blue', 
          fg: 'white', 
          hover: { bg: 'cyan', fg: 'black' } 
        },
        selected: { bg: 'cyan', fg: 'black' }
      },
      commands: {
        '📊 Dashboard': { callback: () => this.switchTabAnimated(0) },
        '🎛️ Throttles': { callback: () => this.switchTabAnimated(1) },
        '🔍 Filters': { callback: () => this.switchTabAnimated(2) },
        '📦 Export': { callback: () => this.switchTabAnimated(3) },
        '🔄 Retry': { callback: () => this.switchTabAnimated(4) },
        '❓ Help': { callback: () => this.switchTabAnimated(5) }
      }
    });
  }

  // 🏠 Create content area for panels
  createContentArea() {
    this.widgets.contentArea = blessed.box({
      parent: this.widgets.mainContainer,
      top: 6,
      left: 0,
      right: 0,
      bottom: 2,
      style: { bg: 'black' }
    });

    // Create tab containers
    this.createDashboardTab();
    this.createComponentTabs();
    this.createHelpTab();
  }

  // 📊 Create main dashboard tab - LIVE METRICS PARADISE!
  createDashboardTab() {
    this.widgets.dashboardContainer = blessed.box({
      parent: this.widgets.contentArea,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      hidden: false
    });

    // Live counters with smooth animations - *PEW PEW* RAPID UPDATES!
    this.createAnimatedCounters();

    // Real-time charts - VISUAL AWESOMENESS! *zoom zoom*
    this.createRealtimeCharts();

    // Progress indicators - BEAUTIFUL FEEDBACK!
    this.createProgressIndicators();

    // Activity feed - LIVE UPDATES! *stream*
    this.createActivityFeed();
  }

  // 🔢 Create animated counters - SMOOTH NUMBER UPDATES!
  createAnimatedCounters() {
    const countersBox = blessed.box({
      parent: this.widgets.dashboardContainer,
      top: 0,
      left: 0,
      width: '50%',
      height: 8,
      border: { type: 'line' },
      label: '⚡ Live Counters (ANIMATED!)',
      style: { border: { fg: 'cyan' } }
    });

    // Counter grid with smooth animations - BUTTER SMOOTH! *whoosh*
    this.widgets.counters = {
      queued: this.createAnimatedCounter(countersBox, 1, 2, '45%', '⏳ Queued', 'yellow'),
      inflight: this.createAnimatedCounter(countersBox, 1, '52%', '45%', '🚀 Inflight', 'cyan'),
      completed: this.createAnimatedCounter(countersBox, 3, 2, '45%', '✅ Completed', 'green'),
      failed: this.createAnimatedCounter(countersBox, 3, '52%', '45%', '❌ Failed', 'red'),
      total: blessed.box({
        parent: countersBox,
        top: 5,
        left: 2,
        right: 2,
        height: 2,
        content: '📊 Total: 0 | Rate: 0.00 req/s | Success: 0%',
        style: { fg: 'white', bold: true },
        border: { type: 'line', fg: 'white' }
      })
    };
  }

  // 🔢 Create individual animated counter - SMOOTH TRANSITIONS!
  createAnimatedCounter(parent, top, left, width, label, color) {
    const counter = blessed.box({
      parent: parent,
      top: top,
      left: left,
      width: width,
      height: 2,
      border: { type: 'line', fg: color },
      style: { fg: color }
    });

    // Value display with animation support
    const display = blessed.text({
      parent: counter,
      top: 0,
      left: 1,
      right: 1,
      content: `${label}: 0`,
      style: { fg: color, bold: true }
    });

    return { container: counter, display: display, currentValue: 0, targetValue: 0 };
  }

  // 📈 Create real-time charts - VISUAL DATA STREAMS!
  createRealtimeCharts() {
    // Request rate chart - SMOOTH CURVES! *swoosh*
    this.widgets.requestChart = contrib.line({
      parent: this.widgets.dashboardContainer,
      top: 0,
      left: '50%',
      width: '50%',
      height: 8,
      label: '📈 Request Rate (LIVE!)',
      style: { 
        line: 'cyan', 
        text: 'green', 
        baseline: 'black',
        border: { fg: 'cyan' }
      },
      border: { type: 'line' },
      data: [{
        title: 'Requests/sec',
        x: Array.from({length: 50}, (_, i) => i),
        y: Array.from({length: 50}, () => 0),
        style: { line: 'cyan' }
      }]
    });

    // Error rate chart - FAILURE TRACKING! *alert*
    this.widgets.errorChart = contrib.line({
      parent: this.widgets.dashboardContainer,
      top: 8,
      left: '50%',
      width: '50%',
      height: 6,
      label: '❌ Error Rate',
      style: { 
        line: 'red', 
        text: 'white', 
        baseline: 'black',
        border: { fg: 'red' }
      },
      border: { type: 'line' },
      data: [{
        title: 'Errors/sec',
        x: Array.from({length: 50}, (_, i) => i),
        y: Array.from({length: 50}, () => 0),
        style: { line: 'red' }
      }]
    });
  }

  // 📊 Create progress indicators - VISUAL PROGRESS!
  createProgressIndicators() {
    const progressBox = blessed.box({
      parent: this.widgets.dashboardContainer,
      top: 8,
      left: 0,
      width: '50%',
      height: 6,
      border: { type: 'line' },
      label: '🚀 Collection Progress',
      style: { border: { fg: 'green' } }
    });

    // Models progress with smooth animation - LIQUID PROGRESS! *flow*
    this.widgets.modelsProgress = contrib.gauge({
      parent: progressBox,
      top: 1,
      left: 1,
      width: '48%',
      height: 3,
      label: 'Models',
      stroke: 'green',
      fill: 'white',
      percent: 0
    });

    // Endpoints progress - PARALLEL BEAUTY!
    this.widgets.endpointsProgress = contrib.gauge({
      parent: progressBox,
      top: 1,
      right: 1,
      width: '48%',
      height: 3,
      label: 'Endpoints',
      stroke: 'cyan',
      fill: 'white',
      percent: 0
    });
  }

  // 📰 Create activity feed - LIVE EVENT STREAM!
  createActivityFeed() {
    this.widgets.activityLog = blessed.log({
      parent: this.widgets.dashboardContainer,
      top: 14,
      left: 0,
      right: 0,
      bottom: 0,
      border: { type: 'line' },
      label: '📝 Live Activity Feed (STREAMING!)',
      style: { border: { fg: 'yellow' } },
      mouse: true,
      scrollable: true,
      alwaysScroll: true,
      tags: true
    });
  }

  // 🧩 Create component tabs - MODULAR PANELS!
  createComponentTabs() {
    // Create containers for each component
    const containers = [
      'throttlesContainer',
      'filtersContainer', 
      'exportContainer',
      'retryContainer'
    ];

    containers.forEach((name, index) => {
      this.widgets[name] = blessed.box({
        parent: this.widgets.contentArea,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        hidden: true
      });
    });
  }

  // ❓ Create help tab - COMPREHENSIVE GUIDE!
  createHelpTab() {
    this.widgets.helpContainer = blessed.box({
      parent: this.widgets.contentArea,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      hidden: true
    });

    const helpBox = blessed.box({
      parent: this.widgets.helpContainer,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      border: { type: 'line' },
      label: '❓ Help & Keyboard Shortcuts - LIGHTNING GUIDE!',
      style: { border: { fg: 'white' } },
      content: this.generateHelpContent(),
      scrollable: true,
      alwaysScroll: true,
      mouse: true,
      tags: true
    });
  }

  // 📊 Create status bar - ESSENTIAL INFO!
  createStatusBar() {
    this.widgets.statusBar = blessed.box({
      parent: this.widgets.mainContainer,
      bottom: 0,
      left: 0,
      right: 0,
      height: 2,
      border: { type: 'line' },
      style: { 
        bg: 'green', 
        fg: 'black',
        border: { fg: 'green' }
      }
    });

    // Status text with live updates
    this.widgets.statusText = blessed.text({
      parent: this.widgets.statusBar,
      top: 0,
      left: 2,
      content: '⚡ Ready for LIGHTSPEED data collection!',
      style: { bg: 'green', fg: 'black', bold: true }
    });

    // Key hints
    this.widgets.keyHints = blessed.text({
      parent: this.widgets.statusBar,
      top: 0,
      right: 2,
      content: 'Tab: Navigate | Enter: Select | s: Start | q: Quit',
      style: { bg: 'green', fg: 'black' }
    });
  }

  // 📈 Create performance overlay - GEEK MODE!
  createPerformanceOverlay() {
    this.widgets.performanceOverlay = blessed.box({
      parent: this.screen,
      top: 2,
      right: 2,
      width: 25,
      height: 8,
      border: { type: 'line' },
      label: '📈 Performance',
      style: { 
        border: { fg: 'magenta' },
        bg: 'black'
      },
      hidden: true
    });

    this.widgets.performanceText = blessed.text({
      parent: this.widgets.performanceOverlay,
      top: 1,
      left: 1,
      right: 1,
      bottom: 1,
      content: '',
      style: { fg: 'magenta' }
    });
  }

  // 🧩 Initialize component panels - MODULAR POWER!
  initializeComponents() {
    // Throttle controls - REAL-TIME TUNING! *dial*
    this.components.throttles = new ThrottleControls(
      this.widgets.throttlesContainer, 
      this.engine
    );

    // Filters panel - PRECISION SELECTION! *filter*
    this.components.filters = new FiltersPanel(
      this.widgets.filtersContainer, 
      this.engine
    );

    // Export panel - ARTIFACT GENERATION! *package*
    this.components.exports = new ExportPanel(
      this.widgets.exportContainer, 
      this.engine
    );

    // Retry panel - RECOVERY CONTROL! *healing*
    this.components.retry = new RetryPanel(
      this.widgets.retryContainer, 
      this.engine
    );
  }

  // 🎬 Start animation loop - SMOOTH EVERYTHING!
  startAnimationLoop() {
    const animate = () => {
      this.updateAnimatedCounters();
      this.updateChartAnimations();
      this.updatePerformanceDisplay();
      
      // Schedule next frame - 60 FPS TARGET! *smooth*
      setTimeout(animate, 16.67); // ~60fps
    };
    
    animate();
  }

  // ⚡ Set up event handlers for smooth interactions
  setupEventHandlers() {
    // Tab switching with animations - SMOOTH as silk! *swoosh*
    this.widgets.tabs.on('select', (item, index) => {
      this.switchTabAnimated(index);
    });

    // Mouse wheel scrolling - SMOOTH NAVIGATION!
    this.screen.on('mouse', (data) => {
      if (data.action === 'wheelup') {
        this.screen.focused?.scroll?.(-3);
      } else if (data.action === 'wheeldown') {
        this.screen.focused?.scroll?.(3);
      }
    });

    // Window focus events - PERFORMANCE OPTIMIZATION!
    process.on('SIGWINCH', () => {
      this.animateResize();
    });
  }

  // 🎹 Set up keyboard shortcuts - LIGHTNING-FAST controls!
  setupKeyBindings() {
    // Navigation keys with smooth transitions
    this.screen.key(['tab'], () => {
      this.currentTab = (this.currentTab + 1) % 6;
      this.switchTabAnimated(this.currentTab);
    });

    this.screen.key(['S-tab'], () => {
      this.currentTab = (this.currentTab - 1 + 6) % 6;
      this.switchTabAnimated(this.currentTab);
    });

    // Number keys for direct tab access - INSTANT! *zap*
    for (let i = 1; i <= 6; i++) {
      this.screen.key([i.toString()], () => {
        this.switchTabAnimated(i - 1);
      });
    }

    // Action keys - *PEW PEW* INSTANT RESPONSE!
    this.screen.key(['s'], () => this.toggleCensusAnimated());
    this.screen.key(['e'], () => this.startExportAnimated());
    this.screen.key(['r'], () => this.retryFailedAnimated());
    this.screen.key(['c'], () => this.clearLogAnimated());
    this.screen.key(['p'], () => this.togglePerformanceOverlay());

    // Visual effects toggles - EYE CANDY CONTROLS! *sparkle*
    this.screen.key(['f1'], () => this.toggleAnimations());
    this.screen.key(['f2'], () => this.cycleTheme());
    this.screen.key(['f3'], () => this.toggleDebugMode());

    // Quit keys
    this.screen.key(['q', 'C-c'], () => {
      this.quitAnimated();
    });
  }

  // 🔄 Switch tabs with smooth animations - BUTTERY TRANSITIONS!
  switchTabAnimated(index) {
    if (index === this.currentTab) return;
    
    const oldTab = this.currentTab;
    this.currentTab = index;
    
    // Fade out current tab - *poof*!
    this.animateTabTransition(oldTab, index);
    
    // Update tab selection with animation
    this.widgets.tabs.select(index);
    
    // Update status bar
    this.updateStatusForTab(index);
    
    this.render();
  }

  // 🎭 Animate tab transition - SMOOTH SWITCHING!
  animateTabTransition(fromIndex, toIndex) {
    const containers = [
      this.widgets.dashboardContainer,
      this.widgets.throttlesContainer,
      this.widgets.filtersContainer,
      this.widgets.exportContainer,
      this.widgets.retryContainer,
      this.widgets.helpContainer
    ];

    // Hide all containers first
    containers.forEach(container => {
      if (container) container.hide();
    });

    // Show target container with animation
    if (containers[toIndex]) {
      containers[toIndex].show();
      // Could add fade-in effect here with blessed
    }
  }

  // 🚀 Set up engine event listeners - REAL-TIME MAGIC!
  setupEngineEvents() {
    // Stats updates with smooth counter animations! *zoom*
    this.engine.on('stats', (stats) => {
      this.updateCountersAnimated(stats);
      this.updateChartsAnimated(stats);
    });

    // Phase updates with visual feedback
    this.engine.on('phase', ({ phase, message }) => {
      this.logAnimated(`🚀 ${phase.toUpperCase()}: ${message}`, 'cyan');
      this.updateStatusAnimated(`Phase: ${phase}`);
    });

    // Model/endpoint events with live updates
    this.engine.on('model', (model) => {
      this.data.models.push(model);
      this.logAnimated(`📦 Model: ${model.id}`, 'green');
      this.updateProgress();
    });

    this.engine.on('endpoint', ({ modelId, endpoint }) => {
      this.data.endpoints.push({ modelId, ...endpoint });
      this.logAnimated(`🔌 Endpoint: ${modelId} → ${endpoint.provider_name}`, 'blue');
      this.updateProgress();
    });

    // Export progress with smooth bars
    this.engine.on('exportProgress', (state) => {
      this.data.exportState = state;
      this.updateExportProgressAnimated(state);
    });

    // Errors with visual alerts - handle gracefully! *whoosh*
    this.engine.on('error', (error) => {
      this.logAnimated(`❌ Error: ${error.message}`, 'red');
      this.flashError();
    });
  }

  // 🔢 Update counters with smooth animations - BUTTER SMOOTH!
  updateCountersAnimated(stats) {
    this.data.stats = stats;
    
    // Set target values for smooth animation
    this.animations.counters.target = {
      queued: stats.queued,
      inflight: stats.inflight,
      completed: stats.completed,
      failed: stats.failed
    };
  }

  // 🔢 Update animated counters - SMOOTH INTERPOLATION!
  updateAnimatedCounters() {
    Object.entries(this.widgets.counters).forEach(([key, counter]) => {
      if (key === 'total' || !counter.display) return;
      
      const current = counter.currentValue || 0;
      const target = this.animations.counters.target[key] || 0;
      
      if (Math.abs(target - current) > 0.1) {
        // Smooth interpolation - MATHEMATICAL BEAUTY! *equation*
        const newValue = current + (target - current) * this.animations.counters.speed;
        counter.currentValue = newValue;
        
        // Update display with animated value
        const displayValue = Math.round(newValue);
        const label = this.getCounterLabel(key);
        counter.display.setContent(`${label}: ${displayValue}`);
      }
    });

    // Update total counter with calculated values
    if (this.widgets.counters.total) {
      const stats = this.data.stats;
      const rate = this.calculateRequestRate(stats);
      const successRate = this.calculateSuccessRate(stats);
      
      this.widgets.counters.total.setContent(
        `📊 Total: ${stats.totalRequests} | Rate: ${rate} req/s | Success: ${successRate}%`
      );
    }
  }

  // 📈 Update charts with smooth animations - LIQUID DATA!
  updateChartsAnimated(stats) {
    // Update request rate sparkline - SMOOTH CURVES! *wave*
    this.animations.sparklines.requests.push(this.calculateInstantRate(stats));
    if (this.animations.sparklines.requests.length > this.animations.sparklines.maxLength) {
      this.animations.sparklines.requests.shift();
    }

    // Update error rate sparkline - ALERT TRACKING!
    this.animations.sparklines.errors.push(stats.failed || 0);
    if (this.animations.sparklines.errors.length > this.animations.sparklines.maxLength) {
      this.animations.sparklines.errors.shift();
    }
  }

  // 📊 Update chart animations - VISUAL FLOW!
  updateChartAnimations() {
    // Update request chart with smooth data
    if (this.widgets.requestChart) {
      const data = [{
        title: 'Requests/sec',
        x: this.animations.sparklines.requests.map((_, i) => i),
        y: this.animations.sparklines.requests,
        style: { line: 'cyan' }
      }];
      this.widgets.requestChart.setData(data);
    }

    // Update error chart
    if (this.widgets.errorChart) {
      const data = [{
        title: 'Errors/sec',
        x: this.animations.sparklines.errors.map((_, i) => i),
        y: this.animations.sparklines.errors,
        style: { line: 'red' }
      }];
      this.widgets.errorChart.setData(data);
    }
  }

  // 📝 Log with animations - SMOOTH TEXT EFFECTS!
  logAnimated(message, color = 'white') {
    const timestamp = new Date().toLocaleTimeString();
    const coloredMessage = color !== 'white' ? `{${color}-fg}${message}{/}` : message;
    const logEntry = `{gray-fg}[${timestamp}]{/} ${coloredMessage}`;
    
    if (this.widgets.activityLog) {
      this.widgets.activityLog.log(logEntry);
    }
    
    this.render();
  }

  // ⚡ Toggle census with animation - SMOOTH OPERATIONS!
  async toggleCensusAnimated() {
    if (this.engine && this.data.stats.startTime) {
      this.logAnimated('⏹️ Stopping census collection...', 'yellow');
      this.updateStatusAnimated('Stopping...');
    } else {
      this.logAnimated('🚀 Starting census at LIGHTSPEED!', 'green');
      this.updateStatusAnimated('Starting collection...');
      try {
        await this.engine.run();
      } catch (error) {
        this.logAnimated(`💥 Census failed: ${error.message}`, 'red');
        this.flashError();
      }
    }
  }

  // 📦 Start export with animation - SMOOTH PACKAGING!
  async startExportAnimated() {
    this.logAnimated('📤 Starting export with SMOOTH progress...', 'cyan');
    try {
      await this.engine.exportData();
      this.logAnimated('✅ Export completed with STYLE!', 'green');
      this.flashSuccess();
    } catch (error) {
      this.logAnimated(`💥 Export failed: ${error.message}`, 'red');
      this.flashError();
    }
  }

  // 🔄 Retry failed with animation - RECOVERY MAGIC!
  async retryFailedAnimated() {
    if (this.data.stats.failed === 0) {
      this.logAnimated('✅ No failed requests to retry!', 'green');
      return;
    }
    
    this.logAnimated(`🔄 Retrying ${this.data.stats.failed} failed requests...`, 'yellow');
    try {
      await this.engine.retryFailed();
      this.logAnimated('✅ Retry completed with FINESSE!', 'green');
      this.flashSuccess();
    } catch (error) {
      this.logAnimated(`💥 Retry failed: ${error.message}`, 'red');
      this.flashError();
    }
  }

  // 🧹 Clear log with animation - SMOOTH CLEANUP!
  clearLogAnimated() {
    if (this.widgets.activityLog) {
      this.widgets.activityLog.setContent('');
      this.logAnimated('🧹 Activity log cleared with PRECISION!', 'yellow');
    }
  }

  // 📊 Toggle performance overlay - GEEK MODE!
  togglePerformanceOverlay() {
    const overlay = this.widgets.performanceOverlay;
    if (overlay.hidden) {
      overlay.show();
    } else {
      overlay.hide();
    }
    this.render();
  }

  // 🎨 Update performance display - OPTIMIZATION METRICS!
  updatePerformanceDisplay() {
    if (this.widgets.performanceOverlay && !this.widgets.performanceOverlay.hidden) {
      const content = `FPS: ${this.performance.fps.toFixed(1)}
Renders: ${this.performance.renderCount}
Memory: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB
Uptime: ${Math.round(process.uptime())}s
Counters: ${Object.keys(this.widgets.counters).length}
Events: ${this.engine?.listenerCount?.('stats') || 0}`;
      
      this.widgets.performanceText.setContent(content);
    }
  }

  // 📊 Update performance metrics - FPS TRACKING!
  updatePerformanceMetrics() {
    const now = Date.now();
    this.performance.renderCount++;
    
    if (now - this.performance.lastRender >= 1000) {
      this.performance.fps = this.performance.renderCount;
      this.performance.renderCount = 0;
      this.performance.lastRender = now;
    }
  }

  // ⚡ Flash success animation - VICTORY CELEBRATION! *sparkles*
  flashSuccess() {
    if (this.widgets.statusBar) {
      const originalBg = this.widgets.statusBar.style.bg;
      this.widgets.statusBar.style.bg = 'green';
      this.render();
      
      setTimeout(() => {
        this.widgets.statusBar.style.bg = originalBg;
        this.render();
      }, 200);
    }
  }

  // ❌ Flash error animation - ATTENTION GRABBING! *alert*
  flashError() {
    if (this.widgets.statusBar) {
      const originalBg = this.widgets.statusBar.style.bg;
      this.widgets.statusBar.style.bg = 'red';
      this.render();
      
      setTimeout(() => {
        this.widgets.statusBar.style.bg = originalBg;
        this.render();
      }, 300);
    }
  }

  // 📏 Animate resize - SMOOTH SCALING!
  animateResize() {
    // Force re-layout with animation
    this.render();
  }

  // 📊 Update status for tab - CONTEXT AWARENESS!
  updateStatusForTab(tabIndex) {
    const statusMessages = [
      'Dashboard: Live metrics and real-time updates',
      'Throttles: Fine-tune performance parameters',
      'Filters: Precision data selection',
      'Export: Generate immutable artifacts',
      'Retry: Smart failure recovery',
      'Help: Comprehensive guide and shortcuts'
    ];
    
    this.updateStatusAnimated(statusMessages[tabIndex] || 'Unknown tab');
  }

  // 📝 Update status with animation - SMOOTH MESSAGES!
  updateStatusAnimated(message) {
    if (this.widgets.statusText) {
      this.widgets.statusText.setContent(`⚡ ${message}`);
      this.render();
    }
  }

  // 📊 Generate help content - COMPREHENSIVE GUIDE!
  generateHelpContent() {
    return `{cyan-fg}⚡ OPENROUTER CENSUS TUI - LIGHTNING EDITION{/}

{bold}🎹 KEYBOARD SHORTCUTS:{/}
  {yellow-fg}Navigation:{/}
    Tab/Shift+Tab    Navigate between tabs
    1-6             Direct tab access
    ↑/↓             Navigate within tabs
    Enter           Select/activate item
    Space           Toggle checkboxes

  {yellow-fg}Quick Actions:{/}
    s               Start/stop census collection
    e               Export current data
    r               Retry failed requests
    c               Clear activity log
    p               Toggle performance overlay

  {yellow-fg}Visual Effects:{/}
    F1              Toggle animations
    F2              Cycle color themes
    F3              Toggle debug mode

  {yellow-fg}System:{/}
    q/Ctrl+C        Quit application

{bold}📊 FEATURES:{/}
  {green-fg}• Real-time animated counters{/}
  {green-fg}• Live throttle adjustment{/}
  {green-fg}• Advanced filtering system{/}
  {green-fg}• Multiple export formats{/}
  {green-fg}• Smart retry with backoff{/}
  {green-fg}• Performance monitoring{/}
  {green-fg}• Smooth animations throughout{/}

{bold}🚀 TABS OVERVIEW:{/}
  {cyan-fg}Dashboard{/} - Live metrics and activity feed
  {yellow-fg}Throttles{/} - Real-time performance tuning
  {magenta-fg}Filters{/}   - Precision data selection
  {green-fg}Export{/}    - Immutable artifact generation
  {red-fg}Retry{/}     - Smart failure recovery
  {white-fg}Help{/}      - This comprehensive guide

{bold}💡 TIPS:{/}
  • Use animated counters to monitor progress
  • Adjust throttles during collection for optimal speed
  • Apply filters before starting for targeted collection
  • Export includes schemas and checksums for reproducibility
  • Smart retry analyzes patterns for better success rates

{bold}🎨 VISUAL INDICATORS:{/}
  {green-fg}Green{/}   - Success, completion, good status
  {yellow-fg}Yellow{/}  - In progress, warnings, pending
  {red-fg}Red{/}     - Errors, failures, alerts
  {cyan-fg}Cyan{/}    - Information, active elements
  {magenta-fg}Magenta{/} - Special features, advanced options

{bold}⚡ Built with LIGHTSPEED performance in mind!{/}
Press any key to return to the action...`;
  }

  // 🎬 Show welcome animation - SPECTACULAR INTRO!
  showWelcome() {
    this.logAnimated('⚡ Welcome to OpenRouter Census TUI - LIGHTNING EDITION v2.0!', 'cyan');
    this.logAnimated('🚀 Ready for LIGHTSPEED data collection with SMOOTH animations!', 'green');
    this.logAnimated('💡 Press "s" to start, Tab to navigate, "q" to quit', 'yellow');
    this.logAnimated('🎨 Visual effects and real-time updates ENABLED!', 'magenta');
  }

  // 📊 Calculate request rate - PERFORMANCE METRICS!
  calculateRequestRate(stats) {
    if (!stats.startTime) return '0.00';
    const elapsed = (Date.now() - stats.startTime.getTime()) / 1000;
    return elapsed > 0 ? (stats.completed / elapsed).toFixed(2) : '0.00';
  }

  // 📊 Calculate success rate - RELIABILITY METRICS!
  calculateSuccessRate(stats) {
    const total = stats.completed + stats.failed;
    return total > 0 ? ((stats.completed / total) * 100).toFixed(1) : '0.0';
  }

  // 📊 Calculate instant rate - REAL-TIME METRICS!
  calculateInstantRate(stats) {
    // This would calculate the instantaneous rate
    // For now, return the current completion rate
    return this.calculateRequestRate(stats) * 1 || 0;
  }

  // 🏷️ Get counter label - DISPLAY HELPERS!
  getCounterLabel(key) {
    const labels = {
      queued: '⏳ Queued',
      inflight: '🚀 Inflight', 
      completed: '✅ Completed',
      failed: '❌ Failed'
    };
    return labels[key] || key;
  }

  // 📊 Format live ticker - STATUS BAR INFO!
  formatLiveTicker() {
    const stats = this.data.stats;
    const rate = this.calculateRequestRate(stats);
    const success = this.calculateSuccessRate(stats);
    return `🔥 ${stats.completed} done | ${stats.inflight} active | ${rate} req/s | ${success}% success`;
  }

  // 📊 Update progress indicators - VISUAL FEEDBACK!
  updateProgress() {
    if (this.widgets.modelsProgress) {
      const modelProgress = Math.min(100, (this.data.models.length / 500) * 100);
      this.widgets.modelsProgress.setPercent(modelProgress);
    }
    
    if (this.widgets.endpointsProgress) {
      const endpointProgress = Math.min(100, (this.data.endpoints.length / 2000) * 100);
      this.widgets.endpointsProgress.setPercent(endpointProgress);
    }
  }

  // 📦 Update export progress with animation - SMOOTH EXPORT!
  updateExportProgressAnimated(state) {
    // This would update export progress in the export panel
    if (this.components.exports) {
      this.components.exports.updateProgress(state);
    }
  }

  // 🎨 Render the screen - MAKE IT BEAUTIFUL!
  render() {
    this.screen.render();
  }

  // 👋 Quit with animation - GRACEFUL EXIT!
  quitAnimated() {
    this.logAnimated('👋 Thanks for using OpenRouter Census TUI - LIGHTNING EDITION!', 'cyan');
    this.logAnimated('✨ May your data always be SMOOTH and your APIs FAST!', 'magenta');
    
    // Brief pause for goodbye message
    setTimeout(() => {
      process.exit(0);
    }, 1000);
  }
}

// 🚀 Main export function - ENTRY POINT!
export async function startTUI() {
  const dashboard = new TUIDashboard();
  await dashboard.start();
}
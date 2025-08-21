import blessed from 'blessed';
import contrib from 'blessed-contrib';

// 🔄 RETRY PANEL - SECOND CHANCES WITH STYLE!
export class RetryPanel {
  constructor(parent, engine) {
    this.parent = parent;
    this.engine = engine;
    this.widgets = {};
    
    // Retry configuration - SMART RECOVERY! *whoosh*
    this.config = {
      maxRetries: 3,
      baseDelay: 1000, // 1 second
      maxDelay: 60000, // 1 minute
      backoffMultiplier: 2,
      jitterEnabled: true,
      retryStrategies: {
        exponential: true,
        linear: false,
        fixed: false
      },
      conditions: {
        timeouts: true,
        rateLimits: true,
        serverErrors: true,
        networkErrors: true,
        authErrors: false
      }
    };

    // Retry state - LIVE RECOVERY TRACKING! *zoom*
    this.retryState = {
      totalFailed: 0,
      retryable: 0,
      inProgress: false,
      currentAttempt: 0,
      successfulRetries: 0,
      permanentFailures: 0,
      queue: [],
      history: []
    };

    // Error analysis - PATTERN RECOGNITION! *pew*
    this.errorStats = {
      byType: new Map(),
      byUrl: new Map(),
      byTime: [],
      patterns: []
    };

    this.createLayout();
    this.setupKeyBindings();
    this.setupEventListeners();
    this.updateDisplays();
  }

  // 🏗️ Create the main layout - RECOVERY COMMAND CENTER!
  createLayout() {
    // Main container
    this.container = blessed.box({
      parent: this.parent,
      top: 0,
      left: 0,
      right: 0,
      height: '100%',
      border: { type: 'line' },
      label: '🔄 Retry Controls - SECOND CHANCES WITH SMART RECOVERY!',
      style: { border: { fg: 'red' } }
    });

    // Current status overview - INSTANT AWARENESS!
    this.createStatusOverview();

    // Retry strategy configuration - INTELLIGENT RECOVERY!
    this.createStrategyConfig();

    // Backoff visualization - BEAUTIFUL TIMING DISPLAY! *swoosh*
    this.createBackoffVisualization();

    // Error analysis - PATTERN RECOGNITION!
    this.createErrorAnalysis();

    // Retry queue - WHAT'S WAITING! *pew*
    this.createRetryQueue();

    // Action controls - RETRY POWER!
    this.createActionControls();
  }

  // 📊 Create status overview - INSTANT AWARENESS!
  createStatusOverview() {
    const statusBox = blessed.box({
      parent: this.container,
      top: 1,
      left: 1,
      right: 1,
      height: 5,
      border: { type: 'line' },
      label: '📊 Retry Status Overview',
      style: { border: { fg: 'cyan' } }
    });

    // Status counters grid - RAPID INFO! *zoom*
    this.widgets.totalFailedText = blessed.text({
      parent: statusBox,
      top: 1,
      left: 2,
      width: '22%',
      content: `❌ Total Failed: ${this.retryState.totalFailed}`,
      style: { fg: 'red' }
    });

    this.widgets.retryableText = blessed.text({
      parent: statusBox,
      top: 1,
      left: '25%',
      width: '22%',
      content: `🔄 Retryable: ${this.retryState.retryable}`,
      style: { fg: 'yellow' }
    });

    this.widgets.successfulText = blessed.text({
      parent: statusBox,
      top: 1,
      left: '50%',
      width: '22%',
      content: `✅ Recovered: ${this.retryState.successfulRetries}`,
      style: { fg: 'green' }
    });

    this.widgets.permanentText = blessed.text({
      parent: statusBox,
      top: 1,
      right: 2,
      width: '22%',
      content: `💀 Permanent: ${this.retryState.permanentFailures}`,
      style: { fg: 'magenta' }
    });

    // Success rate display - RECOVERY METRICS!
    this.widgets.successRateText = blessed.text({
      parent: statusBox,
      top: 3,
      left: 2,
      right: 2,
      content: this.formatSuccessRate(),
      style: { fg: 'white', bold: true }
    });
  }

  // ⚙️ Create retry strategy configuration - INTELLIGENT CONTROL!
  createStrategyConfig() {
    const configBox = blessed.box({
      parent: this.container,
      top: 6,
      left: 1,
      width: '60%',
      height: 12,
      border: { type: 'line' },
      label: '⚙️ Retry Strategy Configuration',
      style: { border: { fg: 'yellow' } }
    });

    // Strategy selection - CHOOSE YOUR APPROACH! *whoosh*
    blessed.text({
      parent: configBox,
      top: 1,
      left: 1,
      content: 'Backoff Strategy:'
    });

    this.widgets.strategyRadio = blessed.radioset({
      parent: configBox,
      top: 2,
      left: 1,
      width: '100%',
      height: 3,
      style: { selected: { fg: 'green' } }
    });

    blessed.radiobutton({
      parent: this.widgets.strategyRadio,
      top: 0,
      text: '📈 Exponential (recommended)',
      checked: this.config.retryStrategies.exponential
    });

    blessed.radiobutton({
      parent: this.widgets.strategyRadio,
      top: 1,
      text: '📏 Linear progression',
      checked: this.config.retryStrategies.linear
    });

    blessed.radiobutton({
      parent: this.widgets.strategyRadio,
      top: 2,
      text: '⏱️ Fixed interval',
      checked: this.config.retryStrategies.fixed
    });

    // Configuration sliders - PRECISE CONTROL! *zoom zoom*
    blessed.text({
      parent: configBox,
      top: 6,
      left: 1,
      content: `Max Retries: ${this.config.maxRetries}`
    });

    this.widgets.maxRetriesSlider = blessed.box({
      parent: configBox,
      top: 7,
      left: 1,
      right: 1,
      height: 1,
      style: { bg: 'blue' },
      content: this.createSliderBar(this.config.maxRetries, 1, 10)
    });

    blessed.text({
      parent: configBox,
      top: 8,
      left: 1,
      content: `Base Delay: ${this.config.baseDelay}ms`
    });

    this.widgets.baseDelaySlider = blessed.box({
      parent: configBox,
      top: 9,
      left: 1,
      right: 1,
      height: 1,
      style: { bg: 'green' },
      content: this.createSliderBar(this.config.baseDelay, 100, 5000)
    });

    // Jitter toggle - RANDOMNESS FOR GOOD! *pew*
    this.widgets.jitterCheck = blessed.checkbox({
      parent: configBox,
      top: 10,
      left: 1,
      text: '🎲 Add jitter (prevents thundering herd)',
      checked: this.config.jitterEnabled,
      style: { selected: { fg: 'green' } }
    });
  }

  // 📊 Create backoff visualization - BEAUTIFUL TIMING DISPLAY!
  createBackoffVisualization() {
    const vizBox = blessed.box({
      parent: this.container,
      top: 6,
      right: 1,
      width: '38%',
      height: 12,
      border: { type: 'line' },
      label: '📊 Backoff Visualization',
      style: { border: { fg: 'magenta' } }
    });

    // Timing chart - VISUAL AWESOMENESS! *swoosh*
    this.widgets.backoffChart = contrib.line({
      parent: vizBox,
      top: 1,
      left: 0,
      right: 0,
      height: 8,
      style: { line: 'red', text: 'white', baseline: 'black' },
      data: this.generateBackoffVisualization()
    });

    // Next retry countdown - LIVE TIMER! *tick tock*
    this.widgets.nextRetryText = blessed.text({
      parent: vizBox,
      bottom: 2,
      left: 1,
      right: 1,
      content: '⏳ Next retry: Not scheduled',
      style: { fg: 'cyan', bold: true }
    });
  }

  // 🔍 Create error analysis - PATTERN RECOGNITION!
  createErrorAnalysis() {
    const analysisBox = blessed.box({
      parent: this.container,
      top: 18,
      left: 1,
      right: 1,
      height: 8,
      border: { type: 'line' },
      label: '🔍 Error Analysis & Patterns',
      style: { border: { fg: 'green' } }
    });

    // Error types chart - CATEGORIZED FAILURES! *zoom*
    this.widgets.errorTypesChart = contrib.donut({
      parent: analysisBox,
      top: 1,
      left: 1,
      width: '30%',
      height: 6,
      label: 'Error Types',
      radius: 8,
      arcWidth: 3,
      data: this.generateErrorTypeData()
    });

    // Error patterns list - SMART DETECTION! *pew pew*
    this.widgets.patternsText = blessed.text({
      parent: analysisBox,
      top: 1,
      left: '32%',
      width: '35%',
      height: 6,
      content: this.formatErrorPatterns(),
      style: { fg: 'white' }
    });

    // Recommendations - AI-POWERED SUGGESTIONS! *sparkle*
    this.widgets.recommendationsText = blessed.text({
      parent: analysisBox,
      top: 1,
      right: 1,
      width: '32%',
      height: 6,
      content: this.generateRecommendations(),
      style: { fg: 'cyan' }
    });
  }

  // 📋 Create retry queue - WHAT'S WAITING!
  createRetryQueue() {
    this.widgets.retryQueue = blessed.list({
      parent: this.container,
      top: 26,
      left: 1,
      right: 1,
      height: 8,
      border: { type: 'line' },
      label: '📋 Retry Queue (Next attempts)',
      style: { 
        border: { fg: 'yellow' },
        selected: { bg: 'cyan', fg: 'black' }
      },
      mouse: true,
      keys: true,
      scrollable: true
    });
  }

  // 🔘 Create action controls - RETRY POWER!
  createActionControls() {
    const controlBox = blessed.box({
      parent: this.container,
      bottom: 1,
      left: 1,
      right: 1,
      height: 4,
      border: { type: 'line' },
      label: '⚡ Retry Actions',
      style: { border: { fg: 'red' } }
    });

    // Retry all button - MASS RECOVERY! *whoosh*
    this.widgets.retryAllButton = blessed.button({
      parent: controlBox,
      top: 1,
      left: 2,
      width: 15,
      height: 1,
      content: '🔄 Retry All',
      style: {
        bg: 'green',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Retry selected button - TARGETED RECOVERY!
    this.widgets.retrySelectedButton = blessed.button({
      parent: controlBox,
      top: 1,
      left: 19,
      width: 16,
      height: 1,
      content: '🎯 Retry Selected',
      style: {
        bg: 'blue',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Clear failures button - CLEAN SLATE!
    this.widgets.clearFailuresButton = blessed.button({
      parent: controlBox,
      top: 1,
      left: 37,
      width: 16,
      height: 1,
      content: '🧹 Clear Failed',
      style: {
        bg: 'red',
        fg: 'white',
        hover: { bg: 'magenta', fg: 'white' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Smart retry button - AI-POWERED! *sparkles*
    this.widgets.smartRetryButton = blessed.button({
      parent: controlBox,
      top: 1,
      right: 2,
      width: 15,
      height: 1,
      content: '🧠 Smart Retry',
      style: {
        bg: 'magenta',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Progress indicator for active retries - LIVE FEEDBACK!
    this.widgets.retryProgress = blessed.progressbar({
      parent: controlBox,
      top: 2,
      left: 2,
      right: 2,
      height: 1,
      style: {
        bar: { bg: 'green' },
        bg: 'gray'
      },
      filled: 0
    });

    // Button event handlers - INSTANT RESPONSE! *pew pew*
    this.widgets.retryAllButton.on('press', () => this.retryAll());
    this.widgets.retrySelectedButton.on('press', () => this.retrySelected());
    this.widgets.clearFailuresButton.on('press', () => this.clearFailures());
    this.widgets.smartRetryButton.on('press', () => this.smartRetry());
  }

  // 🎹 Set up keyboard bindings - LIGHTNING-FAST RECOVERY!
  setupKeyBindings() {
    // Quick retry actions - INSTANT CONTROL! *zoom*
    this.parent.key(['r'], () => this.retryAll());
    this.parent.key(['s'], () => this.smartRetry());
    this.parent.key(['c'], () => this.clearFailures());
    this.parent.key(['t'], () => this.retrySelected());

    // Configuration adjustments - LIVE TUNING!
    this.parent.key(['left'], () => this.adjustConfig('decrease'));
    this.parent.key(['right'], () => this.adjustConfig('increase'));
    
    // Strategy switching - RAPID CHANGES!
    this.parent.key(['1'], () => this.setStrategy('exponential'));
    this.parent.key(['2'], () => this.setStrategy('linear'));
    this.parent.key(['3'], () => this.setStrategy('fixed'));
    
    // Jitter toggle - RANDOMNESS CONTROL!
    this.parent.key(['j'], () => this.toggleJitter());
  }

  // 🎧 Set up event listeners - REAL-TIME UPDATES!
  setupEventListeners() {
    if (this.engine) {
      // Failed request events - CAPTURE FAILURES! *net*
      this.engine.on('error', (error) => {
        this.handleFailedRequest(error);
      });

      // Retry events - TRACK RECOVERY! *zoom*
      this.engine.on('retryStarted', (data) => {
        this.handleRetryStarted(data);
      });

      this.engine.on('retryCompleted', (data) => {
        this.handleRetryCompleted(data);
      });

      this.engine.on('retryFailed', (data) => {
        this.handleRetryFailed(data);
      });
    }

    // Update timer - LIVE REFRESH! *tick*
    setInterval(() => {
      this.updateCountdown();
      this.updateDisplays();
    }, 1000);
  }

  // 🔄 Retry all failed requests - MASS RECOVERY!
  async retryAll() {
    if (this.retryState.retryable === 0) {
      this.showMessage('No retryable requests found!', 'yellow');
      return;
    }

    this.retryState.inProgress = true;
    this.updateActionButtons();

    try {
      if (this.engine) {
        await this.engine.retryFailed();
      } else {
        await this.simulateRetry('all');
      }
    } catch (error) {
      this.showMessage(`Retry failed: ${error.message}`, 'red');
    }

    this.retryState.inProgress = false;
    this.updateActionButtons();
  }

  // 🎯 Retry selected requests - TARGETED RECOVERY!
  async retrySelected() {
    const selectedIndex = this.widgets.retryQueue.getSelected();
    if (selectedIndex === -1) {
      this.showMessage('No request selected!', 'yellow');
      return;
    }

    this.retryState.inProgress = true;
    await this.simulateRetry('selected');
    this.retryState.inProgress = false;
    this.updateActionButtons();
  }

  // 🧠 Smart retry - AI-POWERED RECOVERY! *sparkles*
  async smartRetry() {
    // Analyze error patterns and retry only the most likely to succeed
    const smartQueue = this.analyzeForSmartRetry();
    
    if (smartQueue.length === 0) {
      this.showMessage('No suitable requests for smart retry!', 'yellow');
      return;
    }

    this.retryState.inProgress = true;
    await this.simulateRetry('smart', smartQueue);
    this.retryState.inProgress = false;
    this.updateActionButtons();
  }

  // 🧹 Clear failed requests - CLEAN SLATE!
  clearFailures() {
    this.retryState = {
      ...this.retryState,
      totalFailed: 0,
      retryable: 0,
      queue: [],
      history: []
    };

    this.errorStats = {
      byType: new Map(),
      byUrl: new Map(),
      byTime: [],
      patterns: []
    };

    this.updateDisplays();
    this.showMessage('Cleared all failed requests!', 'green');
  }

  // 📥 Handle failed request - CAPTURE AND ANALYZE!
  handleFailedRequest(error) {
    this.retryState.totalFailed++;
    
    // Analyze if retryable - SMART CLASSIFICATION! *brain*
    const isRetryable = this.isRetryableError(error);
    if (isRetryable) {
      this.retryState.retryable++;
      this.retryState.queue.push({
        url: error.url || 'unknown',
        error: error.message,
        timestamp: new Date(),
        attempts: 0,
        nextAttempt: this.calculateNextAttempt(0)
      });
    } else {
      this.retryState.permanentFailures++;
    }

    // Update error statistics - PATTERN RECOGNITION!
    this.updateErrorStats(error);
    this.updateDisplays();
  }

  // 🚀 Handle retry started
  handleRetryStarted(data) {
    this.retryState.currentAttempt++;
    this.updateDisplays();
  }

  // ✅ Handle retry completed
  handleRetryCompleted(data) {
    this.retryState.successfulRetries++;
    this.retryState.retryable = Math.max(0, this.retryState.retryable - 1);
    this.updateDisplays();
  }

  // ❌ Handle retry failed
  handleRetryFailed(data) {
    // Move to permanent failures if max retries exceeded
    this.retryState.permanentFailures++;
    this.retryState.retryable = Math.max(0, this.retryState.retryable - 1);
    this.updateDisplays();
  }

  // 🧠 Analyze error for retry eligibility - SMART CLASSIFICATION!
  isRetryableError(error) {
    const message = error.message.toLowerCase();
    
    // Check configured retry conditions - INTELLIGENT DECISIONS!
    if (this.config.conditions.timeouts && message.includes('timeout')) return true;
    if (this.config.conditions.rateLimits && message.includes('rate limit')) return true;
    if (this.config.conditions.serverErrors && message.includes('500')) return true;
    if (this.config.conditions.networkErrors && message.includes('network')) return true;
    if (this.config.conditions.authErrors && message.includes('401')) return true;

    return false;
  }

  // ⏰ Calculate next retry attempt time - SMART TIMING!
  calculateNextAttempt(attemptNumber) {
    let delay = this.config.baseDelay;
    
    if (this.config.retryStrategies.exponential) {
      delay = this.config.baseDelay * Math.pow(this.config.backoffMultiplier, attemptNumber);
    } else if (this.config.retryStrategies.linear) {
      delay = this.config.baseDelay + (attemptNumber * this.config.baseDelay);
    }
    // Fixed strategy uses baseDelay as-is

    // Apply max delay cap - REASONABLE LIMITS!
    delay = Math.min(delay, this.config.maxDelay);
    
    // Add jitter if enabled - PREVENT THUNDERING HERD! *scatter*
    if (this.config.jitterEnabled) {
      delay += Math.random() * (delay * 0.1); // 10% jitter
    }

    return new Date(Date.now() + delay);
  }

  // 🎭 Simulate retry process - DEMO FUNCTIONALITY!
  async simulateRetry(type, queue = null) {
    const items = queue || this.retryState.queue;
    const totalItems = type === 'all' ? this.retryState.retryable : 
                      type === 'selected' ? 1 : items.length;
    
    for (let i = 0; i < totalItems; i++) {
      this.widgets.retryProgress.setProgress((i / totalItems) * 100);
      
      // Simulate retry delay - REALISTIC TIMING! *tick*
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Random success/failure - REALISTIC OUTCOMES!
      if (Math.random() > 0.3) {
        this.retryState.successfulRetries++;
        this.retryState.retryable = Math.max(0, this.retryState.retryable - 1);
      }
      
      this.updateDisplays();
      this.parent.render();
    }
    
    this.widgets.retryProgress.setProgress(0);
  }

  // 🧠 Analyze for smart retry - PATTERN-BASED SELECTION!
  analyzeForSmartRetry() {
    return this.retryState.queue.filter(item => {
      // Only retry items that haven't exceeded max attempts
      if (item.attempts >= this.config.maxRetries) return false;
      
      // Prioritize timeout and rate limit errors - HIGHER SUCCESS RATE!
      const error = item.error.toLowerCase();
      if (error.includes('timeout') || error.includes('rate limit')) return true;
      
      // Skip permanent-looking errors
      if (error.includes('404') || error.includes('403')) return false;
      
      return true;
    });
  }

  // 📊 Update error statistics - PATTERN RECOGNITION!
  updateErrorStats(error) {
    const errorType = this.classifyError(error);
    
    // Update by type count - CATEGORIZATION! *sort*
    this.errorStats.byType.set(errorType, 
      (this.errorStats.byType.get(errorType) || 0) + 1);
    
    // Update by URL count - URL PATTERNS!
    const url = error.url || 'unknown';
    this.errorStats.byUrl.set(url, 
      (this.errorStats.byUrl.get(url) || 0) + 1);
    
    // Add to time series - TEMPORAL ANALYSIS!
    this.errorStats.byTime.push({
      timestamp: new Date(),
      type: errorType,
      url: url
    });
    
    // Keep only last 100 entries - MEMORY MANAGEMENT!
    if (this.errorStats.byTime.length > 100) {
      this.errorStats.byTime = this.errorStats.byTime.slice(-100);
    }
  }

  // 🏷️ Classify error type - SMART CATEGORIZATION!
  classifyError(error) {
    const message = error.message.toLowerCase();
    
    if (message.includes('timeout')) return 'timeout';
    if (message.includes('rate limit')) return 'rate_limit';
    if (message.includes('500')) return 'server_error';
    if (message.includes('404')) return 'not_found';
    if (message.includes('403')) return 'forbidden';
    if (message.includes('401')) return 'unauthorized';
    if (message.includes('network')) return 'network';
    
    return 'other';
  }

  // 🔄 Update all displays - COMPREHENSIVE REFRESH!
  updateDisplays() {
    this.updateStatusCounters();
    this.updateBackoffChart();
    this.updateRetryQueue();
    this.updateErrorAnalysis();
    this.updateActionButtons();
    this.parent.render();
  }

  // 📊 Update status counters - LIVE METRICS!
  updateStatusCounters() {
    this.widgets.totalFailedText.setContent(`❌ Total Failed: ${this.retryState.totalFailed}`);
    this.widgets.retryableText.setContent(`🔄 Retryable: ${this.retryState.retryable}`);
    this.widgets.successfulText.setContent(`✅ Recovered: ${this.retryState.successfulRetries}`);
    this.widgets.permanentText.setContent(`💀 Permanent: ${this.retryState.permanentFailures}`);
    this.widgets.successRateText.setContent(this.formatSuccessRate());
  }

  // 📈 Update backoff chart - VISUAL TIMING!
  updateBackoffChart() {
    this.widgets.backoffChart.setData(this.generateBackoffVisualization());
  }

  // 📋 Update retry queue display - PENDING REQUESTS!
  updateRetryQueue() {
    const items = this.retryState.queue.map((item, index) => {
      const timeUntil = item.nextAttempt > new Date() ? 
        Math.ceil((item.nextAttempt - new Date()) / 1000) : 0;
      return `${index + 1}. ${item.url.substring(0, 40)}... (${timeUntil}s) [${item.attempts}/${this.config.maxRetries}]`;
    });
    
    this.widgets.retryQueue.setItems(items);
  }

  // 🔍 Update error analysis - PATTERN DISPLAY!
  updateErrorAnalysis() {
    this.widgets.errorTypesChart.setData(this.generateErrorTypeData());
    this.widgets.patternsText.setContent(this.formatErrorPatterns());
    this.widgets.recommendationsText.setContent(this.generateRecommendations());
  }

  // 🔘 Update action buttons - STATE-AWARE UI!
  updateActionButtons() {
    const hasRetryable = this.retryState.retryable > 0;
    const inProgress = this.retryState.inProgress;
    
    // Enable/disable buttons based on state - SMART CONTROLS! *brain*
    if (inProgress) {
      this.widgets.retryAllButton.style.bg = 'gray';
      this.widgets.smartRetryButton.style.bg = 'gray';
    } else {
      this.widgets.retryAllButton.style.bg = hasRetryable ? 'green' : 'gray';
      this.widgets.smartRetryButton.style.bg = hasRetryable ? 'magenta' : 'gray';
    }
  }

  // ⏳ Update countdown timer - LIVE TIMING!
  updateCountdown() {
    if (this.retryState.queue.length === 0) {
      this.widgets.nextRetryText.setContent('⏳ Next retry: Not scheduled');
      return;
    }

    const nextItem = this.retryState.queue.reduce((earliest, item) => 
      item.nextAttempt < earliest.nextAttempt ? item : earliest);
    
    const timeUntil = Math.max(0, Math.ceil((nextItem.nextAttempt - new Date()) / 1000));
    
    if (timeUntil > 0) {
      this.widgets.nextRetryText.setContent(`⏳ Next retry: ${timeUntil}s (${nextItem.url.substring(0, 20)}...)`);
    } else {
      this.widgets.nextRetryText.setContent('⏳ Next retry: Ready now!');
    }
  }

  // 📈 Generate backoff visualization data - TIMING CURVES!
  generateBackoffVisualization() {
    const points = [];
    for (let i = 0; i < this.config.maxRetries; i++) {
      const nextAttempt = this.calculateNextAttempt(i);
      const delay = nextAttempt.getTime() - Date.now();
      points.push(delay / 1000); // Convert to seconds
    }

    return [{
      title: 'Backoff Delay (seconds)',
      x: Array.from({length: points.length}, (_, i) => i + 1),
      y: points,
      style: { line: 'red' }
    }];
  }

  // 🍩 Generate error type donut chart data - VISUAL CATEGORIES!
  generateErrorTypeData() {
    const data = [];
    this.errorStats.byType.forEach((count, type) => {
      data.push({
        label: type.replace('_', ' '),
        percent: count,
        color: this.getErrorTypeColor(type)
      });
    });
    
    return data.length > 0 ? data : [{ label: 'No errors', percent: 100, color: 'green' }];
  }

  // 🎨 Get color for error type - VISUAL CODING!
  getErrorTypeColor(type) {
    const colors = {
      timeout: 'yellow',
      rate_limit: 'cyan',
      server_error: 'red',
      network: 'blue',
      not_found: 'magenta',
      other: 'white'
    };
    return colors[type] || 'white';
  }

  // 📊 Format error patterns - PATTERN DISPLAY!
  formatErrorPatterns() {
    if (this.errorStats.byTime.length === 0) {
      return '🔍 Pattern Detection:\n\nNo errors to analyze yet.\n\nPatterns will appear here\nonce failures are detected.';
    }

    let content = '🔍 Detected Patterns:\n\n';
    
    // Time-based patterns - TEMPORAL ANALYSIS!
    const recentErrors = this.errorStats.byTime.slice(-10);
    const timeSpan = recentErrors.length > 1 ? 
      (recentErrors[recentErrors.length - 1].timestamp - recentErrors[0].timestamp) / 1000 : 0;
    
    if (timeSpan > 0) {
      const errorRate = recentErrors.length / timeSpan;
      content += `📈 Error rate: ${errorRate.toFixed(2)}/s\n`;
    }

    // URL patterns - ENDPOINT ANALYSIS!
    const topUrls = Array.from(this.errorStats.byUrl.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    
    if (topUrls.length > 0) {
      content += '\n🔗 Top failing URLs:\n';
      topUrls.forEach(([url, count]) => {
        const shortUrl = url.substring(url.lastIndexOf('/') + 1, url.lastIndexOf('/') + 11);
        content += `  ${shortUrl}... (${count}x)\n`;
      });
    }

    return content;
  }

  // 💡 Generate recommendations - AI-POWERED SUGGESTIONS!
  generateRecommendations() {
    let content = '💡 Smart Suggestions:\n\n';
    
    if (this.retryState.totalFailed === 0) {
      return content + 'No failures yet!\n\nKeep up the good work! 🚀\n\nRecommendations will appear\nwhen failures are detected.';
    }

    // Rate limit suggestions - THROTTLING ADVICE!
    const rateLimitErrors = this.errorStats.byType.get('rate_limit') || 0;
    if (rateLimitErrors > 0) {
      content += '⏰ Rate limit detected:\nConsider reducing concurrency\nor increasing intervals\n\n';
    }

    // Timeout suggestions - TIMING ADVICE!
    const timeoutErrors = this.errorStats.byType.get('timeout') || 0;
    if (timeoutErrors > 0) {
      content += '⏱️ Timeout issues:\nIncrease base delay or\ncheck network conditions\n\n';
    }

    // Success rate advice - STRATEGY OPTIMIZATION!
    const successRate = this.getSuccessRate();
    if (successRate < 0.5) {
      content += '📉 Low success rate:\nConsider exponential backoff\nwith longer delays\n\n';
    } else if (successRate > 0.8) {
      content += '📈 High success rate:\nYou could try more\naggressive settings\n\n';
    }

    return content;
  }

  // 📊 Format success rate display - RECOVERY METRICS!
  formatSuccessRate() {
    const total = this.retryState.totalFailed;
    if (total === 0) {
      return '📊 Success Rate: No failures yet - Perfect! 🎉';
    }

    const rate = this.getSuccessRate();
    const percentage = (rate * 100).toFixed(1);
    const emoji = rate > 0.8 ? '🎉' : rate > 0.5 ? '👍' : '⚠️';
    
    return `📊 Recovery Success Rate: ${percentage}% ${emoji} (${this.retryState.successfulRetries}/${total})`;
  }

  // 📈 Get success rate - CALCULATION HELPER!
  getSuccessRate() {
    const attempted = this.retryState.successfulRetries + this.retryState.permanentFailures;
    return attempted > 0 ? this.retryState.successfulRetries / attempted : 0;
  }

  // 🎚️ Create slider bar visualization - VISUAL CONTROLS!
  createSliderBar(value, min, max) {
    const percent = (value - min) / (max - min);
    const filled = Math.round(percent * 20);
    return '█'.repeat(filled) + '░'.repeat(20 - filled);
  }

  // ⚙️ Adjust configuration - LIVE TUNING!
  adjustConfig(direction) {
    // This would adjust the currently focused control
    // Implementation depends on which control has focus
    this.updateDisplays();
  }

  // 🔄 Set retry strategy - STRATEGY SWITCHING!
  setStrategy(strategy) {
    // Reset all strategies - EXCLUSIVE SELECTION!
    this.config.retryStrategies = {
      exponential: false,
      linear: false,
      fixed: false
    };
    
    this.config.retryStrategies[strategy] = true;
    this.updateBackoffChart();
    this.parent.render();
  }

  // 🎲 Toggle jitter - RANDOMNESS CONTROL!
  toggleJitter() {
    this.config.jitterEnabled = !this.config.jitterEnabled;
    this.widgets.jitterCheck.checked = this.config.jitterEnabled;
    this.parent.render();
  }

  // 💬 Show message - USER FEEDBACK!
  showMessage(text, color = 'white') {
    const message = blessed.message({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: '50%',
      height: 6,
      border: { type: 'line' },
      label: 'Notification',
      style: { 
        border: { fg: color },
        bg: 'black'
      },
      content: text
    });

    setTimeout(() => {
      message.destroy();
      this.parent.render();
    }, 2000);
  }

  // 🎨 Render the panel
  render() {
    this.parent.render();
  }
}

export default RetryPanel;
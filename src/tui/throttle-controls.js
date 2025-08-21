import blessed from 'blessed';
import contrib from 'blessed-contrib';

// ⚡ THROTTLE CONTROLS COMPONENT - REAL-TIME PERFORMANCE TUNING!
export class ThrottleControls {
  constructor(parent, engine) {
    this.parent = parent;
    this.engine = engine;
    this.widgets = {};
    this.values = {
      concurrency: 8,
      reservoir: 100,
      intervalMs: 60000,
      minConcurrency: 1,
      maxConcurrency: 50,
      minReservoir: 10,
      maxReservoir: 1000,
      minInterval: 1000,
      maxInterval: 300000 // 5 minutes
    };
    
    this.createControls();
    this.setupKeyBindings();
  }

  // 🎛️ Create all throttle control widgets - SMOOTH CONTROL PARADISE!
  createControls() {
    // Main container
    this.container = blessed.box({
      parent: this.parent,
      top: 0,
      left: 0,
      right: 0,
      height: '100%',
      border: { type: 'line' },
      label: '⚡ Throttle Controls - REAL-TIME PERFORMANCE TUNING!',
      style: { border: { fg: 'magenta' } }
    });

    // Current stats display - LIVE FEEDBACK! *zoom*
    this.createStatsDisplay();
    
    // Concurrency controls - PARALLELISM POWER!
    this.createConcurrencyControls();
    
    // Reservoir controls - BURST CONTROL! *whoosh*
    this.createReservoirControls();
    
    // Interval controls - TIMING PRECISION!
    this.createIntervalControls();
    
    // Visual indicators - BEAUTIFUL FEEDBACK!
    this.createVisualIndicators();
    
    // Action buttons - INSTANT APPLY!
    this.createActionButtons();
  }

  // 📊 Create current stats display
  createStatsDisplay() {
    const statsBox = blessed.box({
      parent: this.container,
      top: 1,
      left: 1,
      right: 1,
      height: 4,
      border: { type: 'line' },
      label: '📊 Current Performance Stats',
      style: { border: { fg: 'cyan' } }
    });

    this.widgets.currentStats = blessed.text({
      parent: statsBox,
      top: 1,
      left: 1,
      right: 1,
      height: 2,
      content: this.formatCurrentStats()
    });
  }

  // ⚡ Create concurrency controls - PARALLEL POWER!
  createConcurrencyControls() {
    const concurrencyBox = blessed.box({
      parent: this.container,
      top: 5,
      left: 1,
      width: '48%',
      height: 8,
      border: { type: 'line' },
      label: '⚡ Max Concurrency',
      style: { border: { fg: 'yellow' } }
    });

    // Current value display
    this.widgets.concurrencyValue = blessed.text({
      parent: concurrencyBox,
      top: 1,
      left: 1,
      right: 1,
      height: 1,
      content: `Current: ${this.values.concurrency} parallel requests`,
      style: { fg: 'yellow', bold: true }
    });

    // Visual slider representation - *swoosh* SMOOTH!
    this.widgets.concurrencySlider = blessed.box({
      parent: concurrencyBox,
      top: 3,
      left: 1,
      right: 1,
      height: 1,
      style: { bg: 'blue' }
    });

    // Controls hint
    blessed.text({
      parent: concurrencyBox,
      top: 5,
      left: 1,
      content: '← → arrows to adjust, Enter to apply',
      style: { fg: 'gray' }
    });

    this.updateConcurrencySlider();
  }

  // 🚰 Create reservoir controls - BURST MANAGEMENT!
  createReservoirControls() {
    const reservoirBox = blessed.box({
      parent: this.container,
      top: 5,
      right: 1,
      width: '48%',
      height: 8,
      border: { type: 'line' },
      label: '🚰 Request Reservoir',
      style: { border: { fg: 'green' } }
    });

    // Current value display
    this.widgets.reservoirValue = blessed.text({
      parent: reservoirBox,
      top: 1,
      left: 1,
      right: 1,
      height: 1,
      content: `Current: ${this.values.reservoir} requests per window`,
      style: { fg: 'green', bold: true }
    });

    // Visual slider representation
    this.widgets.reservoirSlider = blessed.box({
      parent: reservoirBox,
      top: 3,
      left: 1,
      right: 1,
      height: 1,
      style: { bg: 'green' }
    });

    // Controls hint
    blessed.text({
      parent: reservoirBox,
      top: 5,
      left: 1,
      content: '← → arrows to adjust, Enter to apply',
      style: { fg: 'gray' }
    });

    this.updateReservoirSlider();
  }

  // ⏰ Create interval controls - TIMING IS EVERYTHING!
  createIntervalControls() {
    const intervalBox = blessed.box({
      parent: this.container,
      top: 13,
      left: 1,
      right: 1,
      height: 8,
      border: { type: 'line' },
      label: '⏰ Refresh Interval',
      style: { border: { fg: 'cyan' } }
    });

    // Current value display
    this.widgets.intervalValue = blessed.text({
      parent: intervalBox,
      top: 1,
      left: 1,
      right: 1,
      height: 1,
      content: this.formatInterval(this.values.intervalMs),
      style: { fg: 'cyan', bold: true }
    });

    // Visual slider representation
    this.widgets.intervalSlider = blessed.box({
      parent: intervalBox,
      top: 3,
      left: 1,
      right: 1,
      height: 1,
      style: { bg: 'cyan' }
    });

    // Preset buttons - QUICK SELECTION! *pew pew*
    const presetBox = blessed.box({
      parent: intervalBox,
      top: 5,
      left: 1,
      right: 1,
      height: 1
    });

    ['1s', '30s', '1m', '5m'].forEach((preset, index) => {
      const button = blessed.box({
        parent: presetBox,
        left: index * 8,
        width: 6,
        height: 1,
        content: preset,
        style: { 
          bg: 'blue', 
          fg: 'white',
          hover: { bg: 'cyan', fg: 'black' }
        },
        mouse: true,
        clickable: true
      });

      button.on('click', () => {
        const intervals = { '1s': 1000, '30s': 30000, '1m': 60000, '5m': 300000 };
        this.values.intervalMs = intervals[preset];
        this.updateIntervalControls();
        this.applyChanges();
      });
    });

    this.updateIntervalSlider();
  }

  // 📈 Create visual performance indicators - EYE CANDY!
  createVisualIndicators() {
    // Real-time throughput gauge - *zoom zoom* BEAUTIFUL!
    this.widgets.throughputGauge = contrib.gauge({
      parent: this.container,
      top: 21,
      left: 1,
      width: '48%',
      height: 6,
      label: '📈 Throughput (req/s)',
      stroke: 'green',
      fill: 'white'
    });

    // Queue depth visualization - QUEUE AWARENESS!
    this.widgets.queueGauge = contrib.gauge({
      parent: this.container,
      top: 21,
      right: 1,
      width: '48%',
      height: 6,
      label: '📋 Queue Depth',
      stroke: 'yellow',
      fill: 'white'
    });
  }

  // 🔘 Create action buttons - INSTANT CONTROL!
  createActionButtons() {
    const buttonBox = blessed.box({
      parent: this.container,
      bottom: 2,
      left: 1,
      right: 1,
      height: 3,
      border: { type: 'line' },
      label: '⚡ Actions',
      style: { border: { fg: 'red' } }
    });

    // Apply button - MAKE IT HAPPEN! *whoosh*
    this.widgets.applyButton = blessed.button({
      parent: buttonBox,
      top: 1,
      left: 2,
      width: 12,
      height: 1,
      content: '⚡ Apply Now',
      style: { 
        bg: 'green', 
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Reset button - BACK TO DEFAULTS!
    this.widgets.resetButton = blessed.button({
      parent: buttonBox,
      top: 1,
      left: 16,
      width: 12,
      height: 1,
      content: '🔄 Reset',
      style: { 
        bg: 'red', 
        fg: 'white',
        hover: { bg: 'magenta', fg: 'white' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Preset button - QUICK MODES!
    this.widgets.presetButton = blessed.button({
      parent: buttonBox,
      top: 1,
      left: 30,
      width: 15,
      height: 1,
      content: '⚡ Quick Presets',
      style: { 
        bg: 'blue', 
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Button event handlers - INSTANT RESPONSE! *pew*
    this.widgets.applyButton.on('press', () => this.applyChanges());
    this.widgets.resetButton.on('press', () => this.resetToDefaults());
    this.widgets.presetButton.on('press', () => this.showPresetMenu());
  }

  // 🎹 Set up keyboard bindings - LIGHTNING-FAST CONTROL!
  setupKeyBindings() {
    // Arrow keys for adjustment - SMOOTH CONTROL!
    this.parent.key(['left'], () => {
      if (this.parent.focused === this.widgets.concurrencySlider) {
        this.adjustConcurrency(-1);
      } else if (this.parent.focused === this.widgets.reservoirSlider) {
        this.adjustReservoir(-10);
      } else if (this.parent.focused === this.widgets.intervalSlider) {
        this.adjustInterval(-5000);
      }
    });

    this.parent.key(['right'], () => {
      if (this.parent.focused === this.widgets.concurrencySlider) {
        this.adjustConcurrency(1);
      } else if (this.parent.focused === this.widgets.reservoirSlider) {
        this.adjustReservoir(10);
      } else if (this.parent.focused === this.widgets.intervalSlider) {
        this.adjustInterval(5000);
      }
    });

    // Enter to apply changes - INSTANT ACTION!
    this.parent.key(['enter'], () => {
      this.applyChanges();
    });

    // Quick preset keys - *zoom* SHORTCUTS!
    this.parent.key(['1'], () => this.applyPreset('conservative'));
    this.parent.key(['2'], () => this.applyPreset('balanced'));
    this.parent.key(['3'], () => this.applyPreset('aggressive'));
  }

  // ⚡ Adjust concurrency value
  adjustConcurrency(delta) {
    this.values.concurrency = Math.max(
      this.values.minConcurrency,
      Math.min(this.values.maxConcurrency, this.values.concurrency + delta)
    );
    this.updateConcurrencyControls();
  }

  // 🚰 Adjust reservoir value
  adjustReservoir(delta) {
    this.values.reservoir = Math.max(
      this.values.minReservoir,
      Math.min(this.values.maxReservoir, this.values.reservoir + delta)
    );
    this.updateReservoirControls();
  }

  // ⏰ Adjust interval value
  adjustInterval(delta) {
    this.values.intervalMs = Math.max(
      this.values.minInterval,
      Math.min(this.values.maxInterval, this.values.intervalMs + delta)
    );
    this.updateIntervalControls();
  }

  // 🔄 Update concurrency controls display
  updateConcurrencyControls() {
    this.widgets.concurrencyValue.setContent(`Current: ${this.values.concurrency} parallel requests`);
    this.updateConcurrencySlider();
  }

  // 🔄 Update reservoir controls display
  updateReservoirControls() {
    this.widgets.reservoirValue.setContent(`Current: ${this.values.reservoir} requests per window`);
    this.updateReservoirSlider();
  }

  // 🔄 Update interval controls display
  updateIntervalControls() {
    this.widgets.intervalValue.setContent(this.formatInterval(this.values.intervalMs));
    this.updateIntervalSlider();
  }

  // 📊 Update visual sliders - BEAUTIFUL FEEDBACK!
  updateConcurrencySlider() {
    const percent = (this.values.concurrency - this.values.minConcurrency) / 
                   (this.values.maxConcurrency - this.values.minConcurrency);
    const filled = Math.round(percent * 20);
    const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
    this.widgets.concurrencySlider.setContent(bar);
  }

  updateReservoirSlider() {
    const percent = (this.values.reservoir - this.values.minReservoir) / 
                   (this.values.maxReservoir - this.values.minReservoir);
    const filled = Math.round(percent * 20);
    const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
    this.widgets.reservoirSlider.setContent(bar);
  }

  updateIntervalSlider() {
    const percent = (this.values.intervalMs - this.values.minInterval) / 
                   (this.values.maxInterval - this.values.minInterval);
    const filled = Math.round(percent * 20);
    const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
    this.widgets.intervalSlider.setContent(bar);
  }

  // 🚀 Apply changes to the engine - MAKE IT HAPPEN!
  applyChanges() {
    if (this.engine) {
      this.engine.updateConfig({
        concurrency: this.values.concurrency,
        reservoir: this.values.reservoir,
        intervalMs: this.values.intervalMs
      });

      // Show confirmation - FEEDBACK IS KING! *pew*
      const confirmation = blessed.message({
        parent: this.parent,
        top: 'center',
        left: 'center',
        width: '50%',
        height: 6,
        border: { type: 'line' },
        label: '⚡ Applied!',
        style: { 
          border: { fg: 'green' },
          bg: 'black'
        },
        content: `Settings applied successfully!\n\nConcurrency: ${this.values.concurrency}\nReservoir: ${this.values.reservoir}\nInterval: ${this.formatInterval(this.values.intervalMs)}`
      });

      setTimeout(() => {
        confirmation.destroy();
        this.parent.render();
      }, 2000);
    }
  }

  // 🔄 Reset to default values
  resetToDefaults() {
    this.values = {
      ...this.values,
      concurrency: 8,
      reservoir: 100,
      intervalMs: 60000
    };
    
    this.updateConcurrencyControls();
    this.updateReservoirControls();
    this.updateIntervalControls();
    this.applyChanges();
  }

  // ⚡ Apply preset configurations - QUICK POWER!
  applyPreset(preset) {
    const presets = {
      conservative: { concurrency: 3, reservoir: 50, intervalMs: 90000 },
      balanced: { concurrency: 8, reservoir: 100, intervalMs: 60000 },
      aggressive: { concurrency: 20, reservoir: 200, intervalMs: 30000 }
    };

    if (presets[preset]) {
      Object.assign(this.values, presets[preset]);
      this.updateConcurrencyControls();
      this.updateReservoirControls();
      this.updateIntervalControls();
      this.applyChanges();
    }
  }

  // 📋 Show preset menu
  showPresetMenu() {
    const menu = blessed.list({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: 40,
      height: 10,
      border: { type: 'line' },
      label: '⚡ Quick Presets',
      style: { 
        border: { fg: 'cyan' },
        selected: { bg: 'cyan', fg: 'black' }
      },
      items: [
        '🐢 Conservative (3/50/90s)',
        '⚖️ Balanced (8/100/60s)',
        '🚀 Aggressive (20/200/30s)',
        '❌ Cancel'
      ],
      keys: true,
      mouse: true
    });

    menu.on('select', (item, index) => {
      menu.destroy();
      const presets = ['conservative', 'balanced', 'aggressive', null];
      if (presets[index]) {
        this.applyPreset(presets[index]);
      }
      this.parent.render();
    });

    menu.focus();
    this.parent.render();
  }

  // 📊 Update real-time stats - LIVE FEEDBACK!
  updateStats(stats) {
    this.widgets.currentStats.setContent(this.formatCurrentStats(stats));
    
    // Update gauges - VISUAL AWESOMENESS! *zoom*
    if (stats.startTime) {
      const elapsed = (Date.now() - stats.startTime.getTime()) / 1000;
      const throughput = elapsed > 0 ? stats.completed / elapsed : 0;
      const maxThroughput = this.values.concurrency; // Theoretical max
      
      this.widgets.throughputGauge.setPercent(Math.min(100, (throughput / maxThroughput) * 100));
    }
    
    // Queue depth as percentage of reservoir
    const queuePercent = Math.min(100, (stats.queued / this.values.reservoir) * 100);
    this.widgets.queueGauge.setPercent(queuePercent);
  }

  // 📊 Format current stats display
  formatCurrentStats(stats = null) {
    if (!stats) {
      return 'No active collection session';
    }

    const elapsed = stats.startTime ? (Date.now() - stats.startTime.getTime()) / 1000 : 0;
    const throughput = elapsed > 0 ? (stats.completed / elapsed).toFixed(2) : '0.00';
    
    return `Active: ${stats.inflight}/${this.values.concurrency} slots | ` +
           `Queue: ${stats.queued}/${this.values.reservoir} | ` +
           `Throughput: ${throughput} req/s | ` +
           `Success Rate: ${stats.totalRequests > 0 ? ((stats.completed / stats.totalRequests) * 100).toFixed(1) : 0}%`;
  }

  // ⏰ Format interval for display
  formatInterval(ms) {
    if (ms >= 60000) {
      return `Current: ${(ms / 60000).toFixed(1)} minutes`;
    } else if (ms >= 1000) {
      return `Current: ${(ms / 1000).toFixed(1)} seconds`;
    } else {
      return `Current: ${ms}ms`;
    }
  }

  // 🎨 Render the controls
  render() {
    this.parent.render();
  }
}

export default ThrottleControls;
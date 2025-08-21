import blessed from 'blessed';
import contrib from 'blessed-contrib';

// 🔍 ADVANCED FILTERS PANEL - PRECISION FILTERING PARADISE!
export class FiltersPanel {
  constructor(parent, engine) {
    this.parent = parent;
    this.engine = engine;
    this.widgets = {};
    
    // Filter state - GRANULAR CONTROL! *whoosh*
    this.filters = {
      providers: new Set(),
      families: new Set(), 
      modalities: new Set(),
      supports: new Set(),
      active: false
    };

    // Available options - COMPREHENSIVE COVERAGE!
    this.options = {
      providers: [
        'OpenAI', 'Anthropic', 'Google', 'Meta', 'Mistral', 'Cohere', 
        'Together', 'Fireworks', 'Perplexity', 'DeepSeek', 'xAI'
      ],
      families: [
        'GPT', 'Claude', 'Gemini', 'Llama', 'Mistral', 'Command', 
        'PaLM', 'Falcon', 'Alpaca', 'Vicuna', 'WizardLM'
      ],
      modalities: [
        'text', 'vision', 'audio', 'code', 'image', 'embedding',
        'multimodal', 'reasoning', 'function-calling'
      ],
      supports: [
        'temperature', 'top_p', 'top_k', 'max_tokens', 'stop',
        'frequency_penalty', 'presence_penalty', 'stream', 'tools',
        'response_format', 'seed', 'logit_bias'
      ]
    };

    // Search state
    this.searchQuery = '';
    this.currentCategory = 0; // 0=providers, 1=families, 2=modalities, 3=supports

    this.createLayout();
    this.setupKeyBindings();
    this.populateOptions();
  }

  // 🏗️ Create the main layout - BEAUTIFUL ORGANIZATION!
  createLayout() {
    // Main container
    this.container = blessed.box({
      parent: this.parent,
      top: 0,
      left: 0,
      right: 0,
      height: '100%',
      border: { type: 'line' },
      label: '🔍 Advanced Filters - PRECISION MODE!',
      style: { border: { fg: 'yellow' } }
    });

    // Filter status display - LIVE FEEDBACK! *pew*
    this.createStatusDisplay();

    // Category tabs - ORGANIZED CHAOS!
    this.createCategoryTabs();

    // Filter lists - CHECKBOXES GALORE!
    this.createFilterLists();

    // Search box - RAPID SEARCH! *zoom*
    this.createSearchBox();

    // Action buttons - INSTANT CONTROL!
    this.createActionButtons();

    // Results preview - WHAT YOU'LL GET!
    this.createResultsPreview();
  }

  // 📊 Create filter status display
  createStatusDisplay() {
    const statusBox = blessed.box({
      parent: this.container,
      top: 1,
      left: 1,
      right: 1,
      height: 3,
      border: { type: 'line' },
      label: '📊 Filter Status',
      style: { border: { fg: 'cyan' } }
    });

    this.widgets.statusText = blessed.text({
      parent: statusBox,
      top: 1,
      left: 1,
      right: 1,
      height: 1,
      content: this.formatFilterStatus(),
      style: { fg: 'white' }
    });
  }

  // 📑 Create category tabs - ORGANIZED NAVIGATION!
  createCategoryTabs() {
    this.widgets.categoryTabs = blessed.listbar({
      parent: this.container,
      top: 4,
      left: 1,
      right: 1,
      height: 3,
      style: {
        bg: 'black',
        item: { bg: 'blue', fg: 'white', hover: { bg: 'cyan', fg: 'black' } },
        selected: { bg: 'cyan', fg: 'black' }
      },
      commands: {
        '🏢 Providers': { callback: () => this.switchCategory(0) },
        '👥 Families': { callback: () => this.switchCategory(1) },
        '🎯 Modalities': { callback: () => this.switchCategory(2) },
        '⚙️ Supports': { callback: () => this.switchCategory(3) }
      }
    });
  }

  // ☑️ Create filter lists - CHECKBOX PARADISE!
  createFilterLists() {
    // Container for all filter lists
    this.widgets.listsContainer = blessed.box({
      parent: this.container,
      top: 7,
      left: 1,
      right: 1,
      height: 15,
      border: { type: 'line' },
      label: 'Filter Options',
      style: { border: { fg: 'green' } }
    });

    // Create lists for each category
    this.createProvidersList();
    this.createFamiliesList();
    this.createModalitiesList();
    this.createSupportsList();
  }

  // 🏢 Create providers filter list
  createProvidersList() {
    this.widgets.providersList = blessed.box({
      parent: this.widgets.listsContainer,
      top: 1,
      left: 1,
      right: 1,
      height: 13,
      mouse: true,
      keys: true,
      scrollable: true,
      style: {
        fg: 'white'
      }
    });
  }

  // 👥 Create families filter list  
  createFamiliesList() {
    this.widgets.familiesList = blessed.box({
      parent: this.widgets.listsContainer,
      top: 1,
      left: 1,
      right: 1,
      height: 13,
      mouse: true,
      keys: true,
      hidden: true,
      scrollable: true,
      style: {
        fg: 'white'
      }
    });
  }

  // 🎯 Create modalities filter list
  createModalitiesList() {
    this.widgets.modalitiesList = blessed.box({
      parent: this.widgets.listsContainer,
      top: 1,
      left: 1,
      right: 1,
      height: 13,
      mouse: true,
      keys: true,
      hidden: true,
      scrollable: true,
      style: {
        fg: 'white'
      }
    });
  }

  // ⚙️ Create supports filter list
  createSupportsList() {
    this.widgets.supportsList = blessed.box({
      parent: this.widgets.listsContainer,
      top: 1,
      left: 1,
      right: 1,
      height: 13,
      mouse: true,
      keys: true,
      hidden: true,
      scrollable: true,
      style: {
        fg: 'white'
      }
    });
  }

  // 🔍 Create search box - RAPID FILTERING!
  createSearchBox() {
    const searchContainer = blessed.box({
      parent: this.container,
      top: 22,
      left: 1,
      right: 1,
      height: 3,
      border: { type: 'line' },
      label: '🔍 Quick Search',
      style: { border: { fg: 'magenta' } }
    });

    this.widgets.searchBox = blessed.textbox({
      parent: searchContainer,
      top: 1,
      left: 1,
      right: 1,
      height: 1,
      inputOnFocus: true,
      style: {
        bg: 'black',
        fg: 'white',
        focus: { bg: 'blue' }
      }
    });

    // Search functionality - INSTANT RESULTS! *zoom*
    this.widgets.searchBox.on('submit', (query) => {
      this.performSearch(query);
    });

    this.widgets.searchBox.on('keypress', (ch, key) => {
      if (key.name === 'escape') {
        this.clearSearch();
      }
    });
  }

  // 🔘 Create action buttons - INSTANT CONTROL!
  createActionButtons() {
    const buttonContainer = blessed.box({
      parent: this.container,
      top: 25,
      left: 1,
      right: 1,
      height: 4,
      border: { type: 'line' },
      label: '⚡ Actions',
      style: { border: { fg: 'red' } }
    });

    // Apply filters button - MAKE IT HAPPEN! *whoosh*
    this.widgets.applyButton = blessed.button({
      parent: buttonContainer,
      top: 1,
      left: 2,
      width: 15,
      height: 1,
      content: '⚡ Apply Filters',
      style: {
        bg: 'green',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Clear all button - RESET! *pew*
    this.widgets.clearButton = blessed.button({
      parent: buttonContainer,
      top: 1,
      left: 19,
      width: 12,
      height: 1,
      content: '🗑️ Clear All',
      style: {
        bg: 'red',
        fg: 'white',
        hover: { bg: 'magenta', fg: 'white' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Select all button - MASS SELECTION!
    this.widgets.selectAllButton = blessed.button({
      parent: buttonContainer,
      top: 1,
      left: 33,
      width: 12,
      height: 1,
      content: '☑️ Select All',
      style: {
        bg: 'blue',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Presets button - QUICK MODES! *zoom zoom*
    this.widgets.presetsButton = blessed.button({
      parent: buttonContainer,
      top: 1,
      right: 2,
      width: 12,
      height: 1,
      content: '⚡ Presets',
      style: {
        bg: 'magenta',
        fg: 'white',
        hover: { bg: 'cyan', fg: 'black' },
        focus: { bg: 'yellow', fg: 'black' }
      },
      mouse: true
    });

    // Button event handlers - INSTANT RESPONSE!
    this.widgets.applyButton.on('press', () => this.applyFilters());
    this.widgets.clearButton.on('press', () => this.clearAllFilters());
    this.widgets.selectAllButton.on('press', () => this.selectAllInCategory());
    this.widgets.presetsButton.on('press', () => this.showPresetMenu());
  }

  // 📊 Create results preview - WHAT YOU'LL GET!
  createResultsPreview() {
    this.widgets.resultsPreview = blessed.box({
      parent: this.container,
      top: 29,
      left: 1,
      right: 1,
      bottom: 1,
      border: { type: 'line' },
      label: '📊 Results Preview',
      style: { border: { fg: 'cyan' } },
      content: 'Select filters to see estimated results...',
      scrollable: true,
      alwaysScroll: true,
      mouse: true
    });
  }

  // 📝 Populate filter options - FILL THE LISTS!
  populateOptions() {
    // Providers - Create checkboxes for each option
    this.options.providers.forEach((provider, index) => {
      blessed.checkbox({
        parent: this.widgets.providersList,
        top: index,
        left: 1,
        text: `🏢 ${provider}`,
        style: { selected: { fg: 'green' } }
      });
    });

    // Families - Create checkboxes for each option
    this.options.families.forEach((family, index) => {
      blessed.checkbox({
        parent: this.widgets.familiesList,
        top: index,
        left: 1,
        text: `👥 ${family}`,
        style: { selected: { fg: 'green' } }
      });
    });

    // Modalities - Create checkboxes for each option
    this.options.modalities.forEach((modality, index) => {
      blessed.checkbox({
        parent: this.widgets.modalitiesList,
        top: index,
        left: 1,
        text: `🎯 ${modality}`,
        style: { selected: { fg: 'green' } }
      });
    });

    // Supports - Create checkboxes for each option
    this.options.supports.forEach((support, index) => {
      blessed.checkbox({
        parent: this.widgets.supportsList,
        top: index,
        left: 1,
        text: `⚙️ ${support}`,
        style: { selected: { fg: 'green' } }
      });
    });
  }

  // 🎹 Set up keyboard bindings - LIGHTNING-FAST NAVIGATION!
  setupKeyBindings() {
    // Tab switching - SMOOTH NAVIGATION! *swoosh*
    this.parent.key(['1'], () => this.switchCategory(0));
    this.parent.key(['2'], () => this.switchCategory(1));
    this.parent.key(['3'], () => this.switchCategory(2));
    this.parent.key(['4'], () => this.switchCategory(3));

    // Quick actions - INSTANT CONTROL! *pew pew*
    this.parent.key(['a'], () => this.applyFilters());
    this.parent.key(['c'], () => this.clearAllFilters());
    this.parent.key(['s'], () => this.selectAllInCategory());
    this.parent.key(['p'], () => this.showPresetMenu());
    
    // Search shortcut - RAPID SEARCH!
    this.parent.key(['/'], () => {
      this.widgets.searchBox.focus();
      this.parent.render();
    });
  }

  // 🔄 Switch category - SMOOTH TRANSITIONS!
  switchCategory(index) {
    this.currentCategory = index;
    
    // Hide all lists - *poof*!
    [
      this.widgets.providersList,
      this.widgets.familiesList,
      this.widgets.modalitiesList,
      this.widgets.supportsList
    ].forEach(list => {
      if (list) list.hide();
    });

    // Show selected list - *swoosh* appears!
    const lists = [
      this.widgets.providersList,
      this.widgets.familiesList,
      this.widgets.modalitiesList,
      this.widgets.supportsList
    ];

    if (lists[index]) {
      lists[index].show();
      lists[index].focus();
    }

    // Update tab selection
    this.widgets.categoryTabs.select(index);
    this.updateResultsPreview();
    this.parent.render();
  }

  // 🔍 Perform search - INSTANT FILTERING!
  performSearch(query) {
    this.searchQuery = query.toLowerCase();
    
    // Filter current list based on search - *zoom* RAPID!
    const currentList = this.getCurrentList();
    if (!currentList) return;

    // This is a simplified implementation - in reality you'd filter the items
    this.updateResultsPreview();
    this.parent.render();
  }

  // 🧹 Clear search
  clearSearch() {
    this.searchQuery = '';
    this.widgets.searchBox.setValue('');
    this.updateResultsPreview();
    this.parent.render();
  }

  // ⚡ Apply filters to engine - MAKE IT HAPPEN!
  applyFilters() {
    // Collect selected filters from all categories - COMPREHENSIVE!
    this.collectFilters();
    
    if (this.engine) {
      this.engine.applyFilters(this.filters);
      this.filters.active = true;
    }

    // Show confirmation - FEEDBACK IS KING! *pew*
    const confirmation = blessed.message({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: '60%',
      height: 10,
      border: { type: 'line' },
      label: '⚡ Filters Applied!',
      style: { 
        border: { fg: 'green' },
        bg: 'black'
      },
      content: this.formatAppliedFilters()
    });

    setTimeout(() => {
      confirmation.destroy();
      this.parent.render();
    }, 3000);

    this.updateStatusDisplay();
    this.updateResultsPreview();
  }

  // 🗑️ Clear all filters - RESET EVERYTHING!
  clearAllFilters() {
    this.filters = {
      providers: new Set(),
      families: new Set(),
      modalities: new Set(),
      supports: new Set(),
      active: false
    };

    // Uncheck all checkboxes - *poof* CLEAN SLATE!
    [
      this.widgets.providersList,
      this.widgets.familiesList,
      this.widgets.modalitiesList,
      this.widgets.supportsList
    ].forEach(list => {
      if (list && list.clearAll) {
        list.clearAll();
      }
    });

    this.updateStatusDisplay();
    this.updateResultsPreview();
    this.parent.render();
  }

  // ☑️ Select all in current category - MASS SELECTION!
  selectAllInCategory() {
    const currentList = this.getCurrentList();
    if (!currentList) return;

    // This would select all items in the current category
    // Implementation depends on the blessed checkbox widget API
    
    this.collectFilters();
    this.updateStatusDisplay();
    this.updateResultsPreview();
    this.parent.render();
  }

  // ⚡ Show preset menu - QUICK MODES!
  showPresetMenu() {
    const menu = blessed.list({
      parent: this.parent,
      top: 'center',
      left: 'center',
      width: 50,
      height: 15,
      border: { type: 'line' },
      label: '⚡ Filter Presets',
      style: { 
        border: { fg: 'cyan' },
        selected: { bg: 'cyan', fg: 'black' }
      },
      items: [
        '🤖 Major AI Providers (OpenAI, Anthropic, Google)',
        '👁️ Vision Models Only',
        '🔧 Function Calling Models',
        '💬 Text Generation Only',
        '🚀 High Performance Models',
        '💰 Budget-Friendly Options',
        '🔬 Research Models',
        '🌟 Latest Models (2024+)',
        '❌ Cancel'
      ],
      keys: true,
      mouse: true
    });

    menu.on('select', (item, index) => {
      menu.destroy();
      this.applyPreset(index);
      this.parent.render();
    });

    menu.focus();
    this.parent.render();
  }

  // ⚡ Apply preset configuration - INSTANT SETUP!
  applyPreset(presetIndex) {
    const presets = {
      0: { // Major AI Providers
        providers: new Set(['OpenAI', 'Anthropic', 'Google']),
        families: new Set(),
        modalities: new Set(),
        supports: new Set()
      },
      1: { // Vision Models
        providers: new Set(),
        families: new Set(),
        modalities: new Set(['vision', 'multimodal']),
        supports: new Set()
      },
      2: { // Function Calling
        providers: new Set(),
        families: new Set(),
        modalities: new Set(),
        supports: new Set(['tools', 'function-calling'])
      },
      3: { // Text Only
        providers: new Set(),
        families: new Set(),
        modalities: new Set(['text']),
        supports: new Set()
      }
    };

    if (presets[presetIndex] && presetIndex < 8) {
      this.filters = { ...presets[presetIndex], active: false };
      this.updateCheckboxes();
      this.updateStatusDisplay();
      this.updateResultsPreview();
    }
  }

  // 📊 Collect filters from UI elements
  collectFilters() {
    // This would iterate through the checkbox widgets and collect selected items
    // Implementation depends on the blessed checkbox widget API
    
    // For now, simulate some selections
    this.updateStatusDisplay();
  }

  // 🔄 Update checkboxes to match filter state
  updateCheckboxes() {
    // This would update the checkbox widgets to reflect the current filter state
    // Implementation depends on the blessed checkbox widget API
  }

  // 📊 Get current list widget
  getCurrentList() {
    const lists = [
      this.widgets.providersList,
      this.widgets.familiesList,
      this.widgets.modalitiesList,
      this.widgets.supportsList
    ];
    return lists[this.currentCategory];
  }

  // 📊 Update status display - LIVE FEEDBACK!
  updateStatusDisplay() {
    this.widgets.statusText.setContent(this.formatFilterStatus());
  }

  // 📊 Format filter status for display
  formatFilterStatus() {
    const total = this.filters.providers.size + 
                  this.filters.families.size + 
                  this.filters.modalities.size + 
                  this.filters.supports.size;

    if (total === 0) {
      return '🔍 No filters active - all models will be included';
    }

    return `🔍 Active filters: ${this.filters.providers.size} providers, ` +
           `${this.filters.families.size} families, ` +
           `${this.filters.modalities.size} modalities, ` +
           `${this.filters.supports.size} parameters | Status: ${this.filters.active ? 'Applied' : 'Pending'}`;
  }

  // 📊 Format applied filters for confirmation
  formatAppliedFilters() {
    let content = 'Filters successfully applied!\n\n';
    
    if (this.filters.providers.size > 0) {
      content += `🏢 Providers: ${Array.from(this.filters.providers).join(', ')}\n`;
    }
    if (this.filters.families.size > 0) {
      content += `👥 Families: ${Array.from(this.filters.families).join(', ')}\n`;
    }
    if (this.filters.modalities.size > 0) {
      content += `🎯 Modalities: ${Array.from(this.filters.modalities).join(', ')}\n`;
    }
    if (this.filters.supports.size > 0) {
      content += `⚙️ Supports: ${Array.from(this.filters.supports).join(', ')}\n`;
    }
    
    content += '\nData collection will now be filtered accordingly!';
    return content;
  }

  // 📊 Update results preview - WHAT YOU'LL GET!
  updateResultsPreview() {
    // Simulate results preview based on current filters
    const totalModels = 400; // Simulated total
    const estimatedResults = this.estimateResults(totalModels);
    
    let content = `📊 Estimated Results:\n\n`;
    content += `Total models that match filters: ~${estimatedResults}\n`;
    content += `Reduction from ${totalModels} total models: ${((totalModels - estimatedResults) / totalModels * 100).toFixed(1)}%\n\n`;
    
    if (this.filters.providers.size > 0) {
      content += `🏢 Provider filtering will reduce results significantly\n`;
    }
    if (this.filters.modalities.size > 0) {
      content += `🎯 Modality filtering is very selective\n`;
    }
    
    content += `\n💡 Tip: Use fewer filters for broader coverage!`;
    
    this.widgets.resultsPreview.setContent(content);
  }

  // 📊 Estimate results based on filters
  estimateResults(totalModels) {
    let reduction = 1.0;
    
    // Apply reduction factors based on filter types
    if (this.filters.providers.size > 0) {
      reduction *= (this.filters.providers.size / this.options.providers.length);
    }
    if (this.filters.families.size > 0) {
      reduction *= (this.filters.families.size / this.options.families.length);
    }
    if (this.filters.modalities.size > 0) {
      reduction *= Math.max(0.1, this.filters.modalities.size / this.options.modalities.length);
    }
    if (this.filters.supports.size > 0) {
      reduction *= Math.max(0.3, this.filters.supports.size / this.options.supports.length);
    }
    
    return Math.max(1, Math.round(totalModels * reduction));
  }

  // 🎨 Render the panel
  render() {
    this.parent.render();
  }
}

export default FiltersPanel;
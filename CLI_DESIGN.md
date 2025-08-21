# CLI Design Strategy: User-Centered Command Structure

## Design Philosophy

This CLI follows a **people-first methodology** - designed around actual user workflows rather than technical implementation details.

## User Personas & Their Stories

### 1. **Research Scientists** (Primary)
- **Goal**: "I need a reproducible dataset I can cite in my paper"
- **Pain Point**: Complex tools with unclear provenance
- **Workflow**: One-time snapshot → analysis → citation
- **Commands**: `openrouter-census snapshot --citation`

### 2. **ML Engineers** (Primary) 
- **Goal**: "Show me what models are available and their capabilities"
- **Pain Point**: API docs don't show real-time availability
- **Workflow**: Quick exploration → specific model deep dive
- **Commands**: `openrouter-census explore` (TUI)

### 3. **DevOps Teams** (Secondary)
- **Goal**: "Monitor our model usage costs and performance"
- **Pain Point**: No visibility into generation telemetry
- **Workflow**: Continuous monitoring → alerting
- **Commands**: `openrouter-census stream --append telemetry.jsonl`

### 4. **Data Analysts** (Secondary)
- **Goal**: "I want to analyze pricing trends and model performance"
- **Pain Point**: Raw API data is hard to work with
- **Workflow**: Periodic snapshots → data analysis
- **Commands**: `openrouter-census snapshot --compress`

## Command Hierarchy (User-Centered)

### Default Behavior (No Arguments)
```bash
openrouter-census
```
**Philosophy**: New users should be guided, not abandoned with a help screen.
**Implementation**: Interactive prompt that explains each option and guides choice.

### Core Commands

#### `explore` (alias: `tui`)
```bash
openrouter-census explore
openrouter-census tui  # backward compatibility
```
**User Story**: "I want to browse and understand what's available"
**Features**: 
- Live filtering and search
- Model comparison views
- Real-time endpoint status
- Export capabilities

#### `snapshot` 
```bash
openrouter-census snapshot [options]
```
**User Story**: "I need a complete dataset for my research/analysis"
**Philosophy**: This should be the simplest, most reliable command
**Default Options**: 
- Sensible rate limiting (conservative)
- Today's date as output directory
- Clear progress indication

#### `stream`
```bash
openrouter-census stream --append telemetry.jsonl
cat generation_ids.txt | openrouter-census stream --append data.jsonl
```
**User Story**: "I want to monitor my usage in real-time"
**Philosophy**: Unix-friendly with stdin/stdout piping
**Features**:
- Batch processing for efficiency
- Model filtering
- Graceful error handling

#### `collect` (Advanced)
```bash
openrouter-census collect [options]
```
**User Story**: "I need fine-grained control for automation"
**Philosophy**: Power users who know what they want
**Features**: All rate limiting and collection options exposed

## UX Principles

### 1. **Progressive Disclosure**
- Simple commands for common use cases
- Advanced options available but not overwhelming
- Clear upgrade paths from simple to complex

### 2. **Contextual Help**
- Commands provide usage examples when run incorrectly
- Helpful error messages that suggest solutions
- Progress indicators show what's happening

### 3. **Unix Philosophy**
- Commands do one thing well
- Composable via pipes and file I/O
- Respect environment variables and standards

### 4. **Feedback-Driven**
- Clear success/failure states
- Progress indication for long operations
- Verbose mode available when needed

## Error Handling Strategy

### User-Friendly Errors
- **Bad API Key**: "API key invalid or missing. Set OPENROUTER_API_KEY environment variable."
- **Rate Limited**: "Rate limited by OpenRouter. Waiting 60s before retry..."
- **Network Issues**: "Connection failed. Check internet connection and try again."

### Recovery Mechanisms
- Automatic retry with exponential backoff
- Resume capability for interrupted operations
- Partial data preservation on failure

## Migration Path from Current README Examples

| README Example | New Command | Reasoning |
|---|---|---|
| `openrouter-census tui` | `openrouter-census explore` | More descriptive, but alias preserved |
| `openrouter-census run --out artifacts/$(date +%F) --zstd` | `openrouter-census snapshot --compress` | Simpler, clearer intent |
| `cat ids.txt \| openrouter-census usage --append telemetry.jsonl` | `cat ids.txt \| openrouter-census stream --append telemetry.jsonl` | "stream" better conveys real-time nature |

## Implementation Priorities

### Phase 1: Core Experience
1. **Interactive prompt** (default behavior)
2. **Snapshot command** (most common use case)
3. **Basic TUI** (exploration workflow)

### Phase 2: Advanced Features  
4. **Stream command** (telemetry collection)
5. **Advanced collection options**
6. **Comprehensive error handling**

### Phase 3: Polish
7. **Progress indicators**
8. **Resume capabilities**
9. **Configuration management**

## Success Metrics

### User Onboarding
- Time from install to first successful snapshot < 2 minutes
- New users can explore models without reading docs

### Daily Usage
- Common tasks require minimal typing
- Error messages lead to resolution, not confusion
- Advanced users aren't limited by simple interface

### Research/Citation Use
- Reproducible snapshots with clear provenance
- Academic citation format included
- Version and dependency tracking built-in

---

*This design prioritizes human workflows over technical architecture, making the tool accessible to its diverse user base while maintaining power-user capabilities.*
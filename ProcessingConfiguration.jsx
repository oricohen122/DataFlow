
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { X, Info, Settings, ChevronDown, ChevronUp, Check } from "lucide-react";
import InfoTooltip from "../shared/InfoTooltip";
import ColumnCustomizer from "./ColumnCustomizer";
import { getUserPreferences } from "@/components/shared/userPreferences";

const CONFIGURATION_PRESETS = {
  is_relevant: {
    name: "Is Relevant (Binary)",
    description: "Standard relevance classification with yes/no answers",
    icon: "✓",
    config: {
      taskType: 'binary',
      primaryField: 'is_relevant',
      goldenStrategy: 'first_accepted',
      minHumanAnnotations: 1,
      filterByGoldenValue: '',
      excludeSkipped: true,
      expertEmails: '',
      toleranceThreshold: 1.2
    }
  },
  sentiment: {
    name: "Sentiment Analysis (Multi-Class)",
    description: "Sentiment classification with Positive/Neutral/Negative",
    icon: "😊",
    config: {
      taskType: 'multiclass',
      primaryField: 'sentiment',
      goldenStrategy: 'majority_vote',
      minHumanAnnotations: 2,
      filterByGoldenValue: '',
      excludeSkipped: true,
      expertEmails: '',
      toleranceThreshold: 1.2
    }
  },
  categories: {
    name: "Categories (Multi-Label)",
    description: "Multi-category tagging where posts can have multiple labels",
    icon: "🏷️",
    config: {
      taskType: 'multilabel',
      primaryField: 'post_categories',
      goldenStrategy: 'first_accepted',
      minHumanAnnotations: 1,
      filterByGoldenValue: '',
      excludeSkipped: true,
      expertEmails: '',
      toleranceThreshold: 1.2
    }
  },
  custom: {
    name: "Custom Configuration",
    description: "Configure all settings manually",
    icon: "⚙️",
    config: null
  }
};

// NEW: Use case presets for data preparation mode
const DATA_PREP_USE_CASES = {
  is_relevant: {
    name: "Relevance Classification",
    description: "Binary yes/no classification",
    icon: "✓",
    columns: ['_id', 'is_relevant', 'config_id', 'client_id'],
    info: "Exports posts with relevance labels for training binary classifiers"
  },
  sentiment: {
    name: "Sentiment Analysis",
    description: "Positive/Neutral/Negative classification",
    icon: "😊",
    columns: ['_id', 'is_relevant', 'sentiment', 'avg_sentiment', 'config_id', 'client_id'],
    info: "Exports posts with sentiment labels. Includes average sentiment from multiple annotations."
  },
  categories: {
    name: "Category Tagging",
    description: "Multi-label categorization",
    icon: "🏷️",
    columns: ['_id', 'is_relevant', 'categories', 'config_id', 'client_id'],
    info: "Exports posts with category labels for multi-label classification"
  },
  custom: {
    name: "Custom Columns",
    description: "Choose your own columns",
    icon: "⚙️",
    columns: null,
    info: "Manually select which columns to include in your export"
  }
};

export default function ProcessingConfiguration({
  excludedEmails,
  setExcludedEmails,
  availableColumns,
  promptEngColumns,
  setPromptEngColumns,
  taskType,
  setTaskType,
  primaryField,
  setPrimaryField,
  goldenStrategy,
  setGoldenStrategy,
  minHumanAnnotations,
  setMinHumanAnnotations,
  filterByGoldenValue,
  setFilterByGoldenValue,
  excludeSkipped,
  setExcludeSkipped,
  expertEmails,
  setExpertEmails,
  toleranceThreshold,
  setToleranceThreshold,
  databaseExportColumns,
  setDatabaseExportColumns,
  processingPurpose 
}) {
  const prefs = getUserPreferences();
  const [selectedPreset, setSelectedPreset] = useState('is_relevant');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedUseCase, setSelectedUseCase] = useState('is_relevant'); // NEW: For data prep mode

  const isDataPreparationMode = processingPurpose === 'prepare';

  // Initialize excluded emails from preferences - run only once on mount
  useEffect(() => {
    // Check if excludedEmails is null/undefined/empty string to avoid overwriting existing state if it was already set by a preset
    if (prefs.excludedEmails && !excludedEmails) {
      setExcludedEmails(prefs.excludedEmails);
    }
  }, [excludedEmails, setExcludedEmails, prefs.excludedEmails]); // Added dependencies to fix warning, preserving initial load logic

  const getPrimaryFieldOptions = () => {
    if (!availableColumns || availableColumns.length === 0) return [];
    
    // When in custom/advanced mode, show ALL available columns
    if (showAdvanced || selectedPreset === 'custom') {
      return availableColumns;
    }
    
    // For presets, only show common fields
    const commonFields = ['is_relevant', 'sentiment', 'categories', 'post_categories', 'post_topic'];
    return availableColumns.filter(col => commonFields.includes(col));
  };

  const primaryFieldOptions = getPrimaryFieldOptions();
  const showToleranceThreshold = taskType === 'multiclass' && primaryField === 'sentiment';

  const defaultPromptEngColumns = [
    '_id', 'ground_truth', 'model_prediction', 'is_relevant', 'sentiment', 
    'categories', 'main_category', 'dataset', 'config_id'
  ].filter(col => availableColumns.includes(col));

  const defaultDatabaseColumns = [
    '_id', 'platform', 'GT', 'MODEL_PREDICTION', 'annotator', 'is_relevant',
    'sentiment', 'categories', 'lead_time', 'annotation_created_at'
  ].filter(col => availableColumns.includes(col));

  const handlePresetChange = (presetKey) => {
    setSelectedPreset(presetKey);
    
    if (presetKey === 'custom') {
      setShowAdvanced(true);
      return;
    }

    const preset = CONFIGURATION_PRESETS[presetKey];
    if (preset && preset.config) {
      setTaskType(preset.config.taskType);
      setPrimaryField(preset.config.primaryField);
      setGoldenStrategy(preset.config.goldenStrategy);
      setMinHumanAnnotations(preset.config.minHumanAnnotations);
      setFilterByGoldenValue(preset.config.filterByGoldenValue);
      setExcludeSkipped(preset.config.excludeSkipped);
      setExpertEmails(preset.config.expertEmails);
      setToleranceThreshold(preset.config.toleranceThreshold);
      setShowAdvanced(false);
    }
  };

  // NEW: Handle use case selection for data prep mode
  const handleUseCaseChange = (useCaseKey) => {
    setSelectedUseCase(useCaseKey);
    
    if (useCaseKey === 'custom') {
      return;
    }

    const useCase = DATA_PREP_USE_CASES[useCaseKey];
    if (useCase && useCase.columns) {
      // Filter columns to only include those available in the data
      const availableCols = useCase.columns.filter(col => availableColumns.includes(col));
      setPromptEngColumns(availableCols);
    }
  };

  const getPresetExplanation = () => {
    const explanations = {
      is_relevant: "Evaluates binary yes/no decisions. Uses first accepted annotation as ground truth with minimum 1 human review per post.",
      sentiment: "Evaluates 3-class sentiment (Positive/Neutral/Negative). Uses majority vote with minimum 2 human reviews for consensus.",
      categories: "Evaluates multi-label tagging where posts can have multiple categories. Uses first accepted annotation."
    };
    return explanations[selectedPreset] || '';
  };

  const getCurrentPresetSummary = () => {
    if (selectedPreset === 'custom' || showAdvanced) {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="outline">{taskType === 'binary' ? 'Binary' : taskType === 'multiclass' ? 'Multi-Class' : taskType === 'multilabel' ? 'Multi-Label' : 'Extraction'}</Badge>
            <span className="text-slate-600">•</span>
            <span className="text-slate-700">Field: <strong>{primaryField || 'Not set'}</strong></span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-700">Strategy: <strong>{goldenStrategy.replace('_', ' ')}</strong></span>
          </div>
          <div className="text-xs text-slate-500">
            Min annotations: {minHumanAnnotations} • Skip excluded: {excludeSkipped ? 'Yes' : 'No'}
          </div>
        </div>
      );
    }

    const preset = CONFIGURATION_PRESETS[selectedPreset];
    return (
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl">{preset.icon}</span>
          <div>
            <div className="font-medium text-slate-900 mb-1 flex items-center gap-2">
              {preset.name}
            </div>
            <div className="text-sm text-slate-600">{preset.description}</div>
          </div>
          <Badge className="ml-auto bg-green-100 text-green-800 border-green-200">
            <Check className="w-3 h-3 mr-1" />
            Active
          </Badge>
        </div>
        {getPresetExplanation() && (
          <div className="text-xs text-blue-700 bg-blue-50 p-2 rounded border border-blue-200">
            <strong>Settings:</strong> {getPresetExplanation()}
          </div>
        )}
      </div>
    );
  };

  // NEW: Get current use case summary for data prep mode
  const getCurrentUseCaseSummary = () => {
    const useCase = DATA_PREP_USE_CASES[selectedUseCase];
    return (
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl">{useCase.icon}</span>
          <div className="flex-1">
            <div className="font-medium text-slate-900 mb-1 flex items-center gap-2">
              {useCase.name}
            </div>
            <div className="text-sm text-slate-600">{useCase.description}</div>
          </div>
          <Badge className="ml-auto bg-green-100 text-green-800 border-green-200">
            <Check className="w-3 h-3 mr-1" />
            Active
          </Badge>
        </div>
        <div className="text-xs text-blue-700 bg-blue-50 p-2 rounded border border-blue-200 mt-2">
          <strong>Columns:</strong> {useCase.columns ? useCase.columns.join(', ') : 'Custom selection'}
        </div>
        <div className="text-xs text-slate-500 mt-2">
          {useCase.info}
        </div>
      </div>
    );
  };

  return (
    <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-xl font-bold text-slate-900">
              {isDataPreparationMode ? 'Export Configuration' : 'Results Configuration'}
            </CardTitle>
            <InfoTooltip 
              content={isDataPreparationMode 
                ? "Choose what type of data you're preparing and which columns to export."
                : "Configure how metrics are calculated. Requires both human annotations and model predictions."
              }
            />
          </div>
          {!isDataPreparationMode && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="gap-2"
            >
              <Settings className="w-4 h-4" />
              {showAdvanced ? 'Use Preset' : 'Customize'}
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          )}
          {isDataPreparationMode && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedUseCase(selectedUseCase === 'custom' ? 'is_relevant' : 'custom')}
              className="gap-2"
            >
              <Settings className="w-4 h-4" />
              {selectedUseCase === 'custom' ? 'Use Preset' : 'Customize Columns'}
              {selectedUseCase === 'custom' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Show preset selector only in evaluate mode */}
        {!isDataPreparationMode && !showAdvanced && (
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-3 block">
                Select Configuration Preset
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(CONFIGURATION_PRESETS).map(([key, preset]) => (
                  <button
                    key={key}
                    onClick={() => handlePresetChange(key)}
                    className={`p-4 border-2 rounded-xl text-left transition-all hover:shadow-md ${
                      selectedPreset === key
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{preset.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                          {preset.name}
                          {selectedPreset === key && (
                            <Check className="w-4 h-4 text-blue-600" />
                          )}
                        </div>
                        <div className="text-xs text-slate-600 line-clamp-2">
                          {preset.description}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Current Configuration Summary */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Current Configuration</h4>
              {getCurrentPresetSummary()}
            </div>
          </div>
        )}

        {/* NEW: Use Case Selector for Data Preparation Mode */}
        {isDataPreparationMode && selectedUseCase !== 'custom' && (
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-3 block">
                What type of data are you preparing?
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(DATA_PREP_USE_CASES).map(([key, useCase]) => (
                  <button
                    key={key}
                    onClick={() => handleUseCaseChange(key)}
                    className={`p-4 border-2 rounded-xl text-left transition-all hover:shadow-md ${
                      selectedUseCase === key
                        ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                        : 'border-slate-200 hover:border-green-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{useCase.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                          {useCase.name}
                          {selectedUseCase === key && (
                            <Check className="w-4 h-4 text-green-600" />
                          )}
                        </div>
                        <div className="text-xs text-slate-600 line-clamp-2">
                          {useCase.description}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Current Use Case Summary */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Selected Configuration</h4>
              {getCurrentUseCaseSummary()}
            </div>

            {/* Basic Quality Filters for Data Prep */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-4">
              <h3 className="text-sm font-semibold text-amber-900 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Quality Filters
              </h3>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="min-annotations-prep" className="text-sm font-semibold text-slate-700">
                    Minimum Human Reviews
                  </Label>
                  <InfoTooltip content="Only include posts reviewed by at least this many humans." />
                </div>
                <Input
                  id="min-annotations-prep"
                  type="number"
                  min="1"
                  value={minHumanAnnotations}
                  onChange={(e) => setMinHumanAnnotations(parseInt(e.target.value) || 1)}
                  className="w-32"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="exclude-skipped-prep"
                  checked={excludeSkipped}
                  onCheckedChange={setExcludeSkipped}
                />
                <Label
                  htmlFor="exclude-skipped-prep"
                  className="text-sm font-medium text-slate-700 cursor-pointer flex items-center gap-2"
                >
                  Exclude skipped posts
                  <InfoTooltip content="Remove posts where annotators clicked 'skip'." />
                </Label>
              </div>
            </div>
          </div>
        )}

        {/* Custom Column Selection for Data Prep */}
        {isDataPreparationMode && selectedUseCase === 'custom' && (
          <div className="space-y-4">
            <ColumnCustomizer
              title="Select Columns for Export"
              description="Choose which fields to include in your CSV"
              availableColumns={availableColumns}
              selectedColumns={promptEngColumns}
              onColumnsChange={setPromptEngColumns}
              defaultColumns={defaultPromptEngColumns}
            />

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-4">
              <h3 className="text-sm font-semibold text-amber-900 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Quality Filters
              </h3>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="min-annotations-custom" className="text-sm font-semibold text-slate-700">
                    Minimum Human Reviews
                  </Label>
                  <InfoTooltip content="Only include posts reviewed by at least this many humans." />
                </div>
                <Input
                  id="min-annotations-custom"
                  type="number"
                  min="1"
                  value={minHumanAnnotations}
                  onChange={(e) => setMinHumanAnnotations(parseInt(e.target.value) || 1)}
                  className="w-32"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="exclude-skipped-custom"
                  checked={excludeSkipped}
                  onCheckedChange={setExcludeSkipped}
                />
                <Label
                  htmlFor="exclude-skipped-custom"
                  className="text-sm font-medium text-slate-700 cursor-pointer flex items-center gap-2"
                >
                  Exclude skipped posts
                  <InfoTooltip content="Remove posts where annotators clicked 'skip'." />
                </Label>
              </div>
            </div>
          </div>
        )}
        
        {/* Advanced/Custom Configuration for EVALUATION MODE - Show only if not Data Preparation Mode and advanced is enabled */}
        {!isDataPreparationMode && showAdvanced && (
          <div className="space-y-6">
            {/* Task Type Selection */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
              <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Task Configuration
              </h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Label htmlFor="task-type" className="text-sm font-semibold text-slate-700">
                      Project Task Type
                    </Label>
                    <InfoTooltip 
                      content="Binary = yes/no. Multi-Class = pick one option. Multi-Label = pick multiple. Extraction = extract specific info."
                    />
                  </div>
                  <Select value={taskType} onValueChange={setTaskType}>
                    <SelectTrigger id="task-type">
                      <SelectValue placeholder="Select task type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="binary">Binary (Yes/No)</SelectItem>
                      <SelectItem value="multiclass">Multi-Class (Pick One)</SelectItem>
                      <SelectItem value="multilabel">Multi-Label (Pick Multiple)</SelectItem>
                      <SelectItem value="extraction">Text Extraction</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {primaryFieldOptions.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Label htmlFor="primary-field" className="text-sm font-semibold text-slate-700">
                        Main Field to Evaluate
                      </Label>
                      <InfoTooltip 
                        content="The field used to calculate F1/precision/recall. Choose your project's most important question."
                      />
                    </div>
                    <Select value={primaryField} onValueChange={setPrimaryField}>
                      <SelectTrigger id="primary-field">
                        <SelectValue placeholder="Select field" />
                      </SelectTrigger>
                      <SelectContent>
                        {primaryFieldOptions.map((field) => (
                          <SelectItem key={field} value={field}>
                            {field}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            {/* Tolerance Threshold for Sentiment */}
            {showToleranceThreshold && (
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl">
                <h3 className="text-sm font-semibold text-purple-900 mb-3 flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Sentiment Evaluation Settings
                </h3>
                
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Label htmlFor="tolerance-threshold" className="text-sm font-semibold text-slate-700">
                      Tolerance Threshold
                    </Label>
                    <InfoTooltip 
                      content="How close AI needs to be to human consensus. Default 1.2 works for most projects. Higher = more lenient for borderline cases."
                    />
                  </div>
                  <Input
                    id="tolerance-threshold"
                    type="number"
                    step="0.1"
                    min="0"
                    max="3"
                    value={toleranceThreshold}
                    onChange={(e) => setToleranceThreshold(parseFloat(e.target.value) || 1.2)}
                    className="w-32"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Default: 1.2 • Scale: Negative=1, Neutral=3, Positive=5
                  </p>
                </div>
              </div>
            )}

            {/* Golden Annotation Strategy */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Label htmlFor="golden-strategy" className="text-sm font-semibold text-slate-700">
                  How to Pick the "Correct Answer"
                </Label>
                <InfoTooltip 
                  content="First Accepted = fastest (uses first approved). Majority Vote = uses consensus (needs 2+ annotators). Expert Review = only trusts specific experts."
                />
              </div>
              <Select value={goldenStrategy} onValueChange={setGoldenStrategy}>
                <SelectTrigger id="golden-strategy">
                  <SelectValue placeholder="Select strategy" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="first_accepted">First Accepted</SelectItem>
                  <SelectItem value="majority_vote">Majority Vote</SelectItem>
                  <SelectItem value="expert_review">Expert Review</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Expert Emails */}
            {goldenStrategy === 'expert_review' && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="expert-emails" className="text-sm font-semibold text-slate-700">
                    Expert Annotator Emails
                  </Label>
                  <InfoTooltip 
                    content="Only these experts' annotations will be used as ground truth. Separate with commas."
                  />
                </div>
                <Input
                  id="expert-emails"
                  value={expertEmails}
                  onChange={(e) => setExpertEmails(e.target.value)}
                  placeholder="expert@example.com, lead@example.com"
                  className="font-mono text-sm"
                />
              </div>
            )}

            {/* Data Filtering Options */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-4">
              <h3 className="text-sm font-semibold text-amber-900 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Data Quality Filters
              </h3>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="min-annotations" className="text-sm font-semibold text-slate-700">
                    Minimum Human Reviews
                  </Label>
                  <InfoTooltip 
                    content="Only include posts reviewed by at least this many humans. Use 1 if low on data, 2-3 for stronger consensus."
                  />
                </div>
                <Input
                  id="min-annotations"
                  type="number"
                  min="1"
                  value={minHumanAnnotations}
                  onChange={(e) => setMinHumanAnnotations(parseInt(e.target.value) || 1)}
                  className="w-32"
                />
              </div>

              {primaryField && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Label htmlFor="filter-value" className="text-sm font-semibold text-slate-700">
                      Only Include Specific Answer (Optional)
                    </Label>
                    <InfoTooltip 
                      content="Filter to posts where ground truth matches this value (e.g., only 'Yes', 'Positive', 'True'). Leave empty for all."
                    />
                  </div>
                  <Input
                    id="filter-value"
                    value={filterByGoldenValue}
                    onChange={(e) => setFilterByGoldenValue(e.target.value)}
                    placeholder="e.g., 'Yes', 'Positive', 'True'"
                  />
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="exclude-skipped"
                  checked={excludeSkipped}
                  onCheckedChange={setExcludeSkipped}
                />
                <Label
                  htmlFor="exclude-skipped"
                  className="text-sm font-medium text-slate-700 cursor-pointer flex items-center gap-2"
                >
                  Exclude skipped posts
                  <InfoTooltip 
                    content="Remove posts where annotators clicked 'skip'. Recommended - skipped posts are usually too ambiguous."
                  />
                </Label>
              </div>
            </div>

            {/* Model Predictions (Excluded Emails) - NOW ONLY IN ADVANCED */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Label htmlFor="excluded-emails" className="text-sm font-semibold text-slate-700">
                  Bot/Model Email Addresses
                </Label>
                <InfoTooltip 
                  content="Email addresses of AI models/bots. These annotations are treated as model predictions (not ground truth)."
                />
              </div>
              <Input
                id="excluded-emails"
                value={excludedEmails}
                onChange={(e) => setExcludedEmails(e.target.value)}
                placeholder="bot@example.com, model@example.com"
                className="font-mono text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">
                Pre-filled from settings • Separate with commas
              </p>
            </div>

            {/* Export Column Customization */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                Export Column Configuration
                <InfoTooltip 
                  content="Control which fields appear in CSV exports and their order. Drag to reorder, toggle to show/hide."
                />
              </h3>
              
              <ColumnCustomizer
                title="Prompt Engineering CSV Columns"
                description="Columns for train/test CSV exports (optimized for AI training)"
                availableColumns={availableColumns}
                selectedColumns={promptEngColumns}
                onColumnsChange={setPromptEngColumns}
                defaultColumns={defaultPromptEngColumns}
              />

              <ColumnCustomizer
                title="Database Export CSV Columns"
                description="Comprehensive export with all annotations and metadata"
                availableColumns={availableColumns}
                selectedColumns={databaseExportColumns}
                onColumnsChange={setDatabaseExportColumns}
                defaultColumns={defaultDatabaseColumns}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

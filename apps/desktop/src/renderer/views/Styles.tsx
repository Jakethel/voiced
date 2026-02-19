import React, { useState, useEffect } from 'react';

interface StyleRule {
  id: string;
  appName: string;
  style: 'formal' | 'casual' | 'technical' | 'neutral';
  customPrompt?: string;
  createdAt: number;
  updatedAt: number;
}

const STYLE_OPTIONS = [
  { value: 'formal', label: 'Formal', description: 'Professional tone, no contractions' },
  { value: 'casual', label: 'Casual', description: 'Friendly and conversational' },
  { value: 'technical', label: 'Technical', description: 'Precise, preserves tech terms' },
  { value: 'neutral', label: 'Neutral', description: 'Balanced, minimal changes' },
] as const;

const SUGGESTED_APPS = [
  { name: 'Slack', style: 'casual' as const },
  { name: 'Discord', style: 'casual' as const },
  { name: 'Gmail', style: 'formal' as const },
  { name: 'Outlook', style: 'formal' as const },
  { name: 'Google Docs', style: 'formal' as const },
  { name: 'Microsoft Word', style: 'formal' as const },
  { name: 'Notion', style: 'neutral' as const },
  { name: 'VS Code', style: 'technical' as const },
  { name: 'LinkedIn', style: 'formal' as const },
  { name: 'Twitter', style: 'casual' as const },
];

export function Styles() {
  const [rules, setRules] = useState<StyleRule[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRule, setEditingRule] = useState<StyleRule | null>(null);
  const [newRule, setNewRule] = useState({ appName: '', style: 'neutral' as const, customPrompt: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    const data = await window.voiced.styles.getAll();
    setRules(data);
  };

  const handleAdd = async () => {
    if (!newRule.appName) {
      setError('App name is required');
      return;
    }
    
    try {
      await window.voiced.styles.add(newRule.appName, newRule.style, newRule.customPrompt || undefined);
      setNewRule({ appName: '', style: 'neutral', customPrompt: '' });
      setShowAddModal(false);
      setError('');
      loadRules();
    } catch (e: any) {
      setError(e.message || 'Failed to add style rule');
    }
  };

  const handleUpdate = async () => {
    if (!editingRule) return;
    
    try {
      await window.voiced.styles.update(editingRule.id, {
        appName: editingRule.appName,
        style: editingRule.style,
        customPrompt: editingRule.customPrompt
      });
      setEditingRule(null);
      setError('');
      loadRules();
    } catch (e: any) {
      setError(e.message || 'Failed to update style rule');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this style rule?')) {
      await window.voiced.styles.remove(id);
      loadRules();
    }
  };

  const handleAddSuggested = async (suggestion: { name: string; style: 'formal' | 'casual' | 'technical' | 'neutral' }) => {
    // Check if already exists
    if (rules.some(r => r.appName.toLowerCase() === suggestion.name.toLowerCase())) {
      alert(`Style rule for ${suggestion.name} already exists`);
      return;
    }
    
    await window.voiced.styles.add(suggestion.name, suggestion.style);
    loadRules();
  };

  const getStyleBadgeColor = (style: string) => {
    switch (style) {
      case 'formal':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'casual':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'technical':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  // Get suggested apps that aren't already added
  const availableSuggestions = SUGGESTED_APPS.filter(
    s => !rules.some(r => r.appName.toLowerCase() === s.name.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">App Styles</h1>
        <button onClick={() => setShowAddModal(true)} className="btn btn-primary">Add Style Rule</button>
      </div>

      <p className="text-gray-600 dark:text-gray-400 mb-6">
        Set different writing styles for different apps. Voiced will automatically adjust the tone of your transcriptions based on which app you're using.
      </p>

      {/* Style Options Explanation */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {STYLE_OPTIONS.map(option => (
          <div key={option.value} className={`p-3 rounded-lg ${getStyleBadgeColor(option.value)}`}>
            <h3 className="font-medium">{option.label}</h3>
            <p className="text-xs opacity-80 mt-1">{option.description}</p>
          </div>
        ))}
      </div>

      {/* Current Rules */}
      <div className="card mb-8">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Style Rules</h2>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {rules.length === 0 ? (
            <div className="p-6 text-center text-gray-500 dark:text-gray-400">
              No style rules yet. Add some to customize your transcription tone.
            </div>
          ) : (
            rules.map((rule) => (
              <div key={rule.id} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div className="flex items-center gap-4">
                  <span className="font-medium text-gray-900 dark:text-white">{rule.appName}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStyleBadgeColor(rule.style)}`}>
                    {rule.style}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingRule(rule)}
                    className="text-primary-600 hover:text-primary-800 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(rule.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Suggested Apps */}
      {availableSuggestions.length > 0 && (
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Suggested Apps</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Click to add with recommended style</p>
          </div>
          <div className="p-4 flex flex-wrap gap-2">
            {availableSuggestions.map((suggestion) => (
              <button
                key={suggestion.name}
                onClick={() => handleAddSuggested(suggestion)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="text-gray-900 dark:text-white">{suggestion.name}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStyleBadgeColor(suggestion.style)}`}>
                  {suggestion.style}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <Modal onClose={() => { setShowAddModal(false); setError(''); }}>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Add Style Rule</h2>
          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                App Name
              </label>
              <input
                type="text"
                value={newRule.appName}
                onChange={(e) => setNewRule({ ...newRule, appName: e.target.value })}
                className="input"
                placeholder="e.g., Slack, Gmail, VS Code"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Style
              </label>
              <select
                value={newRule.style}
                onChange={(e) => setNewRule({ ...newRule, style: e.target.value as any })}
                className="input"
              >
                {STYLE_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Custom Prompt (optional)
              </label>
              <textarea
                value={newRule.customPrompt}
                onChange={(e) => setNewRule({ ...newRule, customPrompt: e.target.value })}
                className="input min-h-[80px]"
                placeholder="Additional instructions for the AI..."
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => { setShowAddModal(false); setError(''); }} className="btn btn-secondary">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary">Add Rule</button>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editingRule && (
        <Modal onClose={() => { setEditingRule(null); setError(''); }}>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit Style Rule</h2>
          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                App Name
              </label>
              <input
                type="text"
                value={editingRule.appName}
                onChange={(e) => setEditingRule({ ...editingRule, appName: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Style
              </label>
              <select
                value={editingRule.style}
                onChange={(e) => setEditingRule({ ...editingRule, style: e.target.value as any })}
                className="input"
              >
                {STYLE_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Custom Prompt (optional)
              </label>
              <textarea
                value={editingRule.customPrompt || ''}
                onChange={(e) => setEditingRule({ ...editingRule, customPrompt: e.target.value })}
                className="input min-h-[80px]"
                placeholder="Additional instructions for the AI..."
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => { setEditingRule(null); setError(''); }} className="btn btn-secondary">Cancel</button>
            <button onClick={handleUpdate} className="btn btn-primary">Save Changes</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div 
        className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

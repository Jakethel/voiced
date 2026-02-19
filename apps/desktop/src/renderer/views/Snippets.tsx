import React, { useState, useEffect } from 'react';

interface Snippet {
  id: string;
  cuePhrase: string;
  expandedText: string;
  createdAt: number;
  updatedAt: number;
}

export function Snippets() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<Snippet | null>(null);
  const [newSnippet, setNewSnippet] = useState({ cuePhrase: '', expandedText: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    loadSnippets();
  }, []);

  const loadSnippets = async () => {
    const data = await window.voiced.snippets.getAll();
    setSnippets(data);
  };

  const handleAdd = async () => {
    if (!newSnippet.cuePhrase || !newSnippet.expandedText) {
      setError('Both fields are required');
      return;
    }
    
    try {
      await window.voiced.snippets.add(newSnippet.cuePhrase, newSnippet.expandedText);
      setNewSnippet({ cuePhrase: '', expandedText: '' });
      setShowAddModal(false);
      setError('');
      loadSnippets();
    } catch (e: any) {
      setError(e.message || 'Failed to add snippet');
    }
  };

  const handleUpdate = async () => {
    if (!editingSnippet) return;
    
    try {
      await window.voiced.snippets.update(editingSnippet.id, {
        cuePhrase: editingSnippet.cuePhrase,
        expandedText: editingSnippet.expandedText
      });
      setEditingSnippet(null);
      setError('');
      loadSnippets();
    } catch (e: any) {
      setError(e.message || 'Failed to update snippet');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this snippet?')) {
      await window.voiced.snippets.remove(id);
      loadSnippets();
    }
  };

  const handleExport = async () => {
    const data = await window.voiced.snippets.export();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voiced-snippets.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      const text = await file.text();
      try {
        const data = JSON.parse(text);
        const result = await window.voiced.snippets.import(data);
        alert(`Imported ${result.imported} snippets (${result.skipped} skipped)`);
        loadSnippets();
      } catch (error) {
        alert('Invalid JSON file');
      }
    };
    input.click();
  };

  const filteredSnippets = snippets.filter(snippet =>
    snippet.cuePhrase.toLowerCase().includes(searchQuery.toLowerCase()) ||
    snippet.expandedText.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Snippets</h1>
        <div className="flex gap-2">
          <button onClick={handleImport} className="btn btn-secondary">Import</button>
          <button onClick={handleExport} className="btn btn-secondary">Export</button>
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary">Add Snippet</button>
        </div>
      </div>

      <p className="text-gray-600 dark:text-gray-400 mb-6">
        Create voice shortcuts that expand into longer text. Say the cue phrase and it will be replaced with your expanded text.
      </p>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search snippets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input"
        />
      </div>

      {/* Snippets Grid */}
      <div className="grid gap-4">
        {filteredSnippets.length === 0 ? (
          <div className="card p-8 text-center text-gray-500 dark:text-gray-400">
            No snippets yet. Create some voice shortcuts to get started.
          </div>
        ) : (
          filteredSnippets.map((snippet) => (
            <div key={snippet.id} className="card p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded text-sm font-medium">
                      "{snippet.cuePhrase}"
                    </span>
                    <span className="text-gray-400">→</span>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {snippet.expandedText}
                  </p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => setEditingSnippet(snippet)}
                    className="text-primary-600 hover:text-primary-800 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(snippet.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <Modal onClose={() => { setShowAddModal(false); setError(''); }}>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Add Snippet</h2>
          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Cue Phrase (what you say)
              </label>
              <input
                type="text"
                value={newSnippet.cuePhrase}
                onChange={(e) => setNewSnippet({ ...newSnippet, cuePhrase: e.target.value })}
                className="input"
                placeholder="e.g., my email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Expanded Text (what it becomes)
              </label>
              <textarea
                value={newSnippet.expandedText}
                onChange={(e) => setNewSnippet({ ...newSnippet, expandedText: e.target.value })}
                className="input min-h-[100px]"
                placeholder="e.g., john.doe@example.com"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => { setShowAddModal(false); setError(''); }} className="btn btn-secondary">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary">Add Snippet</button>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editingSnippet && (
        <Modal onClose={() => { setEditingSnippet(null); setError(''); }}>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit Snippet</h2>
          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Cue Phrase
              </label>
              <input
                type="text"
                value={editingSnippet.cuePhrase}
                onChange={(e) => setEditingSnippet({ ...editingSnippet, cuePhrase: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Expanded Text
              </label>
              <textarea
                value={editingSnippet.expandedText}
                onChange={(e) => setEditingSnippet({ ...editingSnippet, expandedText: e.target.value })}
                className="input min-h-[100px]"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => { setEditingSnippet(null); setError(''); }} className="btn btn-secondary">Cancel</button>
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

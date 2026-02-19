import React, { useState, useEffect } from 'react';

interface DictionaryEntry {
  id: string;
  term: string;
  correction: string;
  caseSensitive: boolean;
  createdAt: number;
  updatedAt: number;
}

export function Dictionary() {
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DictionaryEntry | null>(null);
  const [newEntry, setNewEntry] = useState({ term: '', correction: '', caseSensitive: false });

  useEffect(() => {
    loadEntries();
  }, []);

  const loadEntries = async () => {
    const data = await window.voiced.dictionary.getAll();
    setEntries(data);
  };

  const handleAdd = async () => {
    if (!newEntry.term || !newEntry.correction) return;
    
    await window.voiced.dictionary.add(newEntry.term, newEntry.correction, newEntry.caseSensitive);
    setNewEntry({ term: '', correction: '', caseSensitive: false });
    setShowAddModal(false);
    loadEntries();
  };

  const handleUpdate = async () => {
    if (!editingEntry) return;
    
    await window.voiced.dictionary.update(editingEntry.id, {
      term: editingEntry.term,
      correction: editingEntry.correction,
      caseSensitive: editingEntry.caseSensitive
    });
    setEditingEntry(null);
    loadEntries();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this entry?')) {
      await window.voiced.dictionary.remove(id);
      loadEntries();
    }
  };

  const handleExport = async () => {
    const data = await window.voiced.dictionary.export();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voiced-dictionary.json';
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
        const count = await window.voiced.dictionary.import(data);
        alert(`Imported ${count} entries`);
        loadEntries();
      } catch (error) {
        alert('Invalid JSON file');
      }
    };
    input.click();
  };

  const filteredEntries = entries.filter(entry =>
    entry.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.correction.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dictionary</h1>
        <div className="flex gap-2">
          <button onClick={handleImport} className="btn btn-secondary">Import</button>
          <button onClick={handleExport} className="btn btn-secondary">Export</button>
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary">Add Entry</button>
        </div>
      </div>

      <p className="text-gray-600 dark:text-gray-400 mb-6">
        Add custom terms and corrections. These will be automatically applied to your transcriptions.
      </p>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search entries..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input"
        />
      </div>

      {/* Entries List */}
      <div className="card">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Term
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Correction
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Case Sensitive
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredEntries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                  No dictionary entries yet. Add some terms to get started.
                </td>
              </tr>
            ) : (
              filteredEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-6 py-4 text-gray-900 dark:text-white">{entry.term}</td>
                  <td className="px-6 py-4 text-gray-900 dark:text-white">{entry.correction}</td>
                  <td className="px-6 py-4">
                    {entry.caseSensitive ? (
                      <span className="px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded text-xs">
                        Yes
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded text-xs">
                        No
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setEditingEntry(entry)}
                      className="text-primary-600 hover:text-primary-800 mr-4"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <Modal onClose={() => setShowAddModal(false)}>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Add Dictionary Entry</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Term (what you say)
              </label>
              <input
                type="text"
                value={newEntry.term}
                onChange={(e) => setNewEntry({ ...newEntry, term: e.target.value })}
                className="input"
                placeholder="e.g., gonna"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Correction (what it becomes)
              </label>
              <input
                type="text"
                value={newEntry.correction}
                onChange={(e) => setNewEntry({ ...newEntry, correction: e.target.value })}
                className="input"
                placeholder="e.g., going to"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={newEntry.caseSensitive}
                onChange={(e) => setNewEntry({ ...newEntry, caseSensitive: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Case sensitive</span>
            </label>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => setShowAddModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary">Add Entry</button>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editingEntry && (
        <Modal onClose={() => setEditingEntry(null)}>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit Dictionary Entry</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Term
              </label>
              <input
                type="text"
                value={editingEntry.term}
                onChange={(e) => setEditingEntry({ ...editingEntry, term: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Correction
              </label>
              <input
                type="text"
                value={editingEntry.correction}
                onChange={(e) => setEditingEntry({ ...editingEntry, correction: e.target.value })}
                className="input"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editingEntry.caseSensitive}
                onChange={(e) => setEditingEntry({ ...editingEntry, caseSensitive: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Case sensitive</span>
            </label>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => setEditingEntry(null)} className="btn btn-secondary">Cancel</button>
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

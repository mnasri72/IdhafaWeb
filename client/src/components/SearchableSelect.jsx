import { useState, useRef, useEffect } from 'react';

const SearchableSelect = ({ options = [], value, onChange, placeholder }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const ref = useRef();

  useEffect(() => {
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  const normalizedQuery = String(query || '').toLowerCase();
  const filtered = options.filter(o => String(o.label || '').toLowerCase().includes(normalizedQuery));

  const selectedLabel = options.find(o => String(o.value) === String(value))?.label || '';

  useEffect(() => {
    // reset highlight when filtered list changes
    setHighlight(0);
  }, [normalizedQuery, options]);

  const handleKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(h => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const sel = filtered[highlight];
      if (sel) {
        onChange(sel.value);
        setOpen(false);
        setQuery('');
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <div className="flex">
        <input
          className="input-field flex-1"
          placeholder={placeholder}
          value={open ? query : selectedLabel}
          onFocus={() => { setOpen(true); setQuery(''); }}
          onChange={(e) => { setOpen(true); setQuery(e.target.value); }}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          aria-label="Toggle options"
          className="ml-2 px-3 py-1 bg-gray-200 rounded"
          onClick={() => { setOpen(o => { const next = !o; if (next) setQuery(''); return next; }); }}
        >▾</button>
      </div>
      {open && (
        <div className="absolute z-40 mt-1 w-full bg-white border rounded shadow max-h-56 overflow-auto">
          {filtered.length === 0 ? (
            <div className="p-2 text-sm text-gray-500">Aucun résultat</div>
          ) : (
            filtered.map((o, idx) => (
              <div
                key={`${String(o.value)}-${o.label}`}
                className={`p-2 hover:bg-gray-100 cursor-pointer ${idx === highlight ? 'bg-gray-100' : ''}`}
                onClick={() => { onChange(o.value); setOpen(false); setQuery(''); }}
                onMouseEnter={() => setHighlight(idx)}
              >
                {o.label}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;

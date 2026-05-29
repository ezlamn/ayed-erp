import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { tasks, employees } = useApp();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const results = [];
  if (search.trim()) {
    const q = search.toLowerCase();
    
    // Search Tasks
    tasks.forEach(t => {
      if (t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)) {
        results.push({ type: 'Task', id: t.id, title: t.title, subtitle: t.space || 'Board Task', icon: 'fa-check-circle', color: 'var(--primary)' });
      }
    });

    // Search Employees
    employees.forEach(e => {
      if (e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q)) {
        results.push({ type: 'Employee', id: e.id, title: e.name, subtitle: e.role, icon: 'fa-user', color: 'var(--info)', avatar: e.avatar });
      }
    });
  }

  // Limit to top 10 results
  const topResults = results.slice(0, 10);

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  const handleSelect = (item) => {
    setIsOpen(false);
    if (item.type === 'Task') {
      navigate(`/ayed?taskId=${item.id}`);
    } else if (item.type === 'Employee') {
      // You could navigate to an employee profile if you have one, or just settings
      navigate('/settings');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % topResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + topResults.length) % topResults.length);
    } else if (e.key === 'Enter' && topResults.length > 0) {
      e.preventDefault();
      handleSelect(topResults[selectedIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="modal-backdrop" style={{ zIndex: 9999, alignItems: 'flex-start', paddingTop: '10vh' }} onClick={() => setIsOpen(false)}>
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="modal-box" 
            style={{ maxWidth: '600px', width: '100%', padding: '0', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid var(--border)' }}>
              <i className="fa-solid fa-magnifying-glass" style={{ color: 'var(--text-3)', fontSize: '18px', marginRight: '16px' }}></i>
              <input 
                ref={inputRef}
                type="text" 
                placeholder="Search tasks, employees..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: '18px', color: 'var(--text-1)', fontWeight: '600' }}
              />
              <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-3)', background: 'var(--bg-secondary)', padding: '4px 8px', borderRadius: '6px' }}>ESC</div>
            </div>

            <div style={{ maxHeight: '400px', overflowY: 'auto', padding: '8px' }}>
              {!search.trim() ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-3)', fontSize: '14px' }}>
                  <i className="fa-solid fa-keyboard" style={{ fontSize: '32px', marginBottom: '16px', opacity: 0.5 }}></i>
                  <p>Start typing to search across your workspace.</p>
                </div>
              ) : topResults.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-3)', fontSize: '14px' }}>
                  <p>No results found for "{search}"</p>
                </div>
              ) : (
                topResults.map((item, index) => {
                  const isSelected = index === selectedIndex;
                  return (
                    <div 
                      key={`${item.type}-${item.id}`}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      style={{
                        display: 'flex', alignItems: 'center', padding: '12px 16px', margin: '4px 0',
                        borderRadius: '12px', cursor: 'pointer', transition: 'background 0.1s',
                        background: isSelected ? 'var(--primary-soft)' : 'transparent'
                      }}
                    >
                      {item.avatar ? (
                        <img src={item.avatar} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%', marginRight: '16px' }} />
                      ) : (
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${item.color}20`, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '16px' }}>
                          <i className={`fa-solid ${item.icon}`}></i>
                        </div>
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: isSelected ? 'var(--primary)' : 'var(--text-1)' }}>{item.title}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-3)' }}>{item.subtitle}</div>
                      </div>
                      <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-3)', textTransform: 'uppercase', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '12px' }}>
                        {item.type}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            
            <div style={{ padding: '12px 24px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', display: 'flex', gap: '16px', fontSize: '12px', color: 'var(--text-3)', fontWeight: '600' }}>
              <div><span style={{ fontWeight: '800', background: 'var(--bg-card)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>&uarr; &darr;</span> to navigate</div>
              <div><span style={{ fontWeight: '800', background: 'var(--bg-card)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>&crarr;</span> to select</div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Pagination from '../components/ui/Pagination';
import { usePagination } from '../hooks/usePagination';

const PAGE_SIZE = 10;

export default function AssetManagement() {
  const { assets, employees, updateAsset, tickets, addTicket, showToast } = useApp();
  
  const [assetCategory, setAssetCategory] = useState('All'); // 'All', 'Laptop', 'PC', 'Tablet', 'Mobile', 'Screen'
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [activeAssetTab, setActiveAssetTab] = useState('specs'); // 'specs' or 'history'
  
  // New Ticket State
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketIssue, setTicketIssue] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [assignEmpId, setAssignEmpId] = useState('');

  // --- Derived KPIs ---
  const totalAssets = assets.length;
  const inStock = assets.filter(a => !a.assigneeId && !a.maintenance && !a.scrapped).length;
  const inUse = assets.filter(a => a.assigneeId).length;
  const inMaintenance = assets.filter(a => a.maintenance).length;
  const scrapped = assets.filter(a => a.scrapped).length;
  const expired = assets.filter(a => a.expired).length;

  // --- Filters ---
  const displayAssets = useMemo(() => {
    let result = assets;
    if (assetCategory !== 'All') result = result.filter(a => a.type === assetCategory);
    if (searchQuery) result = result.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.serialNum?.toLowerCase().includes(searchQuery.toLowerCase()));
    return result;
  }, [assets, assetCategory, searchQuery]);

  const { page, setPage, totalPages, pagedItems: pagedAssets, totalItems } = usePagination(displayAssets, PAGE_SIZE);

  // --- Handlers ---
  const handleAssignAsset = (empId, assetId) => {
    updateAsset(assetId, { assigneeId: empId, maintenance: false, scrapped: false });
    setSelectedAsset(prev => ({ ...prev, assigneeId: empId, maintenance: false }));
  };
  const handleReturnAsset = (assetId) => {
    updateAsset(assetId, { assigneeId: null });
    setSelectedAsset(prev => ({ ...prev, assigneeId: null }));
  };
  const handleSendMaintenance = (assetId) => {
    updateAsset(assetId, { maintenance: true, assigneeId: null });
    setSelectedAsset(prev => ({ ...prev, maintenance: true, assigneeId: null }));
  };
  const handleSubmitTicket = () => {
    if (!ticketIssue.trim()) return;
    addTicket({ assetId: selectedAsset.id, title: ticketIssue, description: ticketDesc, status: 'Open', priority: 'High' });
    setTicketIssue('');
    setTicketDesc('');
    setShowTicketForm(false);
    showToast('Ticket created');
  };

  return (
    <div className="page-fill">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, flexShrink: 0 }}>
        {[
          { label: 'Total', value: totalAssets, color: 'var(--primary)' },
          { label: 'In Stock', value: inStock, color: 'var(--info)' },
          { label: 'In Use', value: inUse, color: 'var(--success)' },
          { label: 'Maintenance', value: inMaintenance, color: 'var(--warning)' },
          { label: 'Scrapped', value: scrapped, color: 'var(--danger)' },
          { label: 'Expired', value: expired, color: 'var(--text-3)' }
        ].map(kpi => (
          <div key={kpi.label} style={{ background: 'var(--bg-card)', padding: '10px 8px', borderRadius: 12, border: '1px solid var(--border)', textAlign: 'center' }}>
            <div style={{ fontSize: '18px', fontWeight: '900', color: kpi.color }}>{kpi.value}</div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-2)', textTransform: 'uppercase' }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Main Content Area */}
      <div style={{ display: 'flex', gap: 16, flex: 1, minHeight: 0 }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border)', overflow: 'hidden', minHeight: 0 }}>
          <div style={{ padding: 16, borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 12 }}>
              <h2 style={{ fontSize: 17, fontWeight: '800', color: 'var(--text-1)', margin: 0 }}>Asset Inventory</h2>
              <div style={{ position: 'relative', width: '250px' }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}></i>
                <input type="text" placeholder="Search devices..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '10px 16px 10px 40px', borderRadius: '24px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-1)', outline: 'none' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '4px' }}>
              {['All', 'Laptop', 'PC', 'Tablet', 'Mobile', 'Screen'].map(cat => (
                <button key={cat} onClick={() => setAssetCategory(cat)} style={{ padding: '6px 16px', borderRadius: '20px', border: '1px solid', borderColor: assetCategory === cat ? 'var(--primary)' : 'var(--border)', background: assetCategory === cat ? 'var(--primary-soft)' : 'var(--bg-primary)', color: assetCategory === cat ? 'var(--primary)' : 'var(--text-2)', fontSize: '13px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="page-fill__scroll" style={{ padding: 16 }}>
            <div style={{ display: 'grid', gap: 10 }}>
              {pagedAssets.map(asset => (
                <button
                  key={asset.id}
                  type="button"
                  className={`asset-row ${selectedAsset?.id === asset.id ? 'is-selected' : ''}`}
                  onClick={() => { setSelectedAsset(asset); setActiveAssetTab('specs'); setShowTicketForm(false); }}
                >
                  <div className="asset-row__info">
                    <span className="asset-row__name">{asset.name}</span>
                    <span className="asset-row__serial">{asset.type} · {asset.serialNum}</span>
                  </div>
                  <span className={`asset-row__status ${asset.assigneeId ? 'in-use' : asset.maintenance ? 'maint' : 'stock'}`}>
                    {asset.assigneeId ? 'In Use' : asset.maintenance ? 'Maintenance' : 'In Stock'}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div style={{ padding: '0 16px 12px', flexShrink: 0 }}>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />
          </div>
        </div>

        {selectedAsset ? (
          <div style={{ width: 360, background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0, maxHeight: '100%' }}>
            
            {/* Header */}
            <div style={{ padding: '32px 32px 0 32px', position: 'relative' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'var(--primary-soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '16px' }}>
                <i className={`fa-solid ${selectedAsset.type === 'Laptop' ? 'fa-laptop' : selectedAsset.type === 'Mobile' ? 'fa-mobile-screen' : 'fa-desktop'}`}></i>
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text-1)', marginBottom: '4px' }}>{selectedAsset.name}</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-3)', marginBottom: '24px' }}>SN: {selectedAsset.serialNum}</p>
              
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: '24px' }}>
                <button onClick={() => setActiveAssetTab('specs')} style={{ background: 'transparent', border: 'none', padding: '0 0 12px 0', fontSize: '13px', fontWeight: '700', color: activeAssetTab === 'specs' ? 'var(--primary)' : 'var(--text-2)', borderBottom: `2px solid ${activeAssetTab === 'specs' ? 'var(--primary)' : 'transparent'}`, cursor: 'pointer' }}>Specifications</button>
                <button onClick={() => setActiveAssetTab('history')} style={{ background: 'transparent', border: 'none', padding: '0 0 12px 0', fontSize: '13px', fontWeight: '700', color: activeAssetTab === 'history' ? 'var(--primary)' : 'var(--text-2)', borderBottom: `2px solid ${activeAssetTab === 'history' ? 'var(--primary)' : 'transparent'}`, cursor: 'pointer' }}>Maintenance History</button>
              </div>
            </div>

            <div style={{ padding: '24px 32px', flex: 1, overflowY: 'auto' }}>
              
              {activeAssetTab === 'specs' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '32px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-3)', textTransform: 'uppercase', fontWeight: '700', marginBottom: '4px' }}>Processor</div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)' }}>{selectedAsset.processor || 'N/A'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-3)', textTransform: 'uppercase', fontWeight: '700', marginBottom: '4px' }}>RAM</div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)' }}>{selectedAsset.ram || 'N/A'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-3)', textTransform: 'uppercase', fontWeight: '700', marginBottom: '4px' }}>MAC (Eth)</div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)' }}>{selectedAsset.macEth || 'N/A'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-3)', textTransform: 'uppercase', fontWeight: '700', marginBottom: '4px' }}>MAC (Wi-Fi)</div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)' }}>{selectedAsset.macWifi || 'N/A'}</div>
                    </div>
                  </div>

                  <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-2)', marginBottom: '16px', textTransform: 'uppercase' }}>Lifecycle Actions</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    
                    {selectedAsset.assigneeId ? (
                      <div style={{ padding: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-3)', fontWeight: '700', textTransform: 'uppercase' }}>Assigned To</div>
                          <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-1)' }}>{employees.find(e => e.id === selectedAsset.assigneeId)?.name}</div>
                        </div>
                        <button onClick={() => handleReturnAsset(selectedAsset.id)} style={{ padding: '8px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-1)', fontWeight: '700', cursor: 'pointer' }}>Revoke</button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <select
                          value={assignEmpId}
                          onChange={(e) => setAssignEmpId(e.target.value)}
                          style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)', fontWeight: 600 }}
                        >
                          <option value="">Select employee...</option>
                          {employees.map((e) => (
                            <option key={e.id} value={e.id}>{e.name}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!assignEmpId}
                          onClick={() => { handleAssignAsset(assignEmpId, selectedAsset.id); setAssignEmpId(''); }}
                          style={{ padding: 12, background: 'var(--primary)', border: 'none', borderRadius: 12, color: '#fff', fontWeight: 700, cursor: assignEmpId ? 'pointer' : 'not-allowed', opacity: assignEmpId ? 1 : 0.6 }}
                        >
                          Assign to Employee
                        </button>
                      </div>
                    )}
                    
                    {!selectedAsset.maintenance ? (
                      <button onClick={() => handleSendMaintenance(selectedAsset.id)} style={{ padding: '12px', background: 'var(--warning-soft)', border: '1px solid var(--warning)', borderRadius: '12px', color: 'var(--warning)', fontWeight: '700', cursor: 'pointer' }}>Send to Maintenance</button>
                    ) : (
                      <button onClick={() => handleReturnAsset(selectedAsset.id)} style={{ padding: '12px', background: 'var(--success-soft)', border: '1px solid var(--success)', borderRadius: '12px', color: 'var(--success)', fontWeight: '700', cursor: 'pointer' }}>Return from Maintenance (To Stock)</button>
                    )}
                    
                    <button
                      type="button"
                      onClick={() => {
                        updateAsset(selectedAsset.id, { scrapped: true, assigneeId: null, maintenance: false });
                        setSelectedAsset((prev) => prev ? { ...prev, scrapped: true, assigneeId: null, maintenance: false } : null);
                        showToast('Device marked as scrapped');
                      }}
                      style={{ padding: 12, background: 'var(--danger-soft)', border: '1px solid var(--danger)', borderRadius: 12, color: 'var(--danger)', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Scrap Device
                    </button>
                  </div>
                </>
              )}

              {activeAssetTab === 'history' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  
                  <button onClick={() => setShowTicketForm(!showTicketForm)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px dashed var(--primary)', background: 'var(--primary-soft)', color: 'var(--primary)', fontWeight: '700', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                    <i className={`fa-solid ${showTicketForm ? 'fa-xmark' : 'fa-plus'}`}></i> 
                    {showTicketForm ? 'Cancel Ticket' : 'Report Issue / Create Ticket'}
                  </button>

                  {showTicketForm && (
                    <div style={{ padding: '16px', background: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <input 
                        type="text" 
                        placeholder="Issue title (e.g. Broken screen)" 
                        value={ticketIssue} onChange={e=>setTicketIssue(e.target.value)}
                        style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-card)', color: 'var(--text-1)', fontSize: '13px' }} 
                      />
                      <textarea 
                        placeholder="Describe the problem in detail..." 
                        value={ticketDesc} onChange={e=>setTicketDesc(e.target.value)}
                        style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-card)', color: 'var(--text-1)', fontSize: '13px', minHeight: '80px', resize: 'vertical' }} 
                      />
                      <button onClick={handleSubmitTicket} style={{ padding: '10px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>Submit Ticket</button>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {tickets.filter(t => t.assetId === selectedAsset.id).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-3)', fontSize: '13px' }}>No maintenance history recorded for this device.</div>
                    ) : (
                      tickets.filter(t => t.assetId === selectedAsset.id).reverse().map(ticket => (
                        <div key={ticket.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: 'var(--text-1)' }}>{ticket.title}</h4>
                            <span style={{ fontSize: '10px', fontWeight: '800', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '8px', background: ticket.status === 'Closed' ? 'var(--success-soft)' : 'var(--warning-soft)', color: ticket.status === 'Closed' ? 'var(--success)' : 'var(--warning)' }}>{ticket.status}</span>
                          </div>
                          <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: 'var(--text-2)', lineHeight: '1.5' }}>{ticket.description}</p>
                          <div style={{ fontSize: '11px', color: 'var(--text-3)', fontWeight: '600' }}>{new Date(ticket.dateCreated).toLocaleString()}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              
            </div>
          </div>
        ) : (
          <div style={{ width: 280, background: 'var(--bg-card)', borderRadius: 14, border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-3)', padding: 24, textAlign: 'center', flexShrink: 0 }}>
            <i className="fa-solid fa-laptop" style={{ fontSize: '48px', marginBottom: '24px', opacity: 0.2 }}></i>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-2)' }}>Select an Asset</h3>
            <p style={{ fontSize: '13px' }}>Click on a device from the inventory list to view its full specifications and maintenance history.</p>
          </div>
        )}

      </div>
    </div>
  );
}

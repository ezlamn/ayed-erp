import { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';

function EditProfileForm({ emp, onSave, onCancel, showCancel = false }) {
  const [name, setName] = useState(emp?.name || '');
  const [role, setRole] = useState(emp?.role || '');
  const [jobDescription, setJobDescription] = useState(emp?.jobDescription || '');
  const [avatar, setAvatar] = useState(emp?.avatar || '');
  const [socials, setSocials] = useState(emp?.socials || {});
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(emp?.name || '');
    setRole(emp?.role || '');
    setJobDescription(emp?.jobDescription || '');
    setAvatar(emp?.avatar || '');
    setSocials(emp?.socials || {});
  }, [emp]);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // Resize image to 150x150 to keep JSON small
        const img = new Image();
        img.src = reader.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 150;
          const MAX_HEIGHT = 150;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          setAvatar(canvas.toDataURL('image/jpeg', 0.8));
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onSave({ 
      name: name.trim() || emp.name, 
      role: role.trim(), 
      jobDescription: jobDescription.trim(), 
      avatar: avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name.trim() || emp.name)}`,
      socials 
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Avatar Section */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', background: 'var(--bg-secondary)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)' }}>
        <img 
          src={avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(emp?.name || 'User')}`} 
          alt="Avatar" 
          style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '4px solid var(--bg-card)', boxShadow: 'var(--shadow-sm)' }} 
        />
        <div>
          <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-1)', fontSize: '15px' }}>Profile Picture</h4>
          <p style={{ margin: '0 0 12px 0', color: 'var(--text-3)', fontSize: '12px' }}>Upload a picture to make your profile stand out.</p>
          <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleAvatarChange} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()}>
            <i className="fa-solid fa-camera"></i> Change Image
          </button>
        </div>
      </div>

      {/* Main Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <label className="form-label">Full Name</label>
          <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. John Doe" />
        </div>
        <div>
          <label className="form-label">Email Address</label>
          <input className="form-control" type="email" value={socials.email || ''} onChange={(e) => setSocials({ ...socials, email: e.target.value })} placeholder="john@example.com" />
        </div>
        <div>
          <label className="form-label">Job Title</label>
          <input className="form-control" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Senior Designer" />
        </div>
        <div>
          <label className="form-label">Phone Number</label>
          <input className="form-control" value={socials.phone || ''} onChange={(e) => setSocials({ ...socials, phone: e.target.value })} placeholder="+1 234 567 890" />
        </div>
      </div>

      {/* Socials & Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <label className="form-label"><i className="fa-brands fa-whatsapp" style={{ color: '#25D366' }}></i> WhatsApp</label>
          <input className="form-control" value={socials.whatsapp || ''} onChange={(e) => setSocials({ ...socials, whatsapp: e.target.value })} placeholder="WhatsApp number" />
        </div>
        <div>
          <label className="form-label"><i className="fa-brands fa-telegram" style={{ color: '#0088cc' }}></i> Telegram</label>
          <input className="form-control" value={socials.telegram || ''} onChange={(e) => setSocials({ ...socials, telegram: e.target.value })} placeholder="Telegram username or number" />
        </div>
      </div>

      <div>
        <label className="form-label">Job Description / Responsibilities</label>
        <textarea className="form-control" rows="3" value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="Describe your daily responsibilities and key tasks..." style={{ resize: 'vertical' }}></textarea>
      </div>

      <div>
        <label className="form-label">Personal Info / About Me</label>
        <textarea className="form-control" rows="3" value={socials.info || ''} onChange={(e) => setSocials({ ...socials, info: e.target.value })} placeholder="Write a short bio about yourself..." style={{ resize: 'vertical' }}></textarea>
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
        {showCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          <i className="fa-solid fa-floppy-disk"></i> Save Profile
        </button>
      </div>
    </div>
  );
}

export default function Settings() {
  const { currentUser, updateProfile, updateEmployee, departments, addDepartment, employees, addEmployee, showToast } = useApp();

  const [activeTab, setActiveTab] = useState('profile');
  const [selectedEmp, setSelectedEmp] = useState(null);

  if (!currentUser) return null;

  const handleAddDept = () => {
    const deptName = prompt('Department name:');
    if (deptName?.trim()) addDepartment(deptName.trim());
  };

  const handleAddEmp = () => {
    const empName = prompt('Employee full name:');
    if (!empName?.trim()) return;
    const role = prompt('Role / department name:') || 'Staff';
    const dept = departments.find((d) => d.name === role) || departments[0];
    if (dept) {
      addEmployee({
        name: empName.trim(),
        role,
        departmentId: dept.id,
        avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(empName.trim())}`,
      });
      showToast('Employee added');
    }
  };

  return (
    <div className="page-fill settings-page" style={{ padding: '32px', maxWidth: '1000px', margin: '0 auto', gap: '32px', display: 'flex', flexDirection: 'column' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '8px' }}>Workspace Settings</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-3)' }}>Manage your profile and team configurations.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '32px' }}>
        
        {/* Settings Navigation */}
        <nav style={{ width: '250px', display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
          {[
            { id: 'profile', icon: 'fa-user', label: 'My Profile' },
            { id: 'team', icon: 'fa-users', label: 'Team Members' },
            { id: 'departments', icon: 'fa-layer-group', label: 'Departments' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setActiveTab(tab.id); setSelectedEmp(null); }}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '12px', border: 'none',
                background: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                color: activeTab === tab.id ? '#fff' : 'var(--text-2)',
                fontWeight: activeTab === tab.id ? '700' : '600',
                fontSize: '14px', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
              }}
            >
              <i className={`fa-solid ${tab.icon}`} style={{ width: '20px', textAlign: 'center' }} /> {tab.label}
            </button>
          ))}
        </nav>

        {/* Settings Content Area */}
        <div style={{ flex: 1, background: 'var(--bg-card)', padding: '32px', borderRadius: '24px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          
          {activeTab === 'profile' && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '24px' }}>Personal Profile Settings</h3>
              <EditProfileForm 
                emp={currentUser} 
                onSave={(updates) => {
                  updateProfile(updates);
                }} 
              />
            </div>
          )}

          {activeTab === 'team' && !selectedEmp && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-1)', margin: 0 }}>Manage Team</h3>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleAddEmp}>
                  <i className="fa-solid fa-user-plus" /> Add Member
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {employees.map((e) => (
                  <div key={e.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <img src={e.avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(e.name)}`} alt="" style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }} />
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '4px' }}>{e.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-3)' }}>{e.role} &bull; {departments.find(d => d.id === e.departmentId)?.name || 'No Dept'}</div>
                      </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => setSelectedEmp(e)}>
                      <i className="fa-solid fa-pen"></i> Edit Profile
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'team' && selectedEmp && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setSelectedEmp(null)} style={{ padding: '8px', borderRadius: '50%' }}>
                  <i className="fa-solid fa-arrow-left"></i>
                </button>
                <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-1)', margin: 0 }}>Editing {selectedEmp.name}</h3>
              </div>
              <EditProfileForm 
                emp={selectedEmp} 
                showCancel={true}
                onCancel={() => setSelectedEmp(null)}
                onSave={(updates) => {
                  updateEmployee(selectedEmp.id, updates);
                  setSelectedEmp(null);
                  showToast('Team member updated');
                }} 
              />
            </div>
          )}

          {activeTab === 'departments' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-1)', margin: 0 }}>Departments</h3>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleAddDept}>
                  <i className="fa-solid fa-plus" /> New Dept
                </button>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                {departments.map((d) => (
                  <div key={d.id} style={{ padding: '24px', background: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border)', textAlign: 'center' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary-soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', margin: '0 auto 12px' }}>
                      <i className="fa-solid fa-layer-group"></i>
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '4px' }}>{d.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-3)', fontWeight: '600' }}>
                      {employees.filter((e) => e.departmentId === d.id).length} Members
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

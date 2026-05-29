import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export default function CreateTicketModal({ onClose }) {
  const { t, addTicket, showToast } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: 'Academic',
    priority: 'Medium',
    description: '',
  });

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const id = await addTicket({ ...form, status: 'Open' });
    if (!id) return;
    showToast(t('toast_created'));
    onClose();
    navigate('/tickets');
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-head">
          <h2 className="modal-title">{t('modal_create_title')}</h2>
          <button className="modal-close" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">{t('form_subject')}</label>
              <input
                className="form-control"
                value={form.title}
                onChange={set('title')}
                placeholder={t('placeholder_subject')}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">{t('th_category')}</label>
                <select className="form-control" value={form.category} onChange={set('category')}>
                  <option value="Academic">{t('cat_academic')}</option>
                  <option value="Technical">{t('cat_technical')}</option>
                  <option value="Financial">{t('cat_financial')}</option>
                  <option value="General">{t('cat_general')}</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{t('th_priority')}</label>
                <select className="form-control" value={form.priority} onChange={set('priority')}>
                  <option value="Low">{t('priority_low')}</option>
                  <option value="Medium">{t('priority_medium')}</option>
                  <option value="High">{t('priority_high')}</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{t('form_description')}</label>
              <textarea
                className="form-control"
                value={form.description}
                onChange={set('description')}
                placeholder={t('placeholder_description')}
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {t('btn_cancel')}
            </button>
            <button type="submit" className="btn btn-primary">
              <i className="fa-solid fa-paper-plane" />
              {t('btn_submit_ticket')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

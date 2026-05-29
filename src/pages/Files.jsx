import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Pagination from '../components/ui/Pagination';
import { usePagination } from '../hooks/usePagination';

const PAGE_SIZE = 12;

export default function Files() {
  const { files, employees, currentUser, showToast } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredFiles = useMemo(
    () => files.filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase())),
    [files, searchTerm]
  );

  const { page, setPage, totalPages, pagedItems, totalItems } = usePagination(filteredFiles, PAGE_SIZE);

  const getIcon = (type) => {
    switch (type) {
      case 'pdf': return 'fa-solid fa-file-pdf';
      case 'figma': return 'fa-brands fa-figma';
      case 'doc': return 'fa-solid fa-file-word';
      case 'video': return 'fa-solid fa-file-video';
      default: return 'fa-solid fa-file';
    }
  };

  return (
    <div className="page-fill">
      <div className="page-toolbar">
        <div>
          <h1 className="page-title">Files</h1>
          <p className="page-subtitle">{totalItems} attachments</p>
        </div>
        <div className="search-input-wrap" style={{ width: 220 }}>
          <i className="fa-solid fa-magnifying-glass" />
          <input
            type="search"
            placeholder="Search files..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="files-grid">
        {pagedItems.map((file) => {
          const uploader = employees.find((e) => e.id === file.uploaderId) || currentUser;
          return (
            <div key={file.id} className="file-card">
              <div className="file-card__icon">
                <i className={getIcon(file.type)} />
              </div>
              <h4 className="file-card__name" title={file.name}>{file.name}</h4>
              <div className="file-card__meta">
                <span>{file.size}</span>
                <span>{file.date}</span>
              </div>
              <div className="file-card__uploader">
                <img src={uploader?.avatar} alt="" />
                <span>{uploader?.name?.split(' ')[0]}</span>
              </div>
              <div className="file-card__actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => showToast(`Preview: ${file.name}`, 'info')}><i className="fa-regular fa-eye" /> View</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => showToast(`Saved ${file.name}`)}><i className="fa-solid fa-download" /> Save</button>
              </div>
            </div>
          );
        })}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />
    </div>
  );
}

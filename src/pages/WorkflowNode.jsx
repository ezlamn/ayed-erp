import { Handle, Position } from '@xyflow/react';

export default function DepartmentNode({ data }) {
  // data contains: name, color, empCount, activeTasks, doneTasks
  return (
    <div
      style={{
        background: 'var(--bg-secondary)',
        border: `2px solid ${data.color || 'var(--primary)'}`,
        borderRadius: '12px',
        padding: '12px 16px',
        minWidth: '220px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: data.color || 'var(--primary)', width: '10px', height: '10px' }} />
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-1)' }}>
          {data.name}
        </div>
        <div
          style={{
            background: data.color ? `${data.color}20` : 'var(--bg-tertiary)',
            color: data.color || 'var(--text-2)',
            padding: '2px 8px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '700',
          }}
        >
          {data.empCount} <i className="fa-solid fa-users" style={{ marginLeft: '4px' }}></i>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--text-3)', fontWeight: '600' }}>
        <span title="Active Tasks">
          <i className="fa-solid fa-fire text-warning" style={{ marginRight: '4px' }}></i> 
          {data.activeTasks}
        </span>
        <span title="Completed Tasks">
          <i className="fa-solid fa-circle-check text-success" style={{ marginRight: '4px' }}></i> 
          {data.doneTasks}
        </span>
      </div>

      <Handle type="source" position={Position.Bottom} style={{ background: data.color || 'var(--primary)', width: '10px', height: '10px' }} />
    </div>
  );
}

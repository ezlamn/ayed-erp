import { useMemo, useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, addEdge, MiniMap, Panel } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import DepartmentNode from './WorkflowNode';
import RightSidebar from '../components/layout/RightSidebar'; // Optional, but let's make our own Offcanvas here for simplicity

const nodeTypes = {
  department: DepartmentNode,
};

const generateColor = (index) => {
  const colors = ['#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#10b981', '#64748b', '#ef4444', '#14b8a6', '#f97316', '#06b6d4'];
  return colors[index % colors.length];
};

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const getLayoutedElements = (nodes, edges, direction = 'TB') => {
  const isHorizontal = direction === 'LR';
  dagreGraph.setGraph({ rankdir: direction });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: 250, height: 100 });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      targetPosition: isHorizontal ? 'left' : 'top',
      sourcePosition: isHorizontal ? 'right' : 'bottom',
      position: {
        x: nodeWithPosition.x - 125,
        y: nodeWithPosition.y - 50,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};

export default function Workflow() {
  const { departments, employees, tasks } = useApp();
  
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedDept, setSelectedDept] = useState(null);

  useEffect(() => {
    const initialNodes = [
      {
        id: 'root',
        type: 'default',
        data: { label: <div style={{ fontSize: '18px', fontWeight: '800' }}>🏢 Ayed Academy</div> },
        position: { x: 0, y: 0 },
        style: { background: 'var(--bg-tertiary)', color: 'var(--text-1)', border: '2px solid var(--border)', borderRadius: '12px', padding: '16px' }
      }
    ];

    const initialEdges = [];

    departments.forEach((dept, index) => {
      const deptEmps = employees.filter(e => e.departmentId === dept.id);
      const deptTasks = tasks.filter(t => t.assignees?.some(id => deptEmps.some(e => e.id === id)));
      
      initialNodes.push({
        id: dept.id,
        type: 'department',
        data: {
          name: dept.name,
          color: generateColor(index),
          empCount: deptEmps.length,
          activeTasks: deptTasks.filter(t => t.column !== 'done').length,
          doneTasks: deptTasks.filter(t => t.column === 'done').length,
          deptObject: dept
        },
        position: { x: 0, y: 0 }
      });

      initialEdges.push({
        id: `e-root-${dept.id}`,
        source: 'root',
        target: dept.id,
        animated: true,
        style: { stroke: 'var(--border-focus)', strokeWidth: 2 }
      });
    });

    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges, 'TB');
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [departments, employees, tasks, setNodes, setEdges]);

  const onNodeClick = (_, node) => {
    if (node.id === 'root') return;
    setSelectedDept(node.data.deptObject);
  };

  const closePanel = () => setSelectedDept(null);

  return (
    <div className="page-fill wf-page" style={{ position: 'relative', width: '100%', height: '100%', display: 'flex' }}>
      
      {/* React Flow Canvas */}
      <div style={{ flex: 1, position: 'relative' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.2}
          attributionPosition="bottom-left"
        >
          <Background color="var(--border)" gap={20} />
          <Controls style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }} />
          
          <Panel position="top-left" style={{ background: 'var(--bg-primary)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', gap: '16px', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: '800', margin: 0, color: 'var(--text-1)' }}>Company Mind Map</h1>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-3)' }}>Interactive view of departments & employees</p>
            </div>
            <button className="btn btn-primary" style={{ padding: '8px 16px' }} onClick={() => alert('Editing mode will allow adding new nodes directly to the canvas in the next update.')}>
              <i className="fa-solid fa-pen-to-square"></i> Edit Map
            </button>
          </Panel>
        </ReactFlow>
      </div>

      {/* Side Panel for Department Details */}
      <AnimatePresence>
        {selectedDept && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{
              width: '400px',
              background: 'var(--bg-secondary)',
              borderLeft: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-4px 0 24px rgba(0,0,0,0.1)',
              zIndex: 10
            }}
          >
            {/* Panel Header */}
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: 'var(--text-1)' }}>{selectedDept.name} Dept</h2>
                <div style={{ fontSize: '13px', color: 'var(--text-3)', marginTop: '4px' }}>Active Workspace Overview</div>
              </div>
              <button onClick={closePanel} style={{ background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: '20px', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', hover: { background: 'var(--bg-primary)' } }}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* Panel Body: Employees and their Tasks */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {(() => {
                const deptEmps = employees.filter(e => e.departmentId === selectedDept.id);
                if (deptEmps.length === 0) return <div style={{ color: 'var(--text-3)', textAlign: 'center', marginTop: '40px' }}>No employees in this department.</div>;

                return deptEmps.map(emp => {
                  const empTasks = tasks.filter(t => t.assignees?.includes(emp.id) && t.column !== 'done');
                  return (
                    <div key={emp.id} style={{ background: 'var(--bg-primary)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
                        <img src={emp.avatar} alt="" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                        <div>
                          <div style={{ fontWeight: '700', fontSize: '15px', color: 'var(--text-1)' }}>{emp.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-3)' }}>{emp.jobDescription || 'Employee'}</div>
                        </div>
                      </div>
                      
                      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-2)', marginBottom: '8px' }}>Active Tasks ({empTasks.length})</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {empTasks.length === 0 ? (
                          <div style={{ fontSize: '12px', color: 'var(--text-3)', fontStyle: 'italic' }}>No active tasks.</div>
                        ) : (
                          empTasks.map(t => (
                            <div key={t.id} style={{ background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', color: 'var(--text-1)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: t.priority ? 'var(--danger)' : 'var(--info)' }}></div>
                              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

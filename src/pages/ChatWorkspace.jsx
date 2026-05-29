import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ChatWorkspace() {
  const { currentUser, employees, chats, sendMessage, createChat } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [activeTab, setActiveTab] = useState('Personal');
  const [activeChatIdState, setActiveChatIdState] = useState(null);
  const [msgText, setMsgText] = useState('');
  const messagesEndRef = useRef(null);
  let activeChatId = activeChatIdState;
  
  // Auto-select chat from URL parameter
  useEffect(() => {
    const userId = searchParams.get('user');
    if (userId && currentUser) {
      const existing = chats.find(c => c.type === 'direct' && c.participants.includes(userId));
      if (existing) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setActiveChatIdState(existing.id);
        setSearchParams({});
      } else {
        createChat([currentUser.id, userId], 'direct').then(newChat => {
          if (newChat) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setActiveChatIdState(newChat.id);
            setSearchParams({});
          }
        });
      }
    } else if (!activeChatId && chats.length > 0) {
      setActiveChatIdState(chats[0].id);
    }
  }, [searchParams, currentUser, chats, createChat, setSearchParams, activeChatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChatIdState, chats]);
  
  const setActiveChatId = setActiveChatIdState;

  if (!currentUser) return null;
  
  // Filter chats by type
  const displayChats = chats.filter(c => {
    if (activeTab === 'Personal') return c.type === 'direct';
    if (activeTab === 'Group') return c.type === 'group';
    return false;
  }).sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

  const activeChat = chats.find(c => c.id === activeChatId);
  const otherParticipantId = activeChat?.participants.find(p => p !== currentUser.id);
  const otherUser = employees.find(e => e.id === otherParticipantId);

  const handleSend = () => {
    if (!msgText.trim() || !activeChatId) return;
    sendMessage(activeChatId, msgText);
    setMsgText('');
  };

  return (
    <div style={{ display: 'flex', height: '100%', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden' }}>
      
      {/* Chats List Sidebar */}
      <div style={{ width: '340px', background: 'var(--bg-primary)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '16px' }}>Messages</h2>
          <div style={{ position: 'relative', marginBottom: '20px' }}>
            <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}></i>
            <input type="text" placeholder="Search chats..." style={{ width: '100%', padding: '12px 16px 12px 40px', borderRadius: '24px', border: '1px solid var(--border)', outline: 'none', fontSize: '13px' }} />
          </div>

          <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: '12px', padding: '4px' }}>
            {['Personal', 'Mentions', 'Group'].map(t => (
              <button 
                key={t}
                onClick={() => setActiveTab(t)}
                style={{ 
                  flex: 1, padding: '8px', border: 'none', borderRadius: '8px',
                  background: activeTab === t ? 'var(--bg-card)' : 'transparent',
                  color: activeTab === t ? 'var(--primary)' : 'var(--text-2)',
                  fontWeight: activeTab === t ? '700' : '500',
                  fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s',
                  boxShadow: activeTab === t ? 'var(--shadow-sm)' : 'none'
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {activeTab === 'Mentions' ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-3)' }}>
              <i className="fa-solid fa-at" style={{ fontSize: '32px', marginBottom: '16px', opacity: 0.3 }}></i>
              <p style={{ fontSize: '13px' }}>No mentions found.</p>
            </div>
          ) : (
            displayChats.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-3)' }}>
                <p style={{ fontSize: '13px' }}>No {activeTab.toLowerCase()} chats.</p>
              </div>
            ) : (
              displayChats.map(chat => {
                const pId = chat.participants.find(p => p !== currentUser.id);
                const pUser = employees.find(e => e.id === pId);
                const lastMsg = chat.messages[chat.messages.length - 1];

                return (
                  <div 
                    key={chat.id} 
                    onClick={() => setActiveChatId(chat.id)}
                    style={{ 
                      display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 24px', 
                      cursor: 'pointer', background: activeChatId === chat.id ? 'var(--bg-card)' : 'transparent',
                      borderBottom: '1px solid var(--border)'
                    }}
                  >
                    <div style={{ position: 'relative' }}>
                      <img src={pUser?.avatar || `https://ui-avatars.com/api/?name=${chat.type==='group' ? 'Group' : 'User'}`} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }} alt="avatar" />
                      {chat.type === 'direct' && <span style={{ position: 'absolute', bottom: 2, right: 2, width: '12px', height: '12px', borderRadius: '50%', background: pUser?.status === 'online' ? 'var(--success)' : 'var(--text-3)', border: '2px solid var(--bg-card)' }}></span>}
                    </div>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-1)' }}>{chat.type==='group' ? chat.name : pUser?.name}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-3)', fontWeight: '600' }}>
                          {lastMsg ? new Date(lastMsg.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : ''}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {lastMsg ? lastMsg.text : 'No messages yet'}
                      </p>
                    </div>
                  </div>
                )
              })
            )
          )}
        </div>
      </div>

      {/* Active Chat Area */}
      {activeChat ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-card)' }}>
          
          <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <img src={activeChat.type==='group' ? `https://ui-avatars.com/api/?name=${activeChat.name}` : otherUser?.avatar} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} alt="avatar" />
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', margin: '0 0 4px 0' }}>{activeChat.type==='group' ? activeChat.name : otherUser?.name}</h3>
                <span style={{ fontSize: '12px', color: activeChat.type==='group' ? 'var(--text-3)' : (otherUser?.status === 'online' ? 'var(--success)' : 'var(--text-3)'), fontWeight: '600' }}>
                  {activeChat.type==='group' ? `${activeChat.participants.length} members` : (otherUser?.status === 'online' ? 'Online' : 'Offline')}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', color: 'var(--text-3)', fontSize: '18px' }}>
              <i className="fa-solid fa-phone" style={{ cursor: 'pointer' }}></i>
              <i className="fa-solid fa-video" style={{ cursor: 'pointer' }}></i>
              <i className="fa-solid fa-circle-info" style={{ cursor: 'pointer' }}></i>
            </div>
          </div>

          <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', background: 'var(--bg-primary)' }}>
            {(activeChat.messages||[]).map(msg => {
              const isMe = msg.senderId === currentUser.id;
              const sender = employees.find(e => e.id === msg.senderId);

              return (
                <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '12px', maxWidth: '70%', flexDirection: isMe ? 'row-reverse' : 'row' }}>
                    <img src={sender?.avatar} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', marginTop: 'auto' }} alt="avatar" />
                    
                    <div>
                      <div style={{ 
                        background: isMe ? 'var(--info)' : 'var(--bg-card)', color: isMe ? '#ffffff' : 'var(--text-1)', 
                        padding: '12px 16px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        fontSize: '14px', lineHeight: '1.5', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                      }}>
                        {msg.text}
                      </div>
                      
                      <div style={{ fontSize: '11px', color: 'var(--text-3)', marginTop: '4px', textAlign: isMe ? 'right' : 'left' }}>
                        {activeChat.type==='group' && !isMe && <span style={{ marginRight: '8px', color: 'var(--primary)' }}>{sender?.name}</span>}
                        {new Date(msg.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          <div style={{ padding: '24px', background: 'var(--bg-card)', borderTop: '1px solid var(--border)', display: 'flex', gap: '16px', alignItems: 'center' }}>
            <i className="fa-solid fa-paperclip" style={{ color: 'var(--text-3)', fontSize: '20px', cursor: 'pointer' }}></i>
            <i className="fa-regular fa-image" style={{ color: 'var(--text-3)', fontSize: '20px', cursor: 'pointer' }}></i>
            
            <div style={{ flex: 1, position: 'relative' }}>
              <input 
                type="text" 
                placeholder="Type a message..." 
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                style={{ width: '100%', background: 'var(--bg-tertiary)', color: 'var(--text-1)', border: 'none', padding: '16px 48px 16px 24px', borderRadius: '32px', fontSize: '14px', outline: 'none' }} 
              />
              <i className="fa-regular fa-face-smile" style={{ position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: '20px', cursor: 'pointer' }}></i>
            </div>
            
            {msgText.trim() ? (
              <button onClick={handleSend} style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--info)', border: 'none', color: '#ffffff', fontSize: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-paper-plane"></i>
              </button>
            ) : (
              <button style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--info)', fontSize: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-microphone"></i>
              </button>
            )}
          </div>

        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-3)' }}>
          <i className="fa-brands fa-rocketchat" style={{ fontSize: '64px', marginBottom: '24px', opacity: 0.2 }}></i>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-2)' }}>Select a chat to start messaging</h2>
        </div>
      )}

    </div>
  );
}

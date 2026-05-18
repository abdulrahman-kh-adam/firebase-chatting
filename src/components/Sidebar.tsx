import { useEffect, useState } from "react";
import { collection, query, onSnapshot } from "firebase/firestore";
import { ref, onValue } from "firebase/database";
import { db, rtdb } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Search, User as UserIcon } from "lucide-react";

export interface UserData {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  lastSeen: any;
  isOnline?: boolean;
}

interface SidebarProps {
  onSelectUser: (user: UserData) => void;
  selectedUserId?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar = ({ onSelectUser, selectedUserId, isOpen, onClose }: SidebarProps) => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState<UserData[]>([]);
  const [statuses, setStatuses] = useState<Record<string, { state: string }>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [debugError, setDebugError] = useState<string | null>(null);
  const [docCount, setDocCount] = useState<number>(-1);

  useEffect(() => {
    if (!currentUser) return;

    const usersRef = collection(db, "users");
    const q = query(usersRef);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDocCount(snapshot.size);
      const usersData: UserData[] = [];
      snapshot.forEach((doc) => {
        if (doc.data().uid !== currentUser.uid) {
          usersData.push(doc.data() as UserData);
        }
      });
      setUsers(usersData);
    }, (error) => {
      setDebugError(error.message);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    
    const statusRef = ref(rtdb, 'status');
    const unsubscribe = onValue(statusRef, (statusSnapshot) => {
      setStatuses(statusSnapshot.val() || {});
    });

    return () => unsubscribe();
  }, [currentUser]);

  const filteredUsers = users.filter(user => {
    const name = user.displayName || "Unknown User";
    return name.toLowerCase().includes(searchTerm.toLowerCase());
  }).map(user => ({
    ...user,
    isOnline: statuses[user.uid]?.state === 'online'
  }));

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 5 }} />}
      <div className={`sidebar glass-panel ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>Chats</h2>
            {isOpen && (
              <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            )}
          </div>
          <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search users..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {debugError && (
        <div style={{ padding: '10px', background: 'red', color: 'white', fontSize: '12px' }}>
          Error: {debugError}
        </div>
      )}
      <div style={{ padding: '5px 15px', fontSize: '11px', color: '#666' }}>
        Debug: Found {docCount} total users in DB
      </div>

      <div className="users-list">
        {filteredUsers.length === 0 ? (
          <div className="no-users">No users found</div>
        ) : (
          filteredUsers.map((user) => (
            <div 
              key={user.uid} 
              className={`user-item ${selectedUserId === user.uid ? 'active' : ''}`}
              onClick={() => onSelectUser(user)}
            >
              <div className="user-avatar">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName} />
                ) : (
                  <div className="avatar-placeholder"><UserIcon size={20} /></div>
                )}
                <span className={`status-indicator ${user.isOnline ? 'online' : 'offline'}`}></span>
              </div>
              <div className="user-info">
                <h4>{user.displayName || "Unknown User"}</h4>
                <p>{user.isOnline ? "Online" : "Offline"}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
    </>
  );
};

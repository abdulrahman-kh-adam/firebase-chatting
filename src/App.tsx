import { useState } from "react";
import { useAuth } from "./context/AuthContext";
import { Login } from "./components/Login";
import { Sidebar } from "./components/Sidebar";
import type { UserData } from "./components/Sidebar";
import { ChatWindow } from "./components/ChatWindow";
import { LogOut } from "lucide-react";
import { auth } from "./firebase";
import { signOut } from "firebase/auth";
import "./index.css";

function App() {
  const { currentUser, loading } = useAuth();
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!currentUser) {
    return <Login />;
  }

  const handleLogout = () => {
    signOut(auth);
  };

  return (
    <div className="app-container">
      <div className="app-header glass-panel">
        <div className="app-brand">
          <h1>ChatApp</h1>
        </div>
        <div className="user-profile">
          <span>{currentUser.displayName}</span>
          {currentUser.photoURL && <img src={currentUser.photoURL} alt="Profile" className="profile-pic" />}
          <button onClick={handleLogout} className="logout-btn" title="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </div>
      
      <div className="main-content">
        <Sidebar 
          onSelectUser={(user) => {
            setSelectedUser(user);
            setIsSidebarOpen(false); // Close sidebar on mobile after selecting
          }} 
          selectedUserId={selectedUser?.uid} 
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        <ChatWindow 
          chatUser={selectedUser} 
          onOpenSidebar={() => setIsSidebarOpen(true)} 
        />
      </div>
    </div>
  );
}

export default App;

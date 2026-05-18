import { useEffect, useRef, useState } from "react";
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import { useAuth } from "../context/AuthContext";
import type { UserData } from "./Sidebar";
import { Send, Image as ImageIcon, X, Menu } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { MessageBubble } from "./MessageBubble";

interface ChatWindowProps {
  chatUser: UserData | null;
  onOpenSidebar?: () => void;
}

export interface MessageData {
  id: string;
  text: string;
  imageUrl?: string;
  senderId: string;
  receiverId: string;
  createdAt: any;
}

export const ChatWindow = ({ chatUser, onOpenSidebar }: ChatWindowProps) => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getChatId = () => {
    if (!currentUser || !chatUser) return null;
    return currentUser.uid > chatUser.uid 
      ? `${currentUser.uid}_${chatUser.uid}` 
      : `${chatUser.uid}_${currentUser.uid}`;
  };

  useEffect(() => {
    const chatId = getChatId();
    if (!chatId) return;

    const messagesRef = collection(db, "chats", chatId, "messages");
    const q = query(messagesRef, orderBy("createdAt", "asc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: MessageData[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as MessageData);
      });
      setMessages(msgs);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });

    return () => unsubscribe();
  }, [chatUser, currentUser]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!newMessage.trim() && !imageFile) || !currentUser || !chatUser) return;

    const chatId = getChatId();
    if (!chatId) return;

    let imageUrl = "";

    if (imageFile) {
      const imageRef = ref(storage, `images/${uuidv4()}_${imageFile.name}`);
      const uploadTask = uploadBytesResumable(imageRef, imageFile);

      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          console.error("Error uploading image:", error);
        },
        async () => {
          imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
          await saveMessage(chatId, imageUrl);
          setImageFile(null);
          setUploadProgress(0);
        }
      );
    } else {
      await saveMessage(chatId, "");
    }
  };

  const saveMessage = async (chatId: string, imageUrl: string) => {
    if (!currentUser || !chatUser) return;
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: newMessage,
        imageUrl,
        senderId: currentUser.uid,
        receiverId: chatUser.uid,
        createdAt: serverTimestamp(),
      });
      setNewMessage("");
    } catch (error) {
      console.error("Error sending message", error);
    }
  };

  if (!chatUser) {
    return (
      <div className="chat-window empty glass-panel">
        <button className="mobile-menu-btn" onClick={onOpenSidebar} style={{ position: 'absolute', top: '15px', left: '15px', background: 'none', border: 'none', cursor: 'pointer' }}>
          <Menu size={24} />
        </button>
        <div className="empty-state">
          <h3>Select a user to start chatting</h3>
          <p>Choose someone from the sidebar to begin a conversation.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-window glass-panel" style={{ position: 'relative' }}>
      <div className="chat-header">
        <button className="mobile-menu-btn" onClick={onOpenSidebar} style={{ background: 'none', border: 'none', cursor: 'pointer', marginRight: '10px' }}>
          <Menu size={24} />
        </button>
        <div className="user-info">
          {chatUser.photoURL && <img src={chatUser.photoURL} alt={chatUser.displayName} className="header-avatar" />}
          <div>
            <h3>{chatUser.displayName}</h3>
            <span className={`status-text ${chatUser.isOnline ? 'online' : 'offline'}`}>
              {chatUser.isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>

      <div className="messages-container">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} isMine={msg.senderId === currentUser?.uid} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        {imageFile && (
          <div className="image-preview">
            <span>{imageFile.name}</span>
            <button className="remove-image" onClick={() => setImageFile(null)}>
              <X size={16} />
            </button>
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div className="progress-bar" style={{ width: `${uploadProgress}%` }}></div>
            )}
          </div>
        )}
        <form onSubmit={handleSendMessage} className="chat-form">
          <label className="attach-button">
            <ImageIcon size={24} />
            <input 
              type="file" 
              accept="image/*" 
              style={{ display: "none" }} 
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setImageFile(e.target.files[0]);
                }
              }}
            />
          </label>
          <input 
            type="text" 
            placeholder="Type a message..." 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />
          <button type="submit" disabled={!newMessage.trim() && !imageFile} className="send-button">
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
};

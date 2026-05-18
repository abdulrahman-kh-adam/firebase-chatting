import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth, rtdb, db } from "../firebase";
import { ref, onDisconnect, set, serverTimestamp as rtdbServerTimestamp } from "firebase/database";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ currentUser: null, loading: true });

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setLoading(false);

      if (user) {
        // Save user data to Firestore
        const userRef = doc(db, "users", user.uid);
        await setDoc(userRef, {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          lastSeen: serverTimestamp()
        }, { merge: true });

        // Presence system using Realtime Database
        const userStatusDatabaseRef = ref(rtdb, `/status/${user.uid}`);
        
        const isOfflineForDatabase = {
          state: 'offline',
          last_changed: rtdbServerTimestamp(),
        };

        const isOnlineForDatabase = {
          state: 'online',
          last_changed: rtdbServerTimestamp(),
        };

        // When I disconnect, update the last time I was seen online
        onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
          set(userStatusDatabaseRef, isOnlineForDatabase);
        });
      }
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { MessageCircle } from "lucide-react";

export const Login = () => {
  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Error signing in with Google", error);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card glass-panel">
        <div className="logo-container">
          <MessageCircle size={48} className="logo-icon" />
        </div>
        <h1>Welcome to ChatApp</h1>
        <p>Connect with your friends anytime, anywhere.</p>
        <button onClick={signInWithGoogle} className="google-signin-btn">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="google-icon" />
          Sign in with Google
        </button>
      </div>
    </div>
  );
};

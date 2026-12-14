import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { api } from "../api";

function GoogleLogin({ onLogin }) {
  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      const res = await api.post("/auth/google", { idToken });
      onLogin(res.data.accessToken, res.data.user);
    } catch (err) {
      console.error("login error:", err.response?.data || err.message);
    }
  };

  return (
    <div className="grid h-dvh place-items-center bg-slate-100 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-indigo-100 text-2xl">
          💬
        </div>
        <h1 className="text-xl font-semibold text-slate-800">Chat App</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">
          Google se login karke chat shuru karo
        </p>
        <button
          onClick={handleLogin}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}

export default GoogleLogin;

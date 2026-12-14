import { useEffect, useRef, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { api } from "./api";
import { socket } from "./socket";
import GoogleLogin from "./page/GoogleLogin";

const Avatar = ({ src, name, size }) =>
  src ? (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      className={`${size} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-600`}
    >
      {name?.[0]?.toUpperCase()}
    </div>
  );

const formatTime = (d) =>
  d
    ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";

function App() {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [menuMsgId, setMenuMsgId] = useState(null);
  const bottomRef = useRef(null);

  // 1) Page khulte hi: pehle se login hai kya?
  useEffect(() => {
    const restoreLogin = async () => {
      try {
        const r = await api.post("/auth/refresh");
        const token = r.data.accessToken;

        const me = await api.get("/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        setAccessToken(token);
        setUser({
          id: me.data._id,
          name: me.data.name,
          email: me.data.email,
          photoURL: me.data.photoURL,
        });
      } catch (err) {
        // login nahi hai, koi baat nahi
      } finally {
        setLoading(false);
      }
    };

    restoreLogin();
  }, []);

  // 2) Token mila to socket connect karo aur events suno
  useEffect(() => {
    if (!accessToken) return;

    socket.auth = { token: accessToken };
    socket.connect();

    socket.on("connect", () => console.log("socket connected:", socket.id));
    socket.on("connect_error", (e) => console.log("socket error:", e.message));

    socket.on("private:message", (msg) => {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
      );
    });

    socket.on("message:deleted", ({ id }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, isDeleted: true, text: "" } : m,
        ),
      );
    });

    return () => {
      socket.off("connect");
      socket.off("connect_error");
      socket.off("private:message");
      socket.off("message:deleted");
      socket.disconnect();
    };
  }, [accessToken]);

  // 3) Users ki list
  useEffect(() => {
    if (!accessToken) return;

    api
      .get("/users", { headers: { Authorization: `Bearer ${accessToken}` } })
      .then((res) => setUsers(res.data))
      .catch((err) => console.error("users error:", err.response?.data));
  }, [accessToken]);

  // 4) Chat history
  useEffect(() => {
    if (!accessToken || !selectedUser) return;

    api
      .get(`/messages/${selectedUser._id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      .then((res) => {
        const history = res.data;
        const ids = new Set(history.map((m) => m.id));
        setMessages((prev) => [
          ...history,
          ...prev.filter((m) => !ids.has(m.id)),
        ]);
      })
      .catch((err) => console.error("history error:", err.response?.data));
  }, [selectedUser?._id, accessToken]);

  // 5) Neeche scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedUser]);

  const handleLogin = (token, loggedInUser) => {
    setAccessToken(token);
    setUser(loggedInUser);
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      await signOut(auth);
    } finally {
      setAccessToken(null);
      setUser(null);
      setUsers([]);
      setSelectedUser(null);
      setMessages([]);
      setMenuMsgId(null);
    }
  };

  const sendMessage = () => {
    if (!text.trim() || !selectedUser) return;
    socket.emit("private:message", { to: selectedUser._id, text });
    setText("");
  };

  const deleteMessage = (id) => {
    if (!window.confirm("Ye message dono taraf se delete ho jayega. Pakka?"))
      return;
    socket.emit("message:delete", { messageId: id });
    setMenuMsgId(null);
  };

  const chatMessages = selectedUser
    ? messages.filter(
        (m) => m.from === selectedUser._id || m.to === selectedUser._id,
      )
    : [];

  if (loading) {
    return (
      <div className="grid h-dvh place-items-center text-slate-500">
        Loading...
      </div>
    );
  }
  if (!user) return <GoogleLogin onLogin={handleLogin} />;

  return (
    <div className="flex h-dvh bg-slate-100">
      {/* LEFT: users list */}
      <aside
        className={`${
          selectedUser ? "hidden md:flex" : "flex"
        } w-full flex-col border-r border-slate-200 bg-white md:w-80`}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 p-4">
          <Avatar src={user.photoURL} name={user.name} size="h-10 w-10" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user.name}
            </p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Logout
          </button>
        </div>

        <p className="px-4 pt-4 pb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          Chats
        </p>

        <div className="flex-1 overflow-y-auto">
          {users.length === 0 && (
            <p className="px-4 text-sm text-slate-400">
              Abhi koi aur user nahi hai
            </p>
          )}
          {users.map((u) => (
            <button
              key={u._id}
              onClick={() => setSelectedUser(u)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 ${
                selectedUser?._id === u._id ? "bg-indigo-50" : ""
              }`}
            >
              <Avatar src={u.photoURL} name={u.name} size="h-10 w-10" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {u.name}
                </p>
                <p className="truncate text-xs text-slate-500">{u.email}</p>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* RIGHT: chat */}
      {selectedUser ? (
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-white p-3">
            <button
              onClick={() => setSelectedUser(null)}
              className="rounded-lg px-2 py-1 text-lg text-slate-600 hover:bg-slate-100 md:hidden"
            >
              ←
            </button>
            <Avatar
              src={selectedUser.photoURL}
              name={selectedUser.name}
              size="h-9 w-9"
            />
            <p className="truncate text-sm font-semibold text-slate-800">
              {selectedUser.name}
            </p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {chatMessages.length === 0 && (
              <p className="pt-8 text-center text-sm text-slate-400">
                Abhi koi message nahi, pehla message bhejo
              </p>
            )}

            {chatMessages.map((m, i) => {
              const mine = m.from === user.id;
              const isOpen = menuMsgId === m.id;

              const bubble = m.isDeleted
                ? "border border-dashed border-slate-300 text-slate-400 italic"
                : mine
                  ? "cursor-pointer bg-indigo-600 text-white rounded-br-md"
                  : "border border-slate-200 bg-white text-slate-800 rounded-bl-md";

              return (
                <div
                  key={m.id || i}
                  className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                >
                  <div
                    onClick={() =>
                      mine && !m.isDeleted && setMenuMsgId(isOpen ? null : m.id)
                    }
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm break-words ${bubble}`}
                  >
                    {m.isDeleted
                      ? "🚫 Ye message delete kar diya gaya"
                      : m.text}
                  </div>

                  <div className="mt-0.5 flex items-center gap-2 px-1 text-[11px] text-slate-400">
                    <span>{formatTime(m.createdAt)}</span>
                    {isOpen && (
                      <button
                        onClick={() => deleteMessage(m.id)}
                        className="font-medium text-red-500 hover:text-red-600"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <div className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
            <input
              type="text"
              placeholder="Message likho..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            />
            <button
              onClick={sendMessage}
              disabled={!text.trim()}
              className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </section>
      ) : (
        <div className="hidden flex-1 items-center justify-center text-slate-400 md:flex">
          Kisi user par tap karo, chat khulegi
        </div>
      )}
    </div>
  );
}

export default App;

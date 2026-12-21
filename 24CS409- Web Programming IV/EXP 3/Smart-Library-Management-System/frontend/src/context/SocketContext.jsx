import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const SocketContext = createContext({ socket: null, connected: false });

function resolveSocketUrl() {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  if (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.startsWith("http")) {
    return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "");
  }
  return "http://localhost:5000";
}

export function SocketProvider({ children }) {
  const { user, role, isAuthenticated, setUnreadCount } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return undefined;
    }

    const client = io(resolveSocketUrl(), {
      transports: ["websocket", "polling"],
      auth: {
        userId: user.id,
        role,
      },
      reconnectionAttempts: 5,
      reconnectionDelay: 2500,
    });

    client.on("connect", () => {
      setConnected(true);
    });

    client.on("disconnect", () => {
      setConnected(false);
    });

    client.on("notification:new", (notification) => {
      setUnreadCount((c) => c + 1);
      if (notification?.title) {
        toast.info(notification.title);
      }
    });

    setSocket(client);

    return () => {
      client.removeAllListeners();
      client.disconnect();
      setConnected(false);
      setSocket(null);
    };
  }, [isAuthenticated, user?.id, role, setUnreadCount, toast]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

// socket.js
import { io } from "socket.io-client";

let socket = null;

export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem("token");
    const playerId = localStorage.getItem("playerId");

    socket = io("ws://65.2.184.124:3015", {
      transports: ["websocket"],
      query: { token, playerId },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    // Logging
    socket.on("connect", () => {
      console.log("✅ Socket connected:", socket.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("⚠️ disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
      console.log("❌ connection error:", err.message);
    });
  }

  return socket;
};

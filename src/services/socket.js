/**
 * services/socket.js — Frontend Socket.IO client
 *
 * Auto-connects when authenticated, auto-disconnects on logout.
 * Provides event subscription hooks for React components.
 */

import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:5000";

let socket = null;
const listeners = new Map(); // event -> Set<callback>

/**
 * Connect to the Socket.IO server with the user's JWT token.
 */
export function connectSocket(token) {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
    timeout: 10000,
  });

  socket.on("connect", () => {
    console.log("[Socket] Connected:", socket.id);
  });

  socket.on("disconnect", (reason) => {
    console.log("[Socket] Disconnected:", reason);
  });

  socket.on("connect_error", (err) => {
    console.warn("[Socket] Connection error:", err.message);
  });

  // Re-attach any existing listeners
  for (const [event, callbacks] of listeners) {
    for (const cb of callbacks) {
      socket.on(event, cb);
    }
  }

  return socket;
}

/**
 * Disconnect from the Socket.IO server.
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Subscribe to a socket event. Returns an unsubscribe function.
 */
export function onSocketEvent(event, callback) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }
  listeners.get(event).add(callback);

  if (socket) {
    socket.on(event, callback);
  }

  // Return unsubscribe function
  return () => {
    listeners.get(event)?.delete(callback);
    if (socket) {
      socket.off(event, callback);
    }
  };
}

/**
 * Emit an event to the server.
 */
export function emitSocket(event, data) {
  if (socket?.connected) {
    socket.emit(event, data);
  }
}

/**
 * Join a conversation room for real-time updates.
 */
export function joinConversation(conversationId) {
  emitSocket("join_conversation", conversationId);
}

/**
 * Leave a conversation room.
 */
export function leaveConversation(conversationId) {
  emitSocket("leave_conversation", conversationId);
}

/**
 * Send typing indicator.
 */
export function sendTyping(conversationId, isTyping) {
  emitSocket("typing", { conversationId, isTyping });
}

/**
 * Get socket connection status.
 */
export function isSocketConnected() {
  return socket?.connected ?? false;
}

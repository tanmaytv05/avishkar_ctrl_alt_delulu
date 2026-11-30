/**
 * Socket.IO event handlers (skeleton – will grow with bidding, chat, notifications).
 */

export const setupSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join a room (e.g., auction room, chat room)
    socket.on('join-room', (roomId) => {
      socket.join(roomId);
      console.log(`  → Socket ${socket.id} joined room: ${roomId}`);
    });

    // Leave a room
    socket.on('leave-room', (roomId) => {
      socket.leave(roomId);
      console.log(`  → Socket ${socket.id} left room: ${roomId}`);
    });

    // Placeholder for bidding events (Module 3)
    // socket.on('place-bid', (data) => { ... });

    // Placeholder for chat events (Module 9)
    // socket.on('send-message', (data) => { ... });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

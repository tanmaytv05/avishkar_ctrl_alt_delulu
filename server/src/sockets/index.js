/**
 * Socket.IO event handlers – auction rooms, user notifications, and chat rooms.
 */

export const setupSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    socket.on('join-room', (roomId) => {
      if (roomId) socket.join(roomId);
    });

    socket.on('leave-room', (roomId) => {
      if (roomId) socket.leave(roomId);
    });

    socket.on('join-auction', (auctionId) => {
      if (auctionId) socket.join(`auction:${auctionId}`);
    });

    socket.on('leave-auction', (auctionId) => {
      if (auctionId) socket.leave(`auction:${auctionId}`);
    });

    socket.on('join-user', (userId) => {
      if (userId) socket.join(`user:${userId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

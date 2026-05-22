const Message = require('../models/Message');
const User    = require('../models/User');

module.exports = (io) => {
  // Map: userId (string) -> socket.id
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    console.log('🔌 Socket connected:', socket.id);

    // ── User online ──────────────────────────────────────────
    socket.on('user:online', async (userId) => {
      const uid = userId.toString();
      onlineUsers.set(uid, socket.id);
      socket.userId = uid;
      try { await User.findByIdAndUpdate(uid, { isOnline: true }); } catch {}
      io.emit('users:online', Array.from(onlineUsers.keys()));
      console.log(`👤 Online: ${uid} (${onlineUsers.size} total)`);
    });

    // ── Chat: kirim pesan ────────────────────────────────────
    socket.on('message:send', async (data) => {
      try {
        const { senderId, receiverId, content, type } = data;

        if (!senderId || !receiverId || !content) {
          return socket.emit('error', { message: 'Data pesan tidak lengkap' });
        }

        // conversationId konsisten: sort kedua ID
        const conversationId = [senderId.toString(), receiverId.toString()].sort().join('_');

        const message = await Message.create({
          conversationId,
          sender:   senderId,
          receiver: receiverId,
          content,
          type: type || 'text',
        });

        await message.populate('sender',   'name avatar');
        await message.populate('receiver', 'name avatar');

        const msgObj = message.toObject();

        // Kirim ke penerima (jika online)
        const receiverSocketId = onlineUsers.get(receiverId.toString());
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('message:receive', msgObj);
          console.log(`📨 Delivered to receiver ${receiverId}`);
        } else {
          console.log(`📭 Receiver ${receiverId} offline — saved to DB`);
        }

        // Konfirmasi ke pengirim (replace optimistic)
        socket.emit('message:sent', msgObj);

      } catch (err) {
        console.error('message:send error:', err);
        socket.emit('error', { message: err.message });
      }
    });

    // ── Typing indicators ────────────────────────────────────
    socket.on('message:typing', ({ senderId, receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId?.toString());
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message:typing', { senderId });
      }
    });

    socket.on('message:stop_typing', ({ senderId, receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId?.toString());
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message:stop_typing', { senderId });
      }
    });

    // ── WebRTC Signaling ─────────────────────────────────────
    socket.on('call:offer', ({ offer, to, from, callType }) => {
      const target = onlineUsers.get(to?.toString());
      if (target) io.to(target).emit('call:offer', { offer, from, callType });
    });

    socket.on('call:answer', ({ answer, to }) => {
      const target = onlineUsers.get(to?.toString());
      if (target) io.to(target).emit('call:answer', { answer });
    });

    socket.on('call:ice-candidate', ({ candidate, to }) => {
      const target = onlineUsers.get(to?.toString());
      if (target) io.to(target).emit('call:ice-candidate', { candidate });
    });

    socket.on('call:end', ({ to }) => {
      const target = onlineUsers.get(to?.toString());
      if (target) io.to(target).emit('call:end');
    });

    socket.on('call:reject', ({ to }) => {
      const target = onlineUsers.get(to?.toString());
      if (target) io.to(target).emit('call:reject');
    });

    // ── Match notification ───────────────────────────────────
    socket.on('match:request', ({ to, from }) => {
      const target = onlineUsers.get(to?.toString());
      if (target) io.to(target).emit('match:new_request', { from });
    });

    // ── Disconnect ───────────────────────────────────────────
    socket.on('disconnect', async () => {
      if (socket.userId) {
        onlineUsers.delete(socket.userId);
        try {
          await User.findByIdAndUpdate(socket.userId, {
            isOnline: false,
            lastSeen: new Date(),
          });
        } catch {}
        io.emit('users:online', Array.from(onlineUsers.keys()));
        console.log(`👋 Offline: ${socket.userId} (${onlineUsers.size} remaining)`);
      }
    });
  });
};

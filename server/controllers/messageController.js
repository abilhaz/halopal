const Message = require('../models/Message');

// GET /messages/:partnerId — riwayat chat dengan partner tertentu
exports.getMessages = async (req, res) => {
  try {
    const { partnerId } = req.params;
    const conversationId = [req.user._id.toString(), partnerId].sort().join('_');

    const messages = await Message.find({ conversationId })
      .populate('sender', 'name avatar')
      .populate('receiver', 'name avatar')
      .sort({ createdAt: 1 });

    // Mark incoming messages as read
    await Message.updateMany(
      { conversationId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({ messages });
  } catch (err) {
    console.error('getMessages error:', err);
    res.status(500).json({ message: err.message });
  }
};

// POST /messages — kirim pesan baru (REST fallback)
exports.sendMessage = async (req, res) => {
  try {
    const { receiverId, content, type } = req.body;
    if (!receiverId || !content) {
      return res.status(400).json({ message: 'receiverId dan content wajib diisi' });
    }
    const conversationId = [req.user._id.toString(), receiverId].sort().join('_');
    const message = await Message.create({
      conversationId,
      sender: req.user._id,
      receiver: receiverId,
      content,
      type: type || 'text',
    });
    await message.populate('sender', 'name avatar');
    await message.populate('receiver', 'name avatar');
    res.status(201).json({ message });
  } catch (err) {
    console.error('sendMessage error:', err);
    res.status(500).json({ message: err.message });
  }
};

// PATCH /messages/:id/read
exports.markRead = async (req, res) => {
  try {
    await Message.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /messages/conversations — daftar semua percakapan user
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user._id.toString();

    // Ambil semua pesan yang melibatkan user ini
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'name avatar isOnline')
      .populate('receiver', 'name avatar isOnline');

    // Kelompokkan per conversationId, ambil pesan terakhir + hitung unread
    const conversationMap = new Map();

    for (const msg of messages) {
      const { sender, receiver } = msg;
      if (!sender || !receiver) continue; // skip jika user sudah dihapus

      const partner = sender._id.toString() === userId ? receiver : sender;
      const convId = msg.conversationId;

      if (!conversationMap.has(convId)) {
        conversationMap.set(convId, {
          partner,
          lastMessage: msg,
          unread: 0,
        });
      }

      // Hitung unread
      if (
        !msg.isRead &&
        msg.receiver._id.toString() === userId
      ) {
        conversationMap.get(convId).unread++;
      }
    }

    const conversations = Array.from(conversationMap.values())
      // Sort by lastMessage terbaru
      .sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));

    res.json({ conversations });
  } catch (err) {
    console.error('getConversations error:', err);
    res.status(500).json({ message: err.message });
  }
};

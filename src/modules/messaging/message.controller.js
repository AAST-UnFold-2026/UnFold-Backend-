const { Conversation, Message } = require('./message.model');
const User = require('../user/models/User');

// ─── Get all conversations for current user ──────────────────────────────────
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.id,
    })
      .populate('participants', 'firstName lastName avatarUrl profileImage role title')
      .populate('admins', 'firstName lastName')
      .populate('lastMessage.sender', 'firstName lastName')
      .sort({ updatedAt: -1 });

    // Add unread count per conversation
    const results = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversationId: conv._id,
          sender: { $ne: req.user.id },
          readBy: { $ne: req.user.id },
        });
        return { ...conv.toObject(), unreadCount };
      })
    );

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Create a new conversation ───────────────────────────────────────────────
exports.createConversation = async (req, res) => {
  try {
    const { type, name, participantIds, projectId } = req.body;

    if (!participantIds || participantIds.length === 0) {
      return res.status(400).json({ error: 'validation', message: 'participantIds required' });
    }

    // Always include self
    const allParticipants = [...new Set([req.user.id, ...participantIds])];

    // For direct chats, check if one already exists
    if (type === 'direct' && allParticipants.length === 2) {
      const existing = await Conversation.findOne({
        type: 'direct',
        participants: { $all: allParticipants, $size: 2 },
      }).populate('participants', 'firstName lastName avatarUrl profileImage role title');

      if (existing) return res.json(existing);
    }

    const conversation = new Conversation({
      type: type || 'direct',
      name: name || '',
      participants: allParticipants,
      admins: [req.user.id],
      projectId: projectId || null,
    });

    await conversation.save();

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'firstName lastName avatarUrl profileImage role title')
      .populate('admins', 'firstName lastName');

    // Notify via Socket.IO if available
    if (req.io) {
      allParticipants.forEach((pid) => {
        req.io.to(`user_${pid}`).emit('conversation_created', populated);
      });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Get messages for a conversation (paginated) ─────────────────────────────
exports.getMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Verify user is a participant
    const conv = await Conversation.findById(id);
    if (!conv) return res.status(404).json({ error: 'not_found' });
    if (!conv.participants.map(String).includes(String(req.user.id))) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const messages = await Message.find({ conversationId: id })
      .populate('sender', 'firstName lastName avatarUrl profileImage role')
      .populate('replyTo', 'content sender')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Message.countDocuments({ conversationId: id });

    res.json({
      messages: messages.reverse(),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Send a message ──────────────────────────────────────────────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, type, fileUrl, replyTo } = req.body;

    const conv = await Conversation.findById(id);
    if (!conv) return res.status(404).json({ error: 'not_found' });
    if (!conv.participants.map(String).includes(String(req.user.id))) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const message = new Message({
      conversationId: id,
      sender: req.user.id,
      content,
      type: type || 'text',
      fileUrl: fileUrl || null,
      replyTo: replyTo || null,
      readBy: [req.user.id],
    });

    await message.save();

    // Update conversation's lastMessage
    conv.lastMessage = {
      content: content.substring(0, 100),
      sender: req.user.id,
      timestamp: new Date(),
    };
    await conv.save();

    const populated = await Message.findById(message._id)
      .populate('sender', 'firstName lastName avatarUrl profileImage role')
      .populate('replyTo', 'content sender');

    // Broadcast via Socket.IO
    if (req.io) {
      req.io.to(`conv_${id}`).emit('new_message', populated);

      // Also notify all participants about the conversation update
      conv.participants.forEach((pid) => {
        if (String(pid) !== String(req.user.id)) {
          req.io.to(`user_${pid}`).emit('conversation_updated', {
            conversationId: id,
            lastMessage: conv.lastMessage,
          });
        }
      });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Mark messages as read ───────────────────────────────────────────────────
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    await Message.updateMany(
      {
        conversationId: id,
        sender: { $ne: req.user.id },
        readBy: { $ne: req.user.id },
      },
      { $addToSet: { readBy: req.user.id } }
    );

    // Notify via Socket.IO
    if (req.io) {
      req.io.to(`conv_${id}`).emit('messages_read', {
        conversationId: id,
        userId: req.user.id,
      });
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Update conversation (group name, add/remove members) ────────────────────
exports.updateConversation = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, addParticipants, removeParticipants } = req.body;

    const conv = await Conversation.findById(id);
    if (!conv) return res.status(404).json({ error: 'not_found' });

    // Only admins can modify group chats
    if (conv.type === 'group' && !conv.admins.map(String).includes(String(req.user.id))) {
      return res.status(403).json({ error: 'forbidden', message: 'Only admins can modify this group' });
    }

    if (name) conv.name = name;
    if (addParticipants) {
      conv.participants = [...new Set([...conv.participants.map(String), ...addParticipants])];
    }
    if (removeParticipants) {
      conv.participants = conv.participants.filter(
        (p) => !removeParticipants.includes(String(p))
      );
    }

    await conv.save();

    const populated = await Conversation.findById(id)
      .populate('participants', 'firstName lastName avatarUrl profileImage role title')
      .populate('admins', 'firstName lastName');

    // Notify via Socket.IO
    if (req.io) {
      conv.participants.forEach((pid) => {
        req.io.to(`user_${pid}`).emit('conversation_updated_details', populated);
      });
    }

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

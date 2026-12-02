import express from "express";
import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { auth, requireTeam } from "../middleware/auth.js";

const router = express.Router();
router.use(auth, requireTeam);

const populate = (query) =>
  query.populate("sender", "name role avatar").populate("recipient", "name role avatar");

router.get("/group/:channel", async (req, res) => {
  try {
    if (!req.user?.team?._id) return res.status(403).json({ success: false, message: "User is not assigned to a team" });
    const channel = String(req.params.channel || "general").trim().toLowerCase();
    const messages = await populate(
      Message.find({ team: req.user.team._id, type: "group", channel }).sort({ createdAt: 1 }).limit(300)
    ).lean();
    res.json({ success: true, messages });
  } catch (error) {
    console.error("Group chat error:", error);
    res.status(500).json({ success: false, message: "Failed to load group messages" });
  }
});

router.get("/dm/:userId", async (req, res) => {
  try {
    const me = req.user._id;
    const peer = await User.findOne({ _id: req.params.userId, team: req.user.team._id }).select("_id name email role avatar").lean();
    if (!peer) return res.status(404).json({ success: false, message: "Team member not found" });

    const messages = await populate(
      Message.find({
        team: req.user.team._id,
        type: "direct",
        $or: [
          { sender: me, recipient: peer._id },
          { sender: peer._id, recipient: me },
        ],
      }).sort({ createdAt: 1 }).limit(300)
    ).lean();
    res.json({ success: true, messages, peer });
  } catch (error) {
    console.error("Direct chat error:", error);
    res.status(500).json({ success: false, message: "Failed to load private messages" });
  }
});

// Delete one or multiple selected messages (own messages, or any in team for leader/manager).
router.delete("/messages", async (req, res) => {
  try {
    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : req.body?.id ? [req.body.id] : [];
    const ids = [...new Set(rawIds.map(String))].filter((id) => mongoose.isValidObjectId(id)).slice(0, 50);
    if (!ids.length) return res.status(400).json({ success: false, message: "Select at least one valid message." });

    const teamId = req.user.team._id;
    const isAdmin = ["leader", "manager"].includes(req.user.role);
    const filter = {
      _id: { $in: ids },
      team: teamId,
      ...(isAdmin ? {} : { sender: req.user._id }),
    };

    const targets = await Message.find(filter).select("_id").lean();
    const deletedIds = targets.map((m) => String(m._id));
    if (!deletedIds.length) {
      return res.status(403).json({ success: false, message: "No authorized messages to delete." });
    }

    await Message.deleteMany({ _id: { $in: deletedIds }, team: teamId });
    req.app.get("io")?.to(`team:${teamId}`).emit("message:deleted", { ids: deletedIds });
    res.json({ success: true, deletedIds });
  } catch (error) {
    console.error("Delete chat messages error:", error);
    res.status(500).json({ success: false, message: "Failed to delete messages." });
  }
});

// Forward one or multiple selected messages to a group channel or teammate DM.
router.post("/forward", async (req, res) => {
  try {
    const rawIds = Array.isArray(req.body?.messageIds) ? req.body.messageIds : [];
    const ids = [...new Set(rawIds.map(String))].filter((id) => mongoose.isValidObjectId(id)).slice(0, 25);
    if (!ids.length) return res.status(400).json({ success: false, message: "Select at least one message to forward." });

    const teamId = req.user.team._id;
    const targetType = req.body?.targetType === "direct" ? "direct" : "group";
    let recipient = null;
    let channel = "";
    let room = "";

    if (targetType === "direct") {
      const peerId = String(req.body?.targetPeerId || "");
      if (!mongoose.isValidObjectId(peerId)) {
        return res.status(400).json({ success: false, message: "Valid recipient is required." });
      }
      recipient = await User.findOne({ _id: peerId, team: teamId }).select("_id name role avatar");
      if (!recipient) return res.status(404).json({ success: false, message: "Recipient is not a team member." });
      const pair = [String(req.user._id), String(recipient._id)].sort();
      room = `team:${teamId}:dm:${pair[0]}:${pair[1]}`;
    } else {
      channel = String(req.body?.targetChannel || "general").trim().toLowerCase();
      room = `team:${teamId}:group:${channel}`;
    }

    const sourceMessages = await Message.find({ _id: { $in: ids }, team: teamId })
      .sort({ createdAt: 1 })
      .populate("sender", "name")
      .lean();
    if (!sourceMessages.length) {
      return res.status(404).json({ success: false, message: "Source messages not found." });
    }

    const created = [];
    for (const src of sourceMessages) {
      const prefix = src.sender?.name ? `↪ *Forwarded from ${src.sender.name}:*\n` : "↪ *Forwarded:*\n";
      const text = `${prefix}${String(src.text || "").slice(0, 3800)}`.slice(0, 4000);
      const doc = await Message.create({
        team: teamId,
        type: targetType,
        channel,
        sender: req.user._id,
        recipient: recipient?._id || null,
        text,
      });
      const populated = await doc.populate([
        { path: "sender", select: "name role avatar" },
        { path: "recipient", select: "name role avatar" },
      ]);
      created.push(populated);
      req.app.get("io")?.to(room).emit("message:new", populated);
    }

    res.status(201).json({ success: true, forwarded: created });
  } catch (error) {
    console.error("Forward chat messages error:", error);
    res.status(500).json({ success: false, message: "Failed to forward messages." });
  }
});

// Backward-compatible group endpoint.
router.get("/:channel", async (req, res) => {
  try {
    const channel = String(req.params.channel || "general").trim().toLowerCase();
    const messages = await populate(
      Message.find({ team: req.user.team._id, type: "group", channel })
        .sort({ createdAt: 1 }).limit(300)
    );
    res.json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load messages" });
  }
});

export default router;

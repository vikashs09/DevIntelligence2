import RichText from "../components/RichText";
import AILoader from "../components/AILoader";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowDown, CheckSquare, Code2, Forward, Hash, MoreHorizontal, Reply, Send, Trash2, UserRound, UsersRound, Wifi, WifiOff,
  Sparkles, Search, Smile, MessageCircle, Copy, Check, X
} from "lucide-react";
import { io } from "socket.io-client";
import { api, API_URL, getToken } from "../services/api";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  API_URL.replace(/\/api\/?$/, "") ||
  "http://localhost:5000";

const GROUPS = [
  { id: "general", name: "general", description: "Team-wide conversation" },
  { id: "development", name: "development", description: "Development discussion" },
  { id: "announcements", name: "announcements", description: "Team announcements" },
];

function roomKey(type, channel, peerId) {
  return type === "direct" ? `dm:${peerId || ""}` : `group:${channel || "general"}`;
}

export default function Chat({ user }) {
  const [dirTab, setDirTab] = useState("all"); // "all" | "groups" | "contacts"
  const [mobileView, setMobileView] = useState("list"); // "list" | "thread"
  const [mode, setMode] = useState("group");
  const [channel, setChannel] = useState("general");
  const [members, setMembers] = useState([]);
  const [peer, setPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [lastByRoom, setLastByRoom] = useState({});
  const [text, setText] = useState("");
  const [mentionQuery, setMentionQuery] = useState("");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [threadInsight, setThreadInsight] = useState("");
  const [threadBusy, setThreadBusy] = useState(false);
  const [insightKind, setInsightKind] = useState("summary");
  const [chatSearch, setChatSearch] = useState("");
  const [conversationSearch, setConversationSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [copied, setCopied] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [reactions, setReactions] = useState({});
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [forwardModalOpen, setForwardModalOpen] = useState(false);
  const [forwardIds, setForwardIds] = useState([]);
  const [forwardSearch, setForwardSearch] = useState("");
  const [forwarding, setForwarding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionNotice, setActionNotice] = useState("");
  const [openActionsId, setOpenActionsId] = useState(null);

  const socketRef = useRef(null);
  const activeRoomRef = useRef({ type: "group", channel: "general", peerId: null });
  const draftsRef = useRef({});
  const messagesBoxRef = useRef(null);
  const endRef = useRef(null);

  const currentKey = roomKey(mode, channel, peer?._id);

  const visibleMessages = useMemo(
    () => messages.filter((m) => String(m.text || m.content || "").toLowerCase().includes(chatSearch.toLowerCase())),
    [messages, chatSearch]
  );

  const activeTitle = mode === "group" ? `# ${channel}` : peer ? peer.name : "Direct message";

  const filteredMembers = useMemo(() => {
    if (!mentionQuery) return [];
    const q = mentionQuery.toLowerCase();
    return members.filter((m) => m._id !== user.id && m.name.toLowerCase().includes(q)).slice(0, 6);
  }, [mentionQuery, members, user.id]);

  const teammates = useMemo(
    () => members.filter((m) => m._id !== user.id && m.name?.toLowerCase().includes(conversationSearch.toLowerCase())),
    [members, user.id, conversationSearch]
  );

  const filteredGroups = useMemo(
    () => GROUPS.filter((g) => g.name.toLowerCase().includes(conversationSearch.toLowerCase())),
    [conversationSearch]
  );

  useEffect(() => {
    api.get("/team/members").then((r) => setMembers(r.data.members || [])).catch(() => {});
  }, []);

  // Load REST history on conversation change and restore any saved draft.
  useEffect(() => {
    let cancelled = false;
    const key = roomKey(mode, channel, peer?._id);
    const endpoint = mode === "group" ? `/chat/group/${channel}` : peer?._id ? `/chat/dm/${peer._id}` : null;

    setChatSearch("");
    setThreadInsight("");
    setSelectMode(false);
    setSelectedIds([]);
    setOpenActionsId(null);
    setMentionQuery("");
    setShowEmoji(false);
    setText(draftsRef.current[key] || "");

    if (!endpoint) {
      setMessages([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setMessages([]);

    api
      .get(endpoint)
      .then((r) => {
        if (cancelled) return;
        const history = r.data.messages || [];
        setMessages((current) => {
          const ids = new Set(history.map((m) => String(m._id)));
          return [...history, ...current.filter((m) => !ids.has(String(m._id)))];
        });
        if (history.length > 0) {
          const last = history[history.length - 1];
          setLastByRoom((prev) => ({ ...prev, [key]: last }));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || "Unable to load messages.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, channel, peer?._id]);

  // Persistent Socket.IO connection per signed-in user.
  useEffect(() => {
    let mounted = true;
    const token = getToken();
    if (!token) {
      setError("Session expired. Please log in again.");
      setConnected(false);
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 800,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (!mounted) return;
      setConnected(true);
      setError("");
      socket.emit("join-room", activeRoomRef.current);
    });

    socket.on("message:new", (message) => {
      if (!mounted || !message) return;
      const msgKey =
        message.type === "group"
          ? roomKey("group", message.channel, null)
          : roomKey(
              "direct",
              null,
              String(message.sender?._id || message.sender) === String(user.id)
                ? message.recipient?._id || message.recipient
                : message.sender?._id || message.sender
            );

      setLastByRoom((prev) => ({ ...prev, [msgKey]: message }));

      const room = activeRoomRef.current;
      const matches =
        room.type === "group"
          ? message.type === "group" && message.channel === room.channel
          : message.type === "direct" &&
            room.peerId &&
            [String(message.sender?._id || message.sender), String(message.recipient?._id || message.recipient)].includes(String(room.peerId)) &&
            [String(message.sender?._id || message.sender), String(message.recipient?._id || message.recipient)].includes(String(user.id));

      if (matches) {
        setMessages((current) =>
          current.some((m) => String(m._id) === String(message._id)) ? current : [...current, message]
        );
      }
    });

    socket.on("message:deleted", ({ ids = [] } = {}) => {
      if (!mounted || !Array.isArray(ids) || !ids.length) return;
      const idSet = new Set(ids.map(String));
      setMessages((current) => current.filter((m) => !idSet.has(String(m._id))));
      setSelectedIds((prev) => prev.filter((id) => !idSet.has(String(id))));
    });

    socket.on("connect_error", (err) => {
      if (!mounted) return;
      setConnected(false);
      setError(
        err.message === "Unauthorized"
          ? "Session expired. Please log in again."
          : "Real-time chat unavailable. Check the backend connection."
      );
    });

    socket.on("disconnect", () => {
      if (mounted) setConnected(false);
    });

    return () => {
      mounted = false;
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [user.id]);

  useEffect(() => {
    const next = { type: mode, channel, peerId: peer?._id || null };
    const previous = activeRoomRef.current;
    activeRoomRef.current = next;
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("leave-room", previous);
    if (mode === "group" || next.peerId) socket.emit("join-room", next);
  }, [mode, channel, peer?._id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function selectGroup(id) {
    draftsRef.current[currentKey] = text;
    setMode("group");
    setChannel(id);
    setPeer(null);
    setMobileView("thread");
  }

  function selectPeer(member) {
    draftsRef.current[currentKey] = text;
    setMode("direct");
    setPeer(member);
    setMobileView("thread");
  }

  function chooseMention(member) {
    const match = text.match(/(^|\s)@([^\s]*)$/);
    if (!match) return;
    const next = text.slice(0, match.index + match[1].length) + `@${member.name} `;
    setText(next);
    draftsRef.current[currentKey] = next;
    setMentionQuery("");
  }

  function handleTextChange(e) {
    const value = e.target.value;
    setText(value);
    draftsRef.current[currentKey] = value;
    const match = value.match(/(^|\s)@([^\s]*)$/);
    setMentionQuery(match ? match[2] : "");
  }

  async function summarizeThread(kind = "summary") {
    const snippet = messages
      .slice(-18)
      .map((m) => `${m.sender?.name || "Member"}: ${String(m.text || m.content || "").slice(0, 200)}`)
      .join("\n")
      .slice(0, 3000);
    if (!snippet.trim()) return;
    setThreadBusy(true);
    setThreadInsight("");
    setInsightKind(kind);
    try {
      const question =
        kind === "reply"
          ? "Draft a concise, professional reply to this conversation. Clearly distinguish suggestions from commitments."
          : "Summarize key decisions, blockers, owners and next actions from this chat thread. Do not invent missing owners.";
      const r = await api.post("/ai/chat", { question: `${question}\n\nChat excerpt:\n${snippet}`, conversation: [] });
      if (!r.data?.success) throw new Error(r.data?.message || "AI unavailable");
      setThreadInsight(r.data.answer || "No summary available");
    } catch (e) {
      setError(e.response?.data?.message || e.message || "Thread analysis failed");
    } finally {
      setThreadBusy(false);
    }
  }

  async function copyMessage(message) {
    try {
      await navigator.clipboard.writeText(message.text || message.content || "");
      setCopied(String(message._id));
      window.setTimeout(() => setCopied(""), 1300);
    } catch {
      setError("Clipboard access not available.");
    }
  }

  function toggleReaction(msgId, emoji) {
    const key = String(msgId);
    setReactions((prev) => {
      const current = prev[key] || {};
      const entry = current[emoji] || { count: 0, mine: false };
      const nextEntry = entry.mine
        ? { count: Math.max(0, entry.count - 1), mine: false }
        : { count: entry.count + 1, mine: true };
      return { ...prev, [key]: { ...current, [emoji]: nextEntry } };
    });
  }

  function handleMessagesScroll(e) {
    const el = e.currentTarget;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  }

  function showNotice(msg) {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice(""), 2400);
  }

  function canDeleteMessage(m) {
    return String(m?.sender?._id || m?.sender) === String(user.id) || ["leader", "manager"].includes(user.role);
  }

  const selectedCanDelete =
    selectedIds.length > 0 &&
    selectedIds.every((id) => {
      const msg = messages.find((m) => String(m._id) === id);
      return msg && canDeleteMessage(msg);
    });

  function toggleSelectMessage(id) {
    if (!id) return;
    const key = String(id);
    setSelectedIds((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  }

  function clearSelection() {
    setSelectMode(false);
    setSelectedIds([]);
    setOpenActionsId(null);
  }

  async function copySelected() {
    const selectedText = messages
      .filter((m) => selectedIds.includes(String(m._id)))
      .map((m) => `${m.sender?.name || "Member"}: ${m.text || m.content || ""}`)
      .join("\n\n");
    if (!selectedText) return;
    try {
      await navigator.clipboard.writeText(selectedText);
      showNotice(`Copied ${selectedIds.length} message${selectedIds.length > 1 ? "s" : ""}`);
      clearSelection();
    } catch {
      setError("Clipboard access not available.");
    }
  }

  async function deleteMessages(ids) {
    const cleanIds = (ids || []).map(String).filter(Boolean);
    if (!cleanIds.length || deleting) return;
    setDeleting(true);
    setError("");
    try {
      const { data } = await api.delete("/chat/messages", { data: { ids: cleanIds } });
      const deletedSet = new Set((data?.deletedIds || cleanIds).map(String));
      setMessages((current) => current.filter((m) => !deletedSet.has(String(m._id))));
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(String(id))));
      if (selectMode) setSelectMode(false);
      showNotice(`Deleted ${deletedSet.size} message${deletedSet.size > 1 ? "s" : ""}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete selected message(s).");
    } finally {
      setDeleting(false);
    }
  }

  function openForwardModal(ids) {
    const cleanIds = (ids || []).map(String).filter(Boolean);
    if (!cleanIds.length) return;
    setForwardIds(cleanIds);
    setForwardSearch("");
    setForwardModalOpen(true);
  }

  async function forwardMessages({ targetType, targetChannel, targetPeerId, targetLabel }) {
    if (!forwardIds.length || forwarding) return;
    setForwarding(true);
    setError("");
    try {
      await api.post("/chat/forward", {
        messageIds: forwardIds,
        targetType,
        targetChannel,
        targetPeerId,
      });
      setForwardModalOpen(false);
      setForwardIds([]);
      clearSelection();
      showNotice(`Forwarded to ${targetLabel}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not forward message(s).");
    } finally {
      setForwarding(false);
    }
  }

  function send(e) {
    e.preventDefault();
    const rawClean = text.trim();
    const sentRoom = activeRoomRef.current;
    const sentKey = roomKey(sentRoom.type, sentRoom.channel, sentRoom.peerId);
    if (!rawClean || !connected || sending) return;

    const quotePrefix = replyTo
      ? `> **@${replyTo.sender?.name || "Member"}**: ${String(replyTo.text || "").slice(0, 90).replace(/\n/g, " ")}\n\n`
      : "";
    const clean = `${quotePrefix}${rawClean}`.slice(0, 4000);

    const mentions = members
      .filter((m) => new RegExp(`@${escapeRegExp(m.name)}\\b`, "i").test(clean))
      .map((m) => m._id);

    setSending(true);
    setError("");

    socketRef.current?.timeout(10000).emit(
      "send-message",
      { type: mode, channel, peerId: peer?._id, text: clean, mentions },
      (err, response) => {
        setSending(false);
        if (err) {
          setError("Message acknowledgement timed out. Check the conversation before retrying.");
          return;
        }
        if (!response?.success) {
          setError(response?.message || "Message failed.");
          return;
        }
        draftsRef.current[sentKey] = "";
        setReplyTo(null);
        if (roomKey(activeRoomRef.current.type, activeRoomRef.current.channel, activeRoomRef.current.peerId) !== sentKey) return;
        setText((current) => (current.trim() === rawClean ? "" : current));
        setMentionQuery("");
        setShowEmoji(false);
      }
    );
  }

  return (
    <div className="page chat-page">
      <div className="page-title">
        <div>
          <span className="eyebrow">REAL-TIME COLLABORATION</span>
          <h1>Team conversations</h1>
          <p>Channels and direct messages connected to your engineering workspace.</p>
        </div>
        <div className={`live-pill ${connected ? "online" : "offline"}`}>
          {connected ? <Wifi size={15} /> : <WifiOff size={15} />}
          {connected ? "Connected" : "Offline"}
        </div>
      </div>

      <div className="chat-ai-tools">
        <button onClick={() => summarizeThread("summary")} disabled={threadBusy || !messages.length}>
          <Sparkles size={15} /> Summarize thread
        </button>
        <button onClick={() => summarizeThread("reply")} disabled={threadBusy || !messages.length}>
          <MessageCircle size={15} /> Smart reply
        </button>
      {threadBusy && <AILoader label="Analyzing conversation thread…" compact />}
      </div>

      {threadInsight && (
        <section className="context-ai-result" aria-live="polite">
          <div className="context-ai-head">
            <strong>AI conversation insight</strong>
            <button onClick={() => setThreadInsight("")} aria-label="Close thread insight">×</button>
          </div>
          <div className="upgrade-result"><RichText text={threadInsight} /></div>
          <div className="chat-insight-actions">
            {insightKind === "reply" && (
              <button onClick={() => { setText(threadInsight); draftsRef.current[currentKey] = threadInsight; setThreadInsight(""); }}>
                Use as draft
              </button>
            )}
            <button onClick={() => navigator.clipboard?.writeText(threadInsight).catch(() => setError("Cannot copy insight"))}>
              Copy text
            </button>
          </div>
        </section>
      )}

      <div className={`chat-layout ${mobileView === "thread" ? "mobile-thread" : "mobile-list"}`}>
        {/* Left: Conversation Directory */}
        <aside className="chat-directory" aria-label="Conversations">
          <div className="chat-dir-head">
            <h2>Messages</h2>
            <small>{members.length} teammates</small>
          </div>

          <label className="chat-dir-search">
            <Search size={15} />
            <input
              value={conversationSearch}
              onChange={(e) => setConversationSearch(e.target.value)}
              placeholder="Search people & channels"
              aria-label="Search conversations"
            />
          </label>

          <div className="chat-dir-tabs" role="tablist" aria-label="Conversation filter">
            <button type="button" role="tab" aria-selected={dirTab === "all"} className={dirTab === "all" ? "active" : ""} onClick={() => setDirTab("all")}>All Chats</button>
            <button type="button" role="tab" aria-selected={dirTab === "groups"} className={dirTab === "groups" ? "active" : ""} onClick={() => setDirTab("groups")}>Groups</button>
            <button type="button" role="tab" aria-selected={dirTab === "contacts"} className={dirTab === "contacts" ? "active" : ""} onClick={() => setDirTab("contacts")}>Contacts</button>
          </div>

          <div className="chat-dir-list">
            {(dirTab === "all" || dirTab === "groups") &&
              filteredGroups.map((item) => {
                const key = roomKey("group", item.id, null);
                const last = lastByRoom[key];
                const isActive = mode === "group" && channel === item.id;
                return (
                  <button key={item.id} className={`chat-dir-item ${isActive ? "active" : ""}`} onClick={() => selectGroup(item.id)}>
                    <div className="chat-avatar-circle group"><Hash size={18} /></div>
                    <div className="chat-dir-meta">
                      <div className="chat-dir-top">
                        <strong>#{item.name}</strong>
                        {last?.createdAt && <time>{formatShortTime(last.createdAt)}</time>}
                      </div>
                      <span className="chat-dir-preview">{last ? `${last.sender?.name || "Member"}: ${last.text}` : item.description}</span>
                    </div>
                  </button>
                );
              })}

            {(dirTab === "all" || dirTab === "contacts") &&
              teammates.map((member) => {
                const key = roomKey("direct", null, member._id);
                const last = lastByRoom[key];
                const isActive = mode === "direct" && peer?._id === member._id;
                return (
                  <button key={member._id} className={`chat-dir-item ${isActive ? "active" : ""}`} onClick={() => selectPeer(member)}>
                    <div className="chat-avatar-circle">
                      {member.avatar ? <img src={member.avatar} alt="" /> : member.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="chat-dir-meta">
                      <div className="chat-dir-top">
                        <strong>{member.name}</strong>
                        {last?.createdAt && <time>{formatShortTime(last.createdAt)}</time>}
                      </div>
                      <span className="chat-dir-preview">{last ? last.text : String(member.role || "member").replace("_", " ")}</span>
                    </div>
                  </button>
                );
              })}

            {dirTab !== "groups" && !teammates.length && (
              <div className="empty mini">No matching teammates found.</div>
            )}
          </div>
        </aside>

        {/* Right: Active Conversation Stage */}
        <section className="chat-stage" aria-label="Active conversation">
          <div className="chat-stage-head">
            <div className="chat-stage-peer">
              <button type="button" className="chat-mobile-back" onClick={() => setMobileView("list")} aria-label="Back to conversations">
                <ArrowLeft size={17} />
              </button>
              <div className={`chat-avatar-circle ${mode === "group" ? "group" : ""}`}>
                {mode === "group" ? <Hash size={18} /> : peer?.avatar ? <img src={peer.avatar} alt="" /> : peer?.name?.[0]?.toUpperCase() || "?"}
              </div>
              <div style={{ minWidth: 0 }}>
                <h3>{mode === "group" ? `# ${channel}` : peer?.name || "Direct message"}</h3>
                <small>{mode === "group" ? GROUPS.find((g) => g.id === channel)?.description : peer?.email || "Select a team member"}</small>
              </div>
            </div>

            <div className="chat-stage-actions">
              <button
                type="button"
                className={`chat-stage-btn ${selectMode ? "active" : ""}`}
                title="Select messages to forward, copy, or delete"
                aria-label="Select messages"
                onClick={() => {
                  if (selectMode) {
                    clearSelection();
                  } else {
                    setSelectMode(true);
                  }
                }}
              >
                <CheckSquare size={14} /> {selectMode ? "Done" : "Select"}
              </button>
              <button
                type="button"
                className="chat-stage-btn"
                title="Search this conversation"
                aria-label="Search conversation"
                onClick={() => { setShowSearch((v) => !v); setChatSearch(""); }}
              >
                <Search size={14} /> Search
              </button>
              <span className="chat-stage-btn" style={{ cursor: "default" }}>
                {mode === "group" ? <><UsersRound size={13} /> Group</> : <><UserRound size={13} /> Direct</>}
              </span>
            </div>
          </div>

          {showSearch && (
            <label className="chat-search-bar">
              <Search size={16} />
              <input autoFocus value={chatSearch} placeholder="Find messages in this conversation" onChange={(e) => setChatSearch(e.target.value)} />
              <span>{visibleMessages.length} results</span>
            </label>
          )}
          {selectMode && (
            <div className="chat-selection-bar">
              <div className="chat-selection-info">
                <strong>{selectedIds.length}</strong>
                <span>selected</span>
                {visibleMessages.length > 0 && (
                  <button
                    type="button"
                    className="chat-sel-link"
                    onClick={() => {
                      const allIds = visibleMessages.map((m) => String(m._id)).filter(Boolean);
                      setSelectedIds(selectedIds.length === allIds.length ? [] : allIds);
                    }}
                  >
                    {selectedIds.length === visibleMessages.filter((m) => m._id).length ? "Clear all" : "Select all"}
                  </button>
                )}
              </div>
              <div className="chat-selection-actions">
                <button
                  type="button"
                  className="chat-sel-btn"
                  disabled={!selectedIds.length || forwarding}
                  onClick={() => openForwardModal(selectedIds)}
                >
                  <Forward size={13} /> Forward
                </button>
                <button
                  type="button"
                  className="chat-sel-btn"
                  disabled={!selectedIds.length}
                  onClick={copySelected}
                >
                  <Copy size={13} /> Copy
                </button>
                <button
                  type="button"
                  className="chat-sel-btn danger"
                  disabled={!selectedCanDelete || deleting}
                  title={selectedCanDelete ? "Delete selected messages" : "You can only delete your own messages"}
                  onClick={() => deleteMessages(selectedIds)}
                >
                  <Trash2 size={13} /> {deleting ? "Deleting…" : "Delete"}
                </button>
                <button type="button" className="chat-sel-btn ghost" onClick={clearSelection} aria-label="Cancel selection">
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
          {actionNotice && <div className="chat-notice">{actionNotice}</div>}
          {error && <div className="chat-error">{error}</div>}

          <div className="chat-stage-messages" ref={messagesBoxRef} onScroll={handleMessagesScroll}>
            {loading ? (
              <div className="chat-empty"><div className="chat-loader" /><p>Loading messages…</p></div>
            ) : messages.length === 0 ? (
              <div className="chat-empty">
                {mode === "group" ? <Hash size={28} /> : <UserRound size={28} />}
                <h3>{activeTitle}</h3>
                <p>Start a conversation with your team.</p>
                <div className="chat-starters">
                  <button type="button" onClick={() => setText("Hey team! What are we working on today?")}>Say hello</button>
                  <button type="button" onClick={() => setText("I have an idea to share: ")}>Share idea</button>
                  <button type="button" onClick={() => setText("Quick project update: ")}>Post update</button>
                </div>
              </div>
            ) : visibleMessages.length ? (
              visibleMessages.map((m, i) => {
                const previous = visibleMessages[i - 1];
                const currentDate = m.createdAt && new Date(m.createdAt).toDateString();
                const previousDate = previous?.createdAt && new Date(previous.createdAt).toDateString();
                const own = String(m.sender?._id || m.sender) === String(user.id);
                const senderName = m.sender?.name || "Unknown";
                const msgId = m._id ? String(m._id) : "";
                const isSelected = Boolean(msgId && selectedIds.includes(msgId));
                const allowDelete = Boolean(msgId && canDeleteMessage(m));

                return (
                  <div key={m._id || i} style={{ display: "flex", flexDirection: "column" }}>
                    {currentDate !== previousDate && (
                      <div className="chat-day-divider">
                        <span>{currentDate === new Date().toDateString() ? "Today" : currentDate || "Conversation"}</span>
                      </div>
                    )}
                    <div
                      className={`chat-bubble-row ${own ? "outgoing" : "incoming"} ${selectMode ? "select-mode" : ""} ${isSelected ? "selected" : ""}`}
                      onClick={() => {
                        if (selectMode && msgId) toggleSelectMessage(msgId);
                      }}
                    >
                      {!own && <span className="chat-bubble-sender">{senderName}</span>}
                      <div className="chat-bubble-wrap">
                        {selectMode && msgId && (
                          <span className={`chat-select-check ${isSelected ? "checked" : ""}`} aria-hidden="true">
                            {isSelected && <Check size={12} />}
                          </span>
                        )}
                        <div className="chat-bubble">
                          <RichText text={m.text || m.content || ""} />
                        </div>
                      </div>
                      {Object.entries(reactions[String(m._id || i)] || {}).some(([, v]) => v.count > 0) && (
                        <div className="chat-reactions-bar">
                          {Object.entries(reactions[String(m._id || i)] || {})
                            .filter(([, v]) => v.count > 0)
                            .map(([emoji, v]) => (
                              <button
                                key={emoji}
                                type="button"
                                className={`chat-reaction-pill ${v.mine ? "reacted" : ""}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleReaction(m._id || i, emoji);
                                }}
                              >
                                {emoji} {v.count}
                              </button>
                            ))}
                        </div>
                      )}
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <time className="chat-bubble-time">
                          {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        </time>
                        {!selectMode && (
                          <div className="chat-msg-actions">
                            <button
                              type="button"
                              className="chat-msg-action-btn"
                              title="Reply"
                              aria-label="Reply to message"
                              onClick={() => {
                                setOpenActionsId(null);
                                setReplyTo(m);
                              }}
                            >
                              <Reply size={12} />
                            </button>
                            {msgId && (
                              <button
                                type="button"
                                className="chat-msg-action-btn"
                                title="Forward message"
                                aria-label="Forward message"
                                onClick={() => {
                                  setOpenActionsId(null);
                                  openForwardModal([msgId]);
                                }}
                              >
                                <Forward size={12} />
                              </button>
                            )}
                            <button
                              type="button"
                              className={`chat-msg-action-btn ${openActionsId === String(m._id || i) ? "active" : ""}`}
                              title="More actions"
                              aria-label="More message actions"
                              aria-expanded={openActionsId === String(m._id || i)}
                              onClick={() =>
                                setOpenActionsId((prev) => (prev === String(m._id || i) ? null : String(m._id || i)))
                              }
                            >
                              <MoreHorizontal size={12} />
                            </button>
                            {openActionsId === String(m._id || i) && (
                              <div className="chat-msg-more-tray" role="menu">
                                <button
                                  type="button"
                                  className="chat-msg-action-btn"
                                  title="Thumbs up"
                                  onClick={() => {
                                    toggleReaction(m._id || i, "👍");
                                    setOpenActionsId(null);
                                  }}
                                >
                                  👍
                                </button>
                                <button
                                  type="button"
                                  className="chat-msg-action-btn"
                                  title="Rocket"
                                  onClick={() => {
                                    toggleReaction(m._id || i, "🚀");
                                    setOpenActionsId(null);
                                  }}
                                >
                                  🚀
                                </button>
                                <button
                                  type="button"
                                  className="chat-msg-action-btn"
                                  title="Copy message"
                                  aria-label="Copy message"
                                  onClick={() => {
                                    copyMessage(m);
                                    setOpenActionsId(null);
                                  }}
                                >
                                  {copied === String(m._id) ? <Check size={12} /> : <Copy size={12} />}
                                </button>
                                {msgId && (
                                  <button
                                    type="button"
                                    className="chat-msg-action-btn"
                                    title="Select message"
                                    aria-label="Select message"
                                    onClick={() => {
                                      setOpenActionsId(null);
                                      setSelectMode(true);
                                      setSelectedIds([msgId]);
                                    }}
                                  >
                                    <CheckSquare size={12} />
                                  </button>
                                )}
                                {allowDelete && (
                                  <button
                                    type="button"
                                    className="chat-msg-action-btn danger"
                                    title="Delete message"
                                    aria-label="Delete message"
                                    disabled={deleting}
                                    onClick={() => {
                                      setOpenActionsId(null);
                                      deleteMessages([msgId]);
                                    }}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="chat-empty">No messages match your search.</div>
            )}
            <div ref={endRef} />
          </div>

          {showScrollBottom && (
            <button
              type="button"
              className="chat-scroll-bottom"
              aria-label="Jump to latest messages"
              onClick={() => endRef.current?.scrollIntoView({ behavior: "smooth" })}
            >
              <ArrowDown size={17} />
            </button>
          )}

          <form className="chat-stage-compose-wrap" onSubmit={send}>
            {replyTo && (
              <div className="chat-reply-banner">
                <span>Replying to <strong>@{replyTo.sender?.name || "Member"}</strong>: {String(replyTo.text || "").slice(0, 70)}</span>
                <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply"><X size={14} /></button>
              </div>
            )}
            <div className="chat-quick-chips">
              <button type="button" onClick={() => setText((t) => `${t}${t ? "\n" : ""}Update: `)}>+ Update</button>
              <button type="button" onClick={() => setText((t) => `${t}${t ? "\n" : ""}Blocker: `)}>? Blocker</button>
              <button type="button" onClick={() => setText((t) => `${t}${t ? "\n" : ""}\`\`\`js\n\n\`\`\``)}><Code2 size={12} /> Code block</button>
            </div>
            {mentionQuery && filteredMembers.length > 0 && (
              <div className="mention-menu">
                {filteredMembers.map((member) => (
                  <button type="button" key={member._id} onClick={() => chooseMention(member)}>
                    <span className="mini-avatar">{member.name[0].toUpperCase()}</span>
                    <span><strong>{member.name}</strong><small>{member.role}</small></span>
                  </button>
                ))}
              </div>
            )}
            {showEmoji && (
              <div className="chat-emoji-picker">
                {["😀", "🎉", "👏", "🔥", "💡", "🚀", "✅", "❤️", "👀", "🙌"].map((emoji) => (
                  <button key={emoji} type="button" onClick={() => { const next = text + emoji; setText(next); draftsRef.current[currentKey] = next; setShowEmoji(false); }}>
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <div className="chat-pill-composer">
              <button type="button" className="chat-composer-icon" aria-label="Insert emoji" title="Insert emoji" onClick={() => setShowEmoji((x) => !x)}>
                <Smile size={19} />
              </button>
              <textarea
                rows={1}
                value={text}
                onChange={handleTextChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent?.isComposing) {
                    e.preventDefault();
                    send(e);
                  }
                }}
                placeholder={connected ? `Type a message to ${activeTitle}…` : "Connecting…"}
                maxLength={4000}
                disabled={!connected || sending || (mode === "direct" && !peer)}
              />
              <button
                type="submit"
                className="chat-send-circle"
                aria-label="Send message"
                disabled={!connected || !text.trim() || sending || (mode === "direct" && !peer)}
              >
                <Send size={17} />
              </button>
            </div>
          </form>
        </section>
      </div>

      {forwardModalOpen && (
        <div className="chat-forward-backdrop" role="dialog" aria-modal="true" aria-label="Forward messages" onClick={() => !forwarding && setForwardModalOpen(false)}>
          <div className="chat-forward-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chat-forward-head">
              <div>
                <h3>Forward {forwardIds.length} message{forwardIds.length > 1 ? "s" : ""}</h3>
                <p>Choose a channel or teammate to forward to</p>
              </div>
              <button type="button" className="chat-sel-btn ghost" onClick={() => !forwarding && setForwardModalOpen(false)} aria-label="Close forward dialog">
                <X size={16} />
              </button>
            </div>
            <label className="chat-dir-search" style={{ marginBottom: 10 }}>
              <Search size={15} />
              <input
                autoFocus
                value={forwardSearch}
                onChange={(e) => setForwardSearch(e.target.value)}
                placeholder="Search channels or teammates..."
              />
            </label>
            <div className="chat-forward-list">
              <div className="chat-forward-group-label">Channels</div>
              {GROUPS.filter((g) => g.name.toLowerCase().includes(forwardSearch.toLowerCase())).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="chat-forward-item"
                  disabled={forwarding}
                  onClick={() => forwardMessages({ targetType: "group", targetChannel: g.id, targetLabel: `#${g.name}` })}
                >
                  <span className="chat-avatar-circle group"><Hash size={15} /></span>
                  <span>
                    <strong>#{g.name}</strong>
                    <small>{g.description}</small>
                  </span>
                  <Forward size={14} className="chat-forward-arrow" />
                </button>
              ))}
              <div className="chat-forward-group-label">Teammates</div>
              {members
                .filter((m) => m._id !== user.id && m.name?.toLowerCase().includes(forwardSearch.toLowerCase()))
                .map((member) => (
                  <button
                    key={member._id}
                    type="button"
                    className="chat-forward-item"
                    disabled={forwarding}
                    onClick={() => forwardMessages({ targetType: "direct", targetPeerId: member._id, targetLabel: member.name })}
                  >
                    <span className="chat-avatar-circle">
                      {member.avatar ? <img src={member.avatar} alt="" /> : member.name?.[0]?.toUpperCase() || "?"}
                    </span>
                    <span>
                      <strong>{member.name}</strong>
                      <small>{member.role}</small>
                    </span>
                    <Forward size={14} className="chat-forward-arrow" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatShortTime(value) {
  try {
    return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

import { useState, useEffect, useRef } from "react";
import { useApp } from "@/context/AppContext";
import { formatChatTime, cn } from "@/lib/utils";
import { Search, Send, Users, ArrowLeft, Trash2, Plus, X } from "lucide-react";

export function ChatPage() {
  const { state, sendMessage, deleteMessage, markConversationRead, getUnreadCount, createConversation } = useApp();
  const [selectedId, setSelectedId] = useState<string>(state.conversations[0]?.id || "");
  const [input, setInput] = useState("");
  const [tab, setTab] = useState<"direct" | "groups">("direct");
  const [showList, setShowList] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatName, setNewChatName] = useState("");
  const [newChatType, setNewChatType] = useState<"dm" | "group">("dm");
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const user = state.currentUser!;

  const conversations = state.conversations.filter((c) => {
    if (!c.participantIds.includes(user.id)) return false;
    return tab === "direct" ? c.type === "dm" : c.type === "group";
  });

  const selected = state.conversations.find((c) => c.id === selectedId);
  const messages = state.messages
    .filter((m) => m.conversationId === selectedId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { if (selectedId) markConversationRead(selectedId); }, [selectedId, markConversationRead]);

  const handleSend = () => { if (!input.trim() || !selectedId) return; sendMessage(selectedId, input.trim()); setInput(""); };
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } };
  const handleDeleteMsg = (msgId: string) => { deleteMessage(msgId); };

  const getSenderName = (id: string) => state.users.find((u) => u.id === id)?.name || "Unknown";
  const getSenderInitial = (id: string) => getSenderName(id).charAt(0);
  const getSenderColor = (id: string) => { const u = state.users.find((usr) => usr.id === id); return u ? ["blue", "emerald", "violet", "amber", "rose", "cyan", "orange", "teal"][u.colorIndex % 8] : "slate"; };
  const selectConv = (id: string) => { setSelectedId(id); setShowList(false); };
  const canDelete = (msg: typeof messages[0]) => msg.senderId === user.id || state.currentUser?.role === "manager";

  const otherUsers = state.users.filter((u) => u.id !== user.id);

  const toggleParticipant = (id: string) => {
    setSelectedParticipants((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]);
  };

  const handleCreateChat = () => {
    if (newChatType === "dm") {
      if (selectedParticipants.length !== 1) return;
      const otherId = selectedParticipants[0];
      const otherUser = state.users.find((u) => u.id === otherId);
      if (!otherUser) return;
      // Check if DM already exists
      const existing = state.conversations.find((c) => c.type === "dm" && c.participantIds.includes(user.id) && c.participantIds.includes(otherId));
      if (existing) { selectConv(existing.id); setShowNewChat(false); setSelectedParticipants([]); return; }
      createConversation(otherUser.name, "dm", [user.id, otherId]);
      setShowNewChat(false);
      setSelectedParticipants([]);
    } else {
      if (!newChatName.trim() || selectedParticipants.length < 1) return;
      createConversation(newChatName.trim(), "group", [user.id, ...selectedParticipants]);
      setShowNewChat(false);
      setNewChatName("");
      setSelectedParticipants([]);
    }
  };

  return (
    <div className="flex h-[calc(100vh-56px)] md:h-[calc(100vh-0px)]">
      {/* Sidebar */}
      <div className={cn("w-full md:w-72 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 absolute md:relative z-10 h-full", !showList && "hidden md:flex")}>
        <div className="p-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-slate-900">Chat</h2>
            <button onClick={() => { setShowNewChat(true); setSelectedParticipants([]); }} className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl tap-target transition-colors shadow-sm" title="New chat">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input type="text" placeholder="Search..." className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 bg-slate-50" />
          </div>
        </div>
        <div className="flex px-4 border-b border-slate-100 flex-shrink-0">
          <button onClick={() => setTab("direct")} className={cn("py-2.5 text-xs font-medium border-b-2 transition-colors", tab === "direct" ? "text-blue-500 border-blue-500" : "text-slate-400 border-transparent")}>Direct</button>
          <button onClick={() => setTab("groups")} className={cn("ml-4 py-2.5 text-xs font-medium border-b-2 transition-colors", tab === "groups" ? "text-blue-500 border-blue-500" : "text-slate-400 border-transparent")}>Groups</button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 && (
            <div className="px-4 py-8 text-center text-xs text-slate-400">No conversations yet.<br />Click + to start one.</div>
          )}
          {conversations.map((conv) => {
            const unread = getUnreadCount(conv.id);
            const lastMsg = state.messages.filter((m) => m.conversationId === conv.id).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
            return (
              <button key={conv.id} onClick={() => selectConv(conv.id)} className={cn("w-full flex items-start gap-3 px-4 py-3 text-left transition-colors", selectedId === conv.id ? "bg-blue-50" : "hover:bg-slate-50")}>
                <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0", conv.type === "group" ? "bg-slate-500" : `bg-${getSenderColor(conv.participantIds.find((p) => p !== user.id) || "")}-500`)}>
                  {conv.type === "group" ? <Users className="w-4 h-4" /> : getSenderInitial(conv.participantIds.find((p) => p !== user.id) || "")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-sm font-semibold text-slate-800 truncate">{conv.name}</span>
                    {lastMsg && <span className="text-[10px] text-slate-400 flex-shrink-0 ml-1">{formatChatTime(lastMsg.timestamp)}</span>}
                  </div>
                  <div className="flex items-center">
                    {lastMsg && <span className="text-xs text-slate-500 truncate">{lastMsg.senderId === user.id ? "You: " : ""}{lastMsg.content}</span>}
                    {unread > 0 && <span className="ml-auto flex-shrink-0 bg-blue-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">{unread}</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chat */}
      <div className={cn("flex-1 flex flex-col bg-slate-50 w-full", showList && "hidden md:flex")}>
        {selected ? (
          <>
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setShowList(true)} className="md:hidden p-1 text-slate-500 tap-target"><ArrowLeft className="w-5 h-5" /></button>
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold", selected.type === "group" ? "bg-slate-500" : `bg-${getSenderColor(selected.participantIds.find((p) => p !== user.id) || "")}-500`)}>
                  {selected.type === "group" ? <Users className="w-4 h-4" /> : getSenderInitial(selected.participantIds.find((p) => p !== user.id) || "")}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{selected.name}</p>
                  <p className="text-[10px] text-slate-400">{selected.type === "group" ? `${selected.participantIds.length} members` : "Direct"}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
              {messages.length === 0 && (
                <div className="flex items-center justify-center h-full text-slate-400 text-sm">No messages yet. Say something!</div>
              )}
              {messages.map((msg, i) => {
                const isMine = msg.senderId === user.id;
                const showSender = !isMine && selected.type === "group";
                const prevMsg = i > 0 ? messages[i - 1] : null;
                const showDate = !prevMsg || new Date(msg.timestamp).toDateString() !== new Date(prevMsg.timestamp).toDateString();

                return (
                  <div key={msg.id}>
                    {showDate && <div className="flex items-center justify-center my-4"><div className="h-px bg-slate-200 flex-1" /><span className="px-3 text-[10px] font-semibold text-slate-400">{formatChatTime(msg.timestamp)}</span><div className="h-px bg-slate-200 flex-1" /></div>}
                    <div className={cn("flex flex-col max-w-[80%] md:max-w-[65%] group", isMine ? "items-end ml-auto" : "items-start")}>
                      {showSender && <span className="text-[10px] font-semibold text-blue-500 mb-0.5 ml-1">{getSenderName(msg.senderId)}</span>}
                      <div className="relative">
                        <div className={cn("px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed", isMine ? "bg-blue-500 text-white rounded-br-md" : "bg-white text-slate-800 border border-slate-200 rounded-bl-md shadow-sm")}>
                          {msg.content}
                        </div>
                        {canDelete(msg) && (
                          <button onClick={() => handleDeleteMsg(msg.id)} className="absolute -top-2 -right-6 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-400 hover:text-red-400">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <span className={cn("text-[10px] text-slate-400 mt-0.5", isMine ? "mr-1" : "ml-1")}>{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="px-4 py-3 bg-white border-t border-slate-200 flex-shrink-0">
              <div className="flex items-end gap-2">
                <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Type a message..." rows={1} className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 resize-none bg-slate-50" style={{ minHeight: "44px", maxHeight: "100px" }} />
                <button onClick={handleSend} disabled={!input.trim()} className={cn("w-11 h-11 rounded-full flex items-center justify-center transition-all tap-target", input.trim() ? "bg-blue-500 text-white hover:bg-blue-600 shadow-sm shadow-blue-500/20" : "bg-slate-200 text-slate-400")}>
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-3">
            <MessageSquareIcon />
            <p className="text-sm">Select a conversation or start a new one</p>
            <button onClick={() => { setShowNewChat(true); setShowList(true); }} className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-colors">
              <Plus className="w-4 h-4" /> New Chat
            </button>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setShowNewChat(false); setSelectedParticipants([]); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 z-10 slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">New Chat</h3>
              <button onClick={() => { setShowNewChat(false); setSelectedParticipants([]); }} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 tap-target">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Type selector */}
            <div className="flex gap-2 mb-4">
              <button onClick={() => { setNewChatType("dm"); setSelectedParticipants([]); }} className={cn("flex-1 py-2 rounded-xl text-sm font-medium transition-colors", newChatType === "dm" ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
                Direct Message
              </button>
              <button onClick={() => { setNewChatType("group"); setSelectedParticipants([]); }} className={cn("flex-1 py-2 rounded-xl text-sm font-medium transition-colors", newChatType === "group" ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
                Group
              </button>
            </div>

            {/* Group name */}
            {newChatType === "group" && (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Group Name</label>
                <input value={newChatName} onChange={(e) => setNewChatName(e.target.value)} placeholder="e.g. Opening Crew" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500" />
              </div>
            )}

            {/* User selection */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                {newChatType === "dm" ? "Select a person" : "Select members"}
              </label>
              <div className="max-h-48 overflow-y-auto space-y-1 border border-slate-100 rounded-xl p-2">
                {otherUsers.map((u) => {
                  const selected = selectedParticipants.includes(u.id);
                  return (
                    <button key={u.id} onClick={() => { if (newChatType === "dm") { setSelectedParticipants(selected ? [] : [u.id]); } else { toggleParticipant(u.id); } }} className={cn("w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors", selected ? "bg-blue-50 border border-blue-200" : "hover:bg-slate-50 border border-transparent")}>
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold", `bg-${getSenderColor(u.id)}-500`)}>
                        {u.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{u.name}</p>
                        <p className="text-[10px] text-slate-400">@{u.username}</p>
                      </div>
                      {selected && <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">&#10003;</div>}
                    </button>
                  );
                })}
                {otherUsers.length === 0 && <p className="text-xs text-slate-400 text-center py-4">No other users yet. Add users in Access Control.</p>}
              </div>
            </div>

            <button onClick={handleCreateChat} disabled={selectedParticipants.length === 0 || (newChatType === "group" && !newChatName.trim())} className={cn("w-full py-2.5 rounded-xl text-sm font-semibold transition-colors", selectedParticipants.length > 0 && (newChatType === "dm" || newChatName.trim()) ? "bg-blue-500 text-white hover:bg-blue-600" : "bg-slate-200 text-slate-400")}>
              {newChatType === "dm" ? "Start Conversation" : "Create Group"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MessageSquareIcon() {
  return (
    <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
    </svg>
  );
}

import { useEffect, useRef, useState } from "react";
import { Bot, Plus, Send, Sparkles, Trash2, Wrench } from "lucide-react";

import { assistantApi } from "../api/assistant";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import { getErrorMessage } from "../lib/errors";

function displayDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function AssistantPage() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const bottomRef = useRef(null);

  async function loadConversations(preferredId = null) {
    setLoading(true);
    try {
      const data = await assistantApi.listConversations();
      setConversations(Array.isArray(data) ? data : []);
      const selected = preferredId && data.some((item) => item.id === preferredId)
        ? preferredId
        : data[0]?.id ?? null;
      setActiveId(selected);
      setError("");
      if (selected) {
        setMessages(await assistantApi.listMessages(selected));
      } else {
        setMessages([]);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not load your conversations."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadConversations(); }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function selectConversation(id) {
    setActiveId(id);
    setError("");
    setLoading(true);
    try {
      setMessages(await assistantApi.listMessages(id));
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not load this conversation."));
    } finally {
      setLoading(false);
    }
  }

  async function createConversation() {
    setError("");
    try {
      const created = await assistantApi.createConversation();
      await loadConversations(created.id);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not create a conversation."));
    }
  }

  async function sendMessage(event) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || !activeId || sending) return;
    setDraft("");
    setSending(true);
    setError("");
    setMessages((current) => [...current, {
      id: `local-${Date.now()}`,
      role: "user",
      content: message,
      createdAt: new Date().toISOString(),
    }]);
    try {
      const assistant = await assistantApi.send(activeId, message);
      setMessages((current) => [...current, assistant]);
      await loadConversations(activeId);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "The assistant could not complete this request."));
    } finally {
      setSending(false);
    }
  }

  async function resolveConfirmation(confirmed) {
    if (!activeId) return;
    setSending(true);
    setError("");
    try {
      const result = await assistantApi.confirm(activeId, confirmed);
      setMessages((current) => [...current, result]);
      setConfirmOpen(false);
      await loadConversations(activeId);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not resolve the confirmation."));
    } finally {
      setSending(false);
    }
  }

  async function deleteConversation(id) {
    try {
      await assistantApi.deleteConversation(id);
      await loadConversations();
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not delete this conversation."));
    }
  }

  const activeConversation = conversations.find((item) => item.id === activeId);

  return (
    <div className="grid min-h-[calc(100vh-8.5rem)] overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="hidden border-r border-line p-3 lg:flex lg:flex-col">
        <Button className="w-full" onClick={createConversation}>
          <Plus className="h-4 w-4" />New conversation
        </Button>
        <div className="mt-3 flex-1 space-y-1 overflow-y-auto">
          {conversations.map((conversation) => (
            <div key={conversation.id}
              className={`group flex items-center rounded-xl ${activeId === conversation.id ? "bg-brand-soft" : "hover:bg-brand-soft/60"}`}>
              <button type="button" onClick={() => selectConversation(conversation.id)}
                className="min-w-0 flex-1 px-3 py-2.5 text-left">
                <span className={`block truncate text-sm ${activeId === conversation.id ? "font-semibold text-brand" : "font-medium text-ink"}`}>
                  {conversation.title}
                </span>
                {conversation.hasPendingConfirmation && (
                  <span className="mt-1 block text-xs text-amber-700">Confirmation pending</span>
                )}
              </button>
              <button type="button" onClick={() => deleteConversation(conversation.id)}
                aria-label={`Delete ${conversation.title}`} className="mr-2 hidden rounded-lg p-2 text-muted hover:text-danger group-hover:block">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <section className="flex min-h-[calc(100vh-8.5rem)] flex-col">
        <div className="flex h-16 items-center justify-between border-b border-line px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-sm font-semibold text-ink">Intelligence Assistant</h1>
              <p className="text-xs text-muted">Connected to your JEEVASYNC data</p>
            </div>
          </div>
          <Button variant="secondary" className="lg:hidden" onClick={createConversation}>
            <Plus className="h-4 w-4" />New
          </Button>
        </div>

        {error && <div className="px-4 pt-3 sm:px-6"><Alert>{error}</Alert></div>}

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {loading && messages.length === 0 ? (
            <div role="status" className="space-y-3">
              {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-canvas" />)}
            </div>
          ) : !activeId ? (
            <EmptyState icon={Bot} title="Start a conversation"
              description="Ask in English, Telugu, Hindi, or a mixed language. JEEVASYNC can read and update your data." />
          ) : messages.length === 0 ? (
            <div className="mx-auto max-w-xl pt-8 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-brand" />
              <h2 className="mt-3 text-lg font-semibold text-ink">How can I help?</h2>
              <p className="mt-2 text-sm text-muted">Try “what do I have tomorrow?” or “na expenses ee month entha”.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {["Give me today's briefing", "Show my pending tasks", "Where did I spend most this month?"].map((prompt) => (
                  <button key={prompt} type="button" onClick={() => setDraft(prompt)}
                    className="rounded-full border border-line bg-canvas px-3 py-2 text-xs text-ink hover:border-brand">
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    message.role === "user"
                      ? "bg-brand text-white"
                      : "border border-line bg-canvas text-ink"
                  }`}>
                    {message.role === "assistant" && message.toolData && (
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-brand">
                        <Wrench className="h-3.5 w-3.5" />Tools executed and verified
                      </div>
                    )}
                    <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                    <p className={`mt-2 text-[11px] ${message.role === "user" ? "text-white/70" : "text-muted"}`}>
                      {displayDate(message.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-line bg-canvas px-4 py-3 text-sm text-muted">
                    <span className="animate-pulse">Checking and analyzing...</span>
                  </div>
                </div>
              )}
              {activeConversation?.hasPendingConfirmation && (
                <div className="flex justify-center">
                  <Button variant="secondary" onClick={() => setConfirmOpen(true)}>Review confirmation</Button>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <form onSubmit={sendMessage} className="border-t border-line p-3 sm:p-4">
          <div className="mx-auto flex max-w-3xl gap-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!activeId || sending}
              placeholder="Ask JEEVASYNC..."
              className="min-w-0 flex-1 rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-brand"
            />
            <Button type="submit" disabled={!activeId || !draft.trim() || sending} aria-label="Send message">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm sensitive action"
        description="This action changes or deletes your JEEVASYNC data. Confirm only if you intend to proceed."
        confirmLabel="Confirm"
        danger
        loading={sending}
        onConfirm={() => resolveConfirmation(true)}
        onCancel={() => resolveConfirmation(false)}
      />
    </div>
  );
}

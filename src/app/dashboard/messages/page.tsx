import Link from "next/link";
import { markConversationReadAction, sendDirectMessageAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, PageHeader } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { getConversation, getMessageDirectory, getMessageThreads } from "@/lib/data";
import { roleLabels } from "@/lib/types";

export const metadata = { title: "Messages" };

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; with?: string }>;
}) {
  const access = await requireAccess();
  const [threads, directory, params] = await Promise.all([
    getMessageThreads(),
    getMessageDirectory(),
    searchParams,
  ]);

  const knownParticipants = new Map<string, (typeof directory)[number]>();
  for (const member of directory) knownParticipants.set(member.id, member);
  for (const thread of threads) knownParticipants.set(thread.participant.id, thread.participant);

  const requestedPartnerId = params.with || "";
  const defaultPartnerId = threads[0]?.participant.id || directory[0]?.id || "";
  const activePartnerId = knownParticipants.has(requestedPartnerId)
    ? requestedPartnerId
    : defaultPartnerId;
  const activePartner = activePartnerId ? knownParticipants.get(activePartnerId) || null : null;
  const activeThread = threads.find((thread) => thread.participant.id === activePartnerId) || null;
  const conversation = activePartnerId ? await getConversation(activePartnerId) : [];

  return (
    <>
      <PageHeader
        eyebrow="Label communication"
        title="Direct messages"
        description="Message approved team members inside the workspace without leaving the artist, release, and hub system."
        actions={<Link className="button" href={activePartnerId ? `/dashboard/messages?with=${activePartnerId}` : "/dashboard/messages"}>Refresh inbox</Link>}
      />
      <MessageBanner error={params.error} notice={params.notice} />
      <div className="messages-layout">
        <aside className="messages-side">
          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Inbox</p>
                <h2>Recent conversations</h2>
              </div>
              <span className="queue-count">{threads.length} threads</span>
            </div>
            {threads.length ? (
              <div className="thread-list">
                {threads.map((thread) => (
                  <Link
                    className={`thread-link ${thread.participant.id === activePartnerId ? "active" : ""}`}
                    href={`/dashboard/messages?with=${thread.participant.id}`}
                    key={thread.participant.id}
                  >
                    <div className="thread-copy">
                      <strong>{thread.participant.full_name}</strong>
                      <small>{roleLabels[thread.participant.role]}</small>
                      <p>{thread.last_message.body}</p>
                    </div>
                    <div className="thread-meta">
                      <small>{formatTimestamp(thread.last_message.created_at)}</small>
                      {thread.unread_count ? <span className="thread-count">{thread.unread_count}</span> : null}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState>No conversations yet.</EmptyState>
            )}
          </section>

          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Directory</p>
                <h2>Approved team members</h2>
              </div>
            </div>
            {directory.length ? (
              <div className="thread-list compact">
                {directory.map((member) => (
                  <Link
                    className={`thread-link compact ${member.id === activePartnerId ? "active" : ""}`}
                    href={`/dashboard/messages?with=${member.id}`}
                    key={member.id}
                  >
                    <div className="thread-copy">
                      <strong>{member.full_name}</strong>
                      <small>{roleLabels[member.role]}</small>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState>Team members appear here after admin approval.</EmptyState>
            )}
          </section>
        </aside>

        <section className="section-block conversation-shell">
          {activePartner ? (
            <>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Conversation</p>
                  <h2>{activePartner.full_name}</h2>
                  <small className="table-subtext">
                    {roleLabels[activePartner.role]} · {activePartner.email}
                  </small>
                </div>
                {activeThread?.unread_count ? (
                  <form action={markConversationReadAction}>
                    <input type="hidden" name="partnerId" value={activePartner.id} />
                    <button className="button compact" type="submit">Mark read</button>
                  </form>
                ) : null}
              </div>

              <div className="conversation-list">
                {conversation.length ? (
                  conversation.map((message) => {
                    const own = message.sender_id === access.userId;
                    return (
                      <article className={`message-bubble ${own ? "own" : "peer"}`} key={message.id}>
                        <div className="message-meta">
                          <strong>{own ? "You" : activePartner.full_name}</strong>
                          <small>{formatTimestamp(message.created_at)}</small>
                        </div>
                        <p>{message.body}</p>
                      </article>
                    );
                  })
                ) : (
                  <EmptyState>No messages here yet. Send the first note.</EmptyState>
                )}
              </div>

              <form action={sendDirectMessageAction} className="message-composer">
                <input type="hidden" name="recipientId" value={activePartner.id} />
                <label className="full">
                  New message
                  <small>Send a direct note to this approved team member.</small>
                  <textarea name="body" rows={5} placeholder={`Message ${activePartner.full_name}...`} required />
                </label>
                <div className="form-actions">
                  <FormSubmit>Send message</FormSubmit>
                </div>
              </form>
            </>
          ) : (
            <EmptyState>Approve a team member, then pick them from the directory to start messaging.</EmptyState>
          )}
        </section>
      </div>
    </>
  );
}

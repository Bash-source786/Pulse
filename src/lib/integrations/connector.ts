import { getPool } from "@/lib/db";
import { exactOutboundContentMatch } from "@/lib/outbound-approval";

export type ApprovedOutboundDraft = {
  id: string;
  ownerId: string;
  provider: string;
  destination: string;
  content: string;
  contentHash: string;
  approvedAt: Date;
  expiresAt: Date;
};

export type ProviderPublishResult = {
  providerObjectId: string;
  providerUrl?: string;
  acceptedAt: string;
};

export interface SocialConnector {
  readonly providerId: string;
  publish(draft: ApprovedOutboundDraft, idempotencyKey: string): Promise<ProviderPublishResult>;
}

const connectors = new Map<string, SocialConnector>();

export function registerSocialConnector(connector: SocialConnector): void {
  if (connectors.has(connector.providerId)) throw new Error("A connector is already registered for this provider.");
  connectors.set(connector.providerId, connector);
}

export function getSocialConnector(providerId: string): SocialConnector | undefined {
  return connectors.get(providerId);
}

export async function loadApprovedOutboundDraft(draftId: string, ownerId: string): Promise<ApprovedOutboundDraft> {
  const result = await getPool().query(
    "select id,owner_id,provider,destination,content,content_hash,approved_hash,approved_at,expires_at,status " +
    "from pulse_private.outbound_drafts where id=$1 and owner_id=$2",
    [draftId, ownerId]
  );
  if (!result.rowCount) throw new Error("Draft not found.");
  const row = result.rows[0];
  if (row.status !== "approved" || !row.approved_at || new Date(row.expires_at).getTime() <= Date.now())
    throw new Error("Draft is not approved or has expired.");
  if (row.approved_hash !== row.content_hash ||
      !exactOutboundContentMatch(String(row.approved_hash), {
        provider: String(row.provider),
        destination: String(row.destination),
        content: String(row.content)
      })) throw new Error("Approved content no longer matches the stored draft.");
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    provider: String(row.provider),
    destination: String(row.destination),
    content: String(row.content),
    contentHash: String(row.content_hash),
    approvedAt: new Date(row.approved_at),
    expiresAt: new Date(row.expires_at)
  };
}

export async function recordOutboundProviderSuccess(
  draft: ApprovedOutboundDraft,
  result: ProviderPublishResult
): Promise<void> {
  if (!result.providerObjectId || !result.acceptedAt) throw new Error("Provider confirmation is incomplete.");
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const updated = await client.query(
      "update pulse_private.outbound_drafts set status='sent',sent_at=now(),result=$2::jsonb " +
      "where id=$1 and owner_id=$3 and status='sending' and approved_hash=content_hash and expires_at>now() returning id",
      [draft.id, JSON.stringify(result), draft.ownerId]
    );
    if (!updated.rowCount) throw new Error("Draft is no longer eligible for execution.");
    await client.query(
      "insert into pulse_private.outbound_draft_events(draft_id,event_type,detail) values($1,'sent',$2::jsonb)",
      [draft.id, JSON.stringify({ providerObjectId: result.providerObjectId, providerUrl: result.providerUrl ?? null })]
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function executeApprovedOutboundDraft(draftId: string, ownerId: string): Promise<ProviderPublishResult> {
  const draft = await loadApprovedOutboundDraft(draftId, ownerId);
  const connector = getSocialConnector(draft.provider);
  if (!connector) throw new Error("This provider does not have a verified publishing adapter configured.");
  const claimed = await getPool().query(
    "update pulse_private.outbound_drafts set status='sending' where id=$1 and owner_id=$2 and status='approved' " +
    "and approved_hash=content_hash and expires_at>now() returning id",
    [draft.id, ownerId]
  );
  if (!claimed.rowCount) throw new Error("Draft was already claimed, changed or expired.");
  try {
    const result = await connector.publish(draft, draft.id);
    await recordOutboundProviderSuccess(draft, result);
    return result;
  } catch (error) {
    await getPool().query(
      "update pulse_private.outbound_drafts set status='failed',result=$2::jsonb where id=$1 and status='sending'",
      [draft.id, JSON.stringify({ error: error instanceof Error ? error.message.slice(0, 500) : "Provider request failed." })]
    );
    await getPool().query(
      "insert into pulse_private.outbound_draft_events(draft_id,event_type,detail) values($1,'failed',$2::jsonb)",
      [draft.id, JSON.stringify({ reason: "provider_execution_failed" })]
    );
    throw error;
  }
}

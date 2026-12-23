import { supabase } from '../lib/supabaseClient';

export const DISLIKE_REASONS = [
  {
    key: 'wrong_details',
    label: 'wrong ticket / details',
    hint: 'route, date, train or seat info looks incorrect',
  },
  {
    key: 'high_price',
    label: 'high / unfair price',
    hint: 'priced unreasonably or above ticket rules',
  },
  {
    key: 'no_response',
    label: 'already sold / no reply',
    hint: 'host unreachable or ticket already taken',
  },
  {
    key: 'scam_suspect',
    label: 'suspected scam',
    hint: 'asking advance money or suspicious behavior',
  },
];

export async function loadMyTicketVotes(authUserId) {
  if (!authUserId) return {};

  const { data, error } = await supabase
    .from('ticket_votes')
    .select('ticket_id, vote_type, reason')
    .eq('auth_user_id', authUserId);

  if (error || !Array.isArray(data)) {
    return {};
  }

  const map = {};
  for (const row of data) {
    map[row.ticket_id] = {
      voteType: row.vote_type,
      reason: row.reason || '',
    };
  }
  return map;
}

export async function submitTicketVote({
  ticketId,
  authUserId,
  voteType,
  reason = '',
  note = '',
}) {
  if (!ticketId || !authUserId) {
    return { ok: false, error: 'sign in required to vote.' };
  }

  const { error } = await supabase.from('ticket_votes').upsert(
    {
      ticket_id: ticketId,
      auth_user_id: authUserId,
      vote_type: voteType,
      reason: voteType === 'dislike' ? reason || null : null,
      note: voteType === 'dislike' ? note.trim() || null : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'ticket_id,auth_user_id' },
  );

  if (error) {
    return {
      ok: false,
      error: 'could not save your vote right now — please try again.',
    };
  }

  let hidden = false;
  if (voteType === 'dislike') {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (accessToken) {
        const modRes = await fetch('/api/send-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            type: 'ticket_vote_moderation',
            ticketId,
          }),
        });
        const modJson = await modRes.json().catch(() => ({}));
        hidden = Boolean(modJson?.hidden);
      }
    } catch {
      // Non-fatal: vote was already saved cleanly
    }
  }

  return { ok: true, hidden };
}

export async function removeTicketVote({ ticketId, authUserId }) {
  if (!ticketId || !authUserId) {
    return { ok: false };
  }

  const { error } = await supabase
    .from('ticket_votes')
    .delete()
    .eq('ticket_id', ticketId)
    .eq('auth_user_id', authUserId);

  return { ok: !error };
}

import "server-only";

import {
  getSequentialSortOrderUpdates,
  normalizeSortOrder,
} from "@/lib/admin/sortPostsBySortOrder";

export async function repairIssuePostSortOrders(supabase, issueId) {
  if (!issueId) {
    return 0;
  }

  const { data, error } = await supabase
    .from("posts")
    .select("id, sort_order, created_at")
    .eq("issue_id", issueId);

  if (error) {
    throw new Error(error.message);
  }

  const updates = getSequentialSortOrderUpdates(data ?? []);

  if (updates.length === 0) {
    return 0;
  }

  const results = await Promise.all(
    updates.map((update) =>
      supabase
        .from("posts")
        .update({ sort_order: update.sort_order })
        .eq("id", update.id)
    )
  );

  const failed = results.find((result) => result.error);

  if (failed?.error) {
    throw new Error(failed.error.message);
  }

  return updates.length;
}

export async function assignNextIssueSortOrder(supabase, issueId) {
  await repairIssuePostSortOrders(supabase, issueId);

  const { data, error } = await supabase
    .from("posts")
    .select("sort_order")
    .eq("issue_id", issueId)
    .order("sort_order", { ascending: false, nullsFirst: false })
    .limit(1);

  if (error) {
    throw new Error(error.message);
  }

  const max = normalizeSortOrder(data?.[0]?.sort_order);
  return max == null ? 0 : max + 1;
}

export async function resolvePostSortOrder(supabase, body, postId = null) {
  const hasOrder = Object.prototype.hasOwnProperty.call(body, "sort_order");

  if (hasOrder && normalizeSortOrder(body.sort_order) != null) {
    return body;
  }

  const hasIssue = Object.prototype.hasOwnProperty.call(body, "issue_id");
  const activating = body.is_active === true;

  if (!hasIssue && !hasOrder && !activating) {
    return body;
  }

  if (!postId) {
    if (!body.issue_id) {
      return body;
    }

    const sortOrder = await assignNextIssueSortOrder(supabase, body.issue_id);
    return { ...body, sort_order: sortOrder };
  }

  const { data: existing, error } = await supabase
    .from("posts")
    .select("issue_id, sort_order")
    .eq("id", postId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const issueId = hasIssue ? body.issue_id : existing?.issue_id;

  if (!issueId) {
    return body;
  }

  const issueChanged = (existing?.issue_id ?? null) !== issueId;

  if (issueChanged) {
    const sortOrder = await assignNextIssueSortOrder(supabase, issueId);
    return { ...body, sort_order: sortOrder };
  }

  if (normalizeSortOrder(existing?.sort_order) == null) {
    await repairIssuePostSortOrders(supabase, issueId);
  }

  return body;
}

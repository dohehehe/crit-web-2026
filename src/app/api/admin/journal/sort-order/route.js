import { jsonError, jsonOk } from "@/lib/api/response";
import { requireAdminApi } from "@/lib/auth/requireAdminApi";
import { repairIssuePostSortOrders } from "@/lib/posts/issueSortOrder";
import { createAdminClient } from "@/lib/supabase/admin";

const ISSUE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request) {
  const authError = await requireAdminApi();

  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    const issueIds = [
      ...new Set(
        (Array.isArray(body?.issueIds) ? body.issueIds : [])
          .map((issueId) => String(issueId ?? "").trim())
          .filter((issueId) => ISSUE_ID.test(issueId))
      ),
    ].slice(0, 100);

    const supabase = createAdminClient();
    let updated = 0;

    for (const issueId of issueIds) {
      updated += await repairIssuePostSortOrders(supabase, issueId);
    }

    return jsonOk({ updated });
  } catch (error) {
    return jsonError(error.message, 500);
  }
}

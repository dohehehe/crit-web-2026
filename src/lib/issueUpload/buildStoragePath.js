const INCOMING_ISSUE_PATH = /^incoming\/\d+-[a-z0-9]+\.pdf$/;

function createStorageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildIncomingIssuePath() {
  return `incoming/${createStorageId()}.pdf`;
}

export function isIncomingIssuePath(path) {
  return typeof path === "string" && INCOMING_ISSUE_PATH.test(path);
}

export { toIssueStoragePath as buildIssueStoragePath } from "./fileRef";

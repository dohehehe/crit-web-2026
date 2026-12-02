export function formatPostDate(value) {
  if (!value) {
    return "";
  }

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) {
    return value;
  }

  return `${match[1]}.${Number(match[2])}.${Number(match[3])}`;
}

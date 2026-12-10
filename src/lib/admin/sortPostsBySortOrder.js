export function sortPostsBySortOrder(posts) {
  return [...posts]
    .map((post, index) => ({ post, index }))
    .sort((a, b) => compareSortOrder(a.post, b.post, a.index, b.index))
    .map(({ post }) => post);
}

function compareSortOrder(postA, postB, indexA, indexB) {
  const orderA = normalizeSortOrder(postA.sort_order);
  const orderB = normalizeSortOrder(postB.sort_order);

  if (orderA != null && orderB != null && orderA !== orderB) {
    return orderA - orderB;
  }

  if (orderA != null && orderB == null) {
    return -1;
  }

  if (orderA == null && orderB != null) {
    return 1;
  }

  const createdAtCompare = compareText(
    postA.created_at ?? postA.createdAt,
    postB.created_at ?? postB.createdAt
  );

  if (createdAtCompare !== 0) {
    return createdAtCompare;
  }

  const idCompare = compareText(postA.id, postB.id);

  if (idCompare !== 0) {
    return idCompare;
  }

  return indexA - indexB;
}

function compareText(valueA, valueB) {
  if (valueA == null && valueB == null) {
    return 0;
  }

  if (valueA == null) {
    return 1;
  }

  if (valueB == null) {
    return -1;
  }

  if (valueA === valueB) {
    return 0;
  }

  return valueA < valueB ? -1 : 1;
}

export function normalizeSortOrder(value) {
  if (value == null || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function hasAmbiguousSortOrder(posts) {
  const seen = new Set();

  for (const post of posts) {
    const order = normalizeSortOrder(post.sort_order);

    if (order == null || seen.has(order)) {
      return true;
    }

    seen.add(order);
  }

  return false;
}

export function getSequentialSortOrderUpdates(posts) {
  const sorted = sortPostsBySortOrder(posts);

  if (!hasAmbiguousSortOrder(sorted)) {
    return [];
  }

  return sorted.flatMap((post, index) => {
    if (normalizeSortOrder(post.sort_order) === index) {
      return [];
    }

    return [{ id: post.id, sort_order: index }];
  });
}

export function getPostSortOrderUpdates(posts, index, direction) {
  const sorted = sortPostsBySortOrder(posts);
  const targetIndex = index + direction;

  if (targetIndex < 0 || targetIndex >= sorted.length) {
    return null;
  }

  const reordered = [...sorted];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(targetIndex, 0, moved);

  if (hasAmbiguousSortOrder(sorted)) {
    return reordered.map((post, orderIndex) => ({
      id: post.id,
      sort_order: orderIndex,
    }));
  }

  return [
    {
      id: sorted[index].id,
      sort_order: normalizeSortOrder(sorted[targetIndex].sort_order),
    },
    {
      id: sorted[targetIndex].id,
      sort_order: normalizeSortOrder(sorted[index].sort_order),
    },
  ];
}

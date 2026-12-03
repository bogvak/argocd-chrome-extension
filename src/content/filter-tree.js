function nodeKey({ group, kind, namespace, name }) {
  return JSON.stringify([group || "", kind, namespace || "", name]);
}

function descendantsOfKind(nodes, childrenByParent, selectedKind) {
  const keep = new Set();
  const pending = nodes.filter(({ kind }) => kind.toLowerCase() === selectedKind).map(nodeKey);
  while (pending.length) {
    const key = pending.pop();
    if (keep.has(key)) continue;
    keep.add(key);
    for (const child of childrenByParent.get(key) ?? []) pending.push(child);
  }
  return keep;
}

function survivingParents(node, byKey, dropped) {
  const parents = [];
  const seen = new Set([nodeKey(node)]);
  const pending = [...node.parentRefs].reverse();
  while (pending.length) {
    const ref = pending.pop();
    const key = nodeKey(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    if (dropped.has(key)) {
      const refs = byKey.get(key).parentRefs ?? [];
      for (let index = refs.length - 1; index >= 0; index--) pending.push(refs[index]);
    } else {
      parents.push(ref);
    }
  }
  return parents;
}

export function filterTree(tree, { selectedKind, hiddenKinds, ignoreHiddenDefaults, hideChildlessReplicaSets }) {
  const selected = selectedKind.toLowerCase();
  const hidden = new Set(ignoreHiddenDefaults ? [] : hiddenKinds.map((kind) => kind.toLowerCase()));
  if (selected === "all" && !hidden.size && !hideChildlessReplicaSets) return tree;

  const nodes = [...(tree.nodes ?? []), ...(tree.orphanedNodes ?? [])];
  const byKey = new Map(nodes.map((node) => [nodeKey(node), node]));
  const childrenByParent = new Map();
  for (const node of nodes) {
    const key = nodeKey(node);
    for (const parent of node.parentRefs ?? []) {
      const parentKey = nodeKey(parent);
      if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
      childrenByParent.get(parentKey).push(key);
    }
  }

  const keep = selected === "all" ? null : descendantsOfKind(nodes, childrenByParent, selected);
  const dropped = new Set();
  for (const [key, node] of byKey) {
    const kind = node.kind.toLowerCase();
    const childless = hideChildlessReplicaSets && kind === "replicaset" && !childrenByParent.has(key);
    if ((keep && !keep.has(key)) || (kind !== selected && (hidden.has(kind) || childless))) {
      dropped.add(key);
    }
  }
  if (!dropped.size) return tree;

  function filterList(list) {
    return (list ?? []).filter((node) => !dropped.has(nodeKey(node))).map((node) => {
      if (!node.parentRefs?.some((parent) => dropped.has(nodeKey(parent)))) return node;
      return { ...node, parentRefs: survivingParents(node, byKey, dropped) };
    });
  }

  return { ...tree, nodes: filterList(tree.nodes), orphanedNodes: filterList(tree.orphanedNodes) };
}

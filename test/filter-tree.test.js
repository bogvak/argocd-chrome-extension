import assert from "node:assert/strict";
import test from "node:test";
import { filterTree } from "../src/content/filter-tree.js";

const settings = {
  selectedKind: "All",
  hiddenKinds: [],
  ignoreHiddenDefaults: false,
  hideChildlessReplicaSets: true,
};

const deployment = { group: "apps", kind: "Deployment", namespace: "demo", name: "web" };
const replicaSet = { group: "apps", kind: "ReplicaSet", namespace: "demo", name: "web-2" };
const pod = { kind: "Pod", namespace: "demo", name: "web-2-1" };
const old = { ...replicaSet, name: "web-1" };
const secret = { kind: "Secret", namespace: "demo", name: "web-env" };
const tree = {
  nodes: [
    deployment,
    { ...replicaSet, parentRefs: [deployment] },
    { ...pod, parentRefs: [replicaSet] },
    { ...old, parentRefs: [deployment] },
    secret,
  ],
  orphanedNodes: [{ kind: "Job", name: "orphan" }],
  hosts: [{ name: "node-1" }],
};

test("keeps descendants of the selected kind and hides old ReplicaSets by default", () => {
  const result = filterTree(tree, { ...settings, selectedKind: "deployment" });
  assert.deepEqual(result.nodes, tree.nodes.slice(0, 3));
  assert.deepEqual(result.orphanedNodes, []);
  assert.equal(result.hosts, tree.hosts);
});

test("bypasses the hidden defaults for an explicitly selected kind", () => {
  const result = filterTree(tree, { ...settings, selectedKind: "ReplicaSet", hiddenKinds: ["ReplicaSet"] });
  assert.deepEqual(result.nodes.map(({ name }) => name), [replicaSet.name, pod.name, old.name]);
});

test("reparents a surviving child without changing the original tree", () => {
  const result = filterTree(tree, { ...settings, hiddenKinds: ["replicaset"] });
  assert.deepEqual(result.nodes, [deployment, { ...pod, parentRefs: [deployment] }, secret]);
  assert.deepEqual(tree.nodes[2].parentRefs, [replicaSet]);
  assert.deepEqual(result.orphanedNodes, tree.orphanedNodes);
});

test("distinguishes resources with the same kind and name in different API groups", () => {
  const otherReplicaSet = { ...replicaSet, group: "example.com" };
  const result = filterTree({ nodes: [replicaSet, otherReplicaSet, tree.nodes[2]] }, settings);
  assert.deepEqual(result.nodes, [replicaSet, tree.nodes[2]]);
});

test("avoids a self-edge when a removed parent is part of a cycle", () => {
  const result = filterTree({
    nodes: [{ ...replicaSet, parentRefs: [pod] }, { ...pod, parentRefs: [replicaSet] }],
  }, { ...settings, hiddenKinds: ["ReplicaSet"] });
  assert.deepEqual(result.nodes, [{ ...pod, parentRefs: [] }]);
});

test("showing hidden kinds leaves the separate childless ReplicaSet preference in effect", () => {
  const result = filterTree(tree, { ...settings, hiddenKinds: ["Secret"], ignoreHiddenDefaults: true });
  assert.ok(result.nodes.includes(secret));
  assert.ok(!result.nodes.some(({ name }) => name === old.name));
  assert.equal(filterTree(tree, { ...settings, hideChildlessReplicaSets: false }), tree);
});

// The canvas: a fixed two-node flow (When… → Send Message) on a pannable,
// zoomable React Flow surface. Nodes read the draft from BuilderContext.
import { useCallback, useEffect, useMemo } from "react";
import { Background, BackgroundVariant, MarkerType, Panel, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Icon } from "@/components/analytics/primitives";
import { useBuilder } from "./BuilderContext";
import { MESSAGE_NODE_WIDTH, SendMessageNode } from "./nodes/SendMessageNode";
import { TRIGGER_NODE_WIDTH, TriggerGroupNode } from "./nodes/TriggerGroupNode";

const NODE_TYPES = { triggerGroup: TriggerGroupNode, sendMessage: SendMessageNode };
const GAP = 120;

const NODES: Node[] = [
  { id: "triggers", type: "triggerGroup", position: { x: 0, y: 0 }, data: {}, draggable: false, selectable: false, width: TRIGGER_NODE_WIDTH },
  { id: "message", type: "sendMessage", position: { x: TRIGGER_NODE_WIDTH + GAP, y: 0 }, data: {}, draggable: false, selectable: false, width: MESSAGE_NODE_WIDTH },
];
const EDGES: Edge[] = [
  { id: "triggers-message", source: "triggers", target: "message", type: "default", style: { stroke: "var(--ink-on-paper-3)", strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: "var(--ink-on-paper-3)", width: 18, height: 18 } },
];

function ZoomControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const btn: React.CSSProperties = { width: 36, height: 36, borderRadius: 10, border: "1px solid var(--line-1)", background: "var(--paper-0)", display: "grid", placeItems: "center", cursor: "pointer" };
  return (
    <Panel position="bottom-right" style={{ display: "flex", flexDirection: "column", gap: 8, margin: 16 }}>
      <button type="button" aria-label="Fit" style={btn} onClick={() => fitView({ padding: 0.3, maxZoom: 1, duration: 200 })}><Icon name="layout-dashboard" size={16} stroke="var(--ink-on-paper-2)" /></button>
      <button type="button" aria-label="Zoom in" style={btn} onClick={() => zoomIn({ duration: 150 })}><Icon name="plus" size={16} stroke="var(--ink-on-paper-2)" /></button>
      <button type="button" aria-label="Zoom out" style={btn} onClick={() => zoomOut({ duration: 150 })}><Icon name="minus" size={16} stroke="var(--ink-on-paper-2)" /></button>
    </Panel>
  );
}

/** Re-fit when the When box grows or shrinks (a trigger added or removed) or the side panel opens/closes (the canvas width changes). */
function RefitOnChange({ count, panelOpen }: { count: number; panelOpen: boolean }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    // 260ms: after the panel's 240ms width transition has finished.
    const id = window.setTimeout(() => fitView({ padding: 0.3, maxZoom: 1, duration: 200 }), panelOpen ? 260 : 30);
    return () => window.clearTimeout(id);
  }, [count, panelOpen, fitView]);
  return null;
}

function Canvas() {
  const { draft, panel, dispatch } = useBuilder();
  const nodes = useMemo(() => NODES, []);
  // Node clicks go through React Flow (a plain onClick on the node body is
  // swallowed by the pane's pan/zoom handling); inner pills and buttons stop
  // propagation and dispatch their own panel.
  const onNodeClick = useCallback((_: unknown, node: Node) => {
    dispatch({ type: "setPanel", panel: node.id === "message" ? { kind: "message" } : { kind: "triggers" } });
  }, [dispatch]);
  return (
    <ReactFlow
      nodes={nodes}
      edges={EDGES}
      onNodeClick={onNodeClick}
      nodeTypes={NODE_TYPES}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      panOnDrag
      zoomOnScroll
      minZoom={0.4}
      maxZoom={1.5}
      fitView
      fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
      proOptions={{ hideAttribution: true }}
      style={{ background: "var(--paper-1)" }}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} color="var(--line-2)" />
      <ZoomControls />
      <RefitOnChange count={draft.triggers.length} panelOpen={panel.kind !== "closed"} />
    </ReactFlow>
  );
}

export function FlowCanvas() {
  return (
    <div data-testid="flow-canvas" style={{ flex: 1, minWidth: 0, height: "100%", position: "relative" }}>
      <ReactFlowProvider>
        <Canvas />
      </ReactFlowProvider>
    </div>
  );
}

import { Editor, TLShape, createShapeId, TLGeoShape, getIndexAbove, IndexKey } from 'tldraw';

interface ConversionResult {
  shapes: TLShape[];
  bounds: { x: number; y: number; width: number; height: number };
  shapeIds: string[];
}

interface MermaidNode {
  id: string;
  label: string;
  type: 'rectangle' | 'diamond' | 'circle' | 'ellipse' | 'cylinder';
  x: number;
  y: number;
}

interface MermaidEdge {
  from: string;
  to: string;
  label?: string;
}

export class MermaidToTldrawConverter {
  private static readonly NODE_WIDTH = 120;
  private static readonly NODE_HEIGHT = 60;
  private static readonly SPACING_X = 200;
  private static readonly SPACING_Y = 120;

  static extractMermaidCode(response: string): string | null {
    // Extract mermaid code from markdown code blocks
    const mermaidRegex = /```mermaid\s*([\s\S]*?)\s*```/i;
    const match = response.match(mermaidRegex);

    if (match) {
      return match[1].trim();
    }

    // If no code block, check if the entire response is mermaid code
    if (response.trim().startsWith('flowchart') ||
        response.trim().startsWith('graph') ||
        response.trim().startsWith('sequenceDiagram') ||
        response.trim().startsWith('stateDiagram') ||
        response.trim().startsWith('classDiagram') ||
        response.trim().startsWith('erDiagram')) {
      return response.trim();
    }

    return null;
  }

  static async convertToTldraw(mermaidCode: string, editor: Editor): Promise<ConversionResult> {
    try {
      const diagram = this.parseMermaidCode(mermaidCode);
      return this.createTldrawShapes(diagram, editor);
    } catch (error) {
      console.error('Error converting Mermaid to Tldraw:', error);
      throw new Error('Failed to convert diagram to tldraw format');
    }
  }

  private static parseMermaidCode(code: string): { nodes: MermaidNode[]; edges: MermaidEdge[]; type: string } {
    const lines = code.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    const nodes: MermaidNode[] = [];
    const edges: MermaidEdge[] = [];
    let diagramType = 'flowchart';

    // Detect diagram type
    const firstLine = lines[0].toLowerCase();
    if (firstLine.includes('sequencediagram')) {
      diagramType = 'sequence';
    } else if (firstLine.includes('statediagram')) {
      diagramType = 'state';
    } else if (firstLine.includes('classdiagram')) {
      diagramType = 'class';
    } else if (firstLine.includes('erdiagram')) {
      diagramType = 'er';
    }

    // Parse flowchart/graph diagrams
    if (diagramType === 'flowchart') {
      this.parseFlowchart(lines, nodes, edges);
    } else if (diagramType === 'sequence') {
      this.parseSequenceDiagram(lines, nodes, edges);
    } else {
      // Default to simple flowchart parsing
      this.parseFlowchart(lines, nodes, edges);
    }

    // Auto-layout nodes
    this.layoutNodes(nodes, diagramType);

    return { nodes, edges, type: diagramType };
  }

  private static parseFlowchart(lines: string[], nodes: MermaidNode[], edges: MermaidEdge[]) {
    const nodeMap = new Map<string, MermaidNode>();

    for (const line of lines) {
      if (line.startsWith('flowchart') || line.startsWith('graph')) continue;

      // Parse node definitions like: A[Start] --> B{Decision}
      const connectionMatch = line.match(/(\w+)(?:\[(.*?)\]|\{(.*?)\}|\((.*?)\))?\s*(?:-->|->)\s*(\w+)(?:\[(.*?)\]|\{(.*?)\}|\((.*?)\))?/);

      if (connectionMatch) {
        const [, fromId, fromRect, fromDiamond, fromCircle, toId, toRect, toDiamond, toCircle] = connectionMatch;

        // Create from node if not exists
        if (!nodeMap.has(fromId)) {
          const label = fromRect || fromDiamond || fromCircle || fromId;
          const type = fromDiamond ? 'diamond' : fromCircle ? 'circle' : 'rectangle';
          nodeMap.set(fromId, { id: fromId, label, type, x: 0, y: 0 });
        }

        // Create to node if not exists
        if (!nodeMap.has(toId)) {
          const label = toRect || toDiamond || toCircle || toId;
          const type = toDiamond ? 'diamond' : toCircle ? 'circle' : 'rectangle';
          nodeMap.set(toId, { id: toId, label, type, x: 0, y: 0 });
        }

        edges.push({ from: fromId, to: toId });
      } else {
        // Parse standalone node definitions
        const nodeMatch = line.match(/(\w+)(?:\[(.*?)\]|\{(.*?)\}|\((.*?)\))/);
        if (nodeMatch) {
          const [, nodeId, rectLabel, diamondLabel, circleLabel] = nodeMatch;
          if (!nodeMap.has(nodeId)) {
            const label = rectLabel || diamondLabel || circleLabel || nodeId;
            const type = diamondLabel ? 'diamond' : circleLabel ? 'circle' : 'rectangle';
            nodeMap.set(nodeId, { id: nodeId, label, type, x: 0, y: 0 });
          }
        }
      }
    }

    nodes.push(...nodeMap.values());
  }

  private static parseSequenceDiagram(lines: string[], nodes: MermaidNode[], edges: MermaidEdge[]) {
    const participants = new Set<string>();

    for (const line of lines) {
      if (line.startsWith('sequenceDiagram')) continue;

      // Parse participant declarations
      const participantMatch = line.match(/participant\s+(\w+)(?:\s+as\s+(.+))?/);
      if (participantMatch) {
        const [, id] = participantMatch;
        participants.add(id);
        continue;
      }

      // Parse message flows
      const messageMatch = line.match(/(\w+)\s*(->>?|\-\->>?)\s*(\w+)\s*:\s*(.+)/);
      if (messageMatch) {
        const [, from, , to, message] = messageMatch;
        participants.add(from);
        participants.add(to);
        edges.push({ from, to, label: message });
      }
    }

    // Convert participants to nodes
    Array.from(participants).forEach(id => {
      nodes.push({ id, label: id, type: 'rectangle', x: 0, y: 0 });
    });
  }

  private static layoutNodes(nodes: MermaidNode[], diagramType: string) {
    if (diagramType === 'sequence') {
      // Horizontal layout for sequence diagrams
      nodes.forEach((node, index) => {
        node.x = index * this.SPACING_X;
        node.y = 0;
      });
    } else {
      // Hierarchical layout for flowcharts
      let currentX = 0;
      let currentY = 0;
      const nodesPerRow = Math.ceil(Math.sqrt(nodes.length));

      nodes.forEach((node, index) => {
        node.x = currentX;
        node.y = currentY;

        currentX += this.SPACING_X;
        if ((index + 1) % nodesPerRow === 0) {
          currentX = 0;
          currentY += this.SPACING_Y;
        }
      });
    }
  }

  private static createTldrawShapes(diagram: { nodes: MermaidNode[]; edges: MermaidEdge[] }, editor: Editor): ConversionResult {
    const shapes: TLShape[] = [];
    const shapeIds: string[] = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    // Create node shapes
    for (const node of diagram.nodes) {
      const shapeId = createShapeId();
      shapeIds.push(shapeId);

      const shape: TLGeoShape = {
        id: shapeId,
        type: 'geo',
        x: node.x,
        y: node.y,
        rotation: 0,
        index: getIndexAbove('a1' as IndexKey),
        parentId: editor.getCurrentPageId(),
        isLocked: false,
        opacity: 1,
        meta: {
          mermaidNodeId: node.id,
          generatedByAI: true,
        },
        props: {
          w: this.NODE_WIDTH,
          h: this.NODE_HEIGHT,
          geo: node.type === 'diamond' ? 'diamond' :
               node.type === 'circle' ? 'ellipse' :
               node.type === 'ellipse' ? 'ellipse' : 'rectangle',
          color: 'blue',
          labelColor: 'black',
          fill: 'none',
          dash: 'draw',
          size: 'm',
          font: 'draw',
          align: 'middle',
          verticalAlign: 'middle',
          growY: 0,
          url: '',
          scale: 1,
          richText: {
            content: [{ type: 'text', text: node.label }],
            type: 'doc',
          },
        },
        typeName: 'shape',
      };

      shapes.push(shape);

      // Update bounds
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + this.NODE_WIDTH);
      maxY = Math.max(maxY, node.y + this.NODE_HEIGHT);
    }

    // Create edge shapes (arrows)
    const nodeShapeMap = new Map<string, { shapeId: string; x: number; y: number }>();
    diagram.nodes.forEach((node, index) => {
      nodeShapeMap.set(node.id, {
        shapeId: shapeIds[index],
        x: node.x + this.NODE_WIDTH / 2,
        y: node.y + this.NODE_HEIGHT / 2,
      });
    });

    for (const edge of diagram.edges) {
      const fromNode = nodeShapeMap.get(edge.from);
      const toNode = nodeShapeMap.get(edge.to);

      if (fromNode && toNode) {
        const arrowId = createShapeId();
        shapeIds.push(arrowId);

        const arrow = {
          id: arrowId,
          type: 'arrow' as const,
          x: fromNode.x,
          y: fromNode.y,
          rotation: 0,
          index: getIndexAbove('a2' as IndexKey),
          parentId: editor.getCurrentPageId(),
          isLocked: false,
          opacity: 1,
          meta: {
            mermaidEdge: true,
            generatedByAI: true,
          },
          props: {
            dash: 'draw' as const,
            size: 'm' as const,
            fill: 'none' as const,
            color: 'black' as const,
            labelColor: 'black' as const,
            bend: 0,
            start: {
              type: 'binding' as const,
              boundShapeId: fromNode.shapeId,
              normalizedAnchor: { x: 0.5, y: 0.5 },
              isExact: false,
            },
            end: {
              type: 'binding' as const,
              boundShapeId: toNode.shapeId,
              normalizedAnchor: { x: 0.5, y: 0.5 },
              isExact: false,
            },
            arrowheadStart: 'none' as const,
            arrowheadEnd: 'arrow' as const,
            text: edge.label || '',
            labelPosition: 0.5,
            font: 'draw' as const,
          },
          typeName: 'shape' as const,
        };

        shapes.push(arrow as TLShape);
      }
    }

    const bounds = {
      x: minX === Infinity ? 0 : minX,
      y: minY === Infinity ? 0 : minY,
      width: maxX === -Infinity ? 200 : maxX - minX,
      height: maxY === -Infinity ? 200 : maxY - minY,
    };

    return { shapes, bounds, shapeIds };
  }

  static async addDiagramToCanvas(
    editor: Editor,
    mermaidCode: string,
    position?: { x: number; y: number }
  ): Promise<{ shapeIds: string[]; bounds: { x: number; y: number; width: number; height: number } }> {
    const conversion = await this.convertToTldraw(mermaidCode, editor);

    // Offset all shapes if position is specified
    if (position) {
      conversion.shapes.forEach(shape => {
        shape.x += position.x;
        shape.y += position.y;
      });
    }

    // Add shapes to editor
    editor.createShapes(conversion.shapes);

    // Zoom to fit the new shapes
    if (conversion.shapes.length > 0) {
      editor.zoomToSelection();
    }

    return {
      shapeIds: conversion.shapeIds,
      bounds: conversion.bounds,
    };
  }
}
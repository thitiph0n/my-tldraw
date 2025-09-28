export class MermaidParser {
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
}
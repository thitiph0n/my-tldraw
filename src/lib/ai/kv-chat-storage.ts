import { getCloudflareContext } from '@opennextjs/cloudflare';
import { type ChatMessage, type ChatSession, chatSessionSchema } from './schemas';

interface ChatStorageOptions {
  ttl?: number; // TTL in seconds, default 30 days
}

export class KVChatStorage {
  private static readonly DEFAULT_TTL = 30 * 24 * 60 * 60; // 30 days in seconds
  private static readonly KEY_PREFIX = 'chat_session:';

  /**
   * Get KV namespace from Cloudflare context
   */
  private static getKVNamespace(): KVNamespace | null {
    try {
      const { env } = getCloudflareContext();
      return env?.CHAT_STORAGE || null;
    } catch {
      return null;
    }
  }

  /**
   * Generate KV key for a notebook's chat session
   */
  private static getSessionKey(notebookId: string): string {
    return `${this.KEY_PREFIX}${notebookId}`;
  }

  /**
   * Get chat history for a notebook
   */
  static async getChatHistory(notebookId: string): Promise<ChatMessage[]> {
    const kv = this.getKVNamespace();

    if (!kv) {
      console.warn('KV namespace not available, returning empty chat history');
      return [];
    }

    try {
      const key = this.getSessionKey(notebookId);
      const sessionData = await kv.get(key, 'json');

      if (!sessionData) {
        return [];
      }

      // Validate the session data structure
      const session = chatSessionSchema.parse(sessionData);
      return session.messages;
    } catch (error) {
      console.error('Error retrieving chat history from KV:', error);
      return [];
    }
  }

  /**
   * Save chat history for a notebook
   */
  static async saveChatHistory(
    notebookId: string,
    messages: ChatMessage[],
    options: ChatStorageOptions = {}
  ): Promise<void> {
    const kv = this.getKVNamespace();

    if (!kv) {
      console.warn('KV namespace not available, cannot save chat history');
      return;
    }

    try {
      const key = this.getSessionKey(notebookId);
      const now = Date.now();

      const session: ChatSession = {
        notebookId,
        messages,
        createdAt: now,
        lastUpdated: now,
      };

      // Validate session before saving
      const validatedSession = chatSessionSchema.parse(session);

      const ttl = options.ttl || this.DEFAULT_TTL;

      await kv.put(key, JSON.stringify(validatedSession), {
        expirationTtl: ttl,
      });
    } catch (error) {
      console.error('Error saving chat history to KV:', error);
      throw new Error('Failed to save chat history');
    }
  }

  /**
   * Append a new message to existing chat history
   */
  static async appendMessage(
    notebookId: string,
    message: ChatMessage,
    options: ChatStorageOptions = {}
  ): Promise<void> {
    const existingMessages = await this.getChatHistory(notebookId);
    const updatedMessages = [...existingMessages, message];
    await this.saveChatHistory(notebookId, updatedMessages, options);
  }

  /**
   * Clear chat history for a notebook
   */
  static async clearChatHistory(notebookId: string): Promise<void> {
    const kv = this.getKVNamespace();

    if (!kv) {
      console.warn('KV namespace not available, cannot clear chat history');
      return;
    }

    try {
      const key = this.getSessionKey(notebookId);
      await kv.delete(key);
    } catch (error) {
      console.error('Error clearing chat history from KV:', error);
      throw new Error('Failed to clear chat history');
    }
  }

  /**
   * Get chat session metadata (without full message content)
   */
  static async getSessionMetadata(notebookId: string): Promise<{
    messageCount: number;
    lastUpdated: number | null;
    createdAt: number | null;
  } | null> {
    const kv = this.getKVNamespace();

    if (!kv) {
      return null;
    }

    try {
      const key = this.getSessionKey(notebookId);
      const sessionData = await kv.get(key, 'json');

      if (!sessionData) {
        return null;
      }

      const session = chatSessionSchema.parse(sessionData);
      return {
        messageCount: session.messages.length,
        lastUpdated: session.lastUpdated,
        createdAt: session.createdAt,
      };
    } catch (error) {
      console.error('Error retrieving chat session metadata:', error);
      return null;
    }
  }

  /**
   * List all notebook IDs with chat sessions (for cleanup/maintenance)
   */
  static async listChatSessions(prefix?: string): Promise<string[]> {
    const kv = this.getKVNamespace();

    if (!kv) {
      return [];
    }

    try {
      const listPrefix = prefix ? `${this.KEY_PREFIX}${prefix}` : this.KEY_PREFIX;
      const list = await kv.list({ prefix: listPrefix });

      return list.keys.map(key =>
        key.name.replace(this.KEY_PREFIX, '')
      );
    } catch (error) {
      console.error('Error listing chat sessions:', error);
      return [];
    }
  }

  /**
   * Update TTL for an existing chat session
   */
  static async updateSessionTTL(notebookId: string, ttl: number): Promise<void> {
    const messages = await this.getChatHistory(notebookId);
    if (messages.length > 0) {
      await this.saveChatHistory(notebookId, messages, { ttl });
    }
  }
}
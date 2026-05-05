import { db } from "@/shared/storage/db";
import type { ChatMessage } from "@/shared/types";

export const chatRepository = {
  async addMessage(message: ChatMessage): Promise<ChatMessage> {
    await db.chatMessages.add(message);
    return message;
  },

  async getAllMessages(): Promise<ChatMessage[]> {
    return db.chatMessages.orderBy("createdAt").toArray();
  },

  async clearHistory(): Promise<void> {
    await db.chatMessages.clear();
  },
};

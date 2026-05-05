import Dexie, { type EntityTable } from "dexie";
import type { Biomarker, BloodTest, ChatMessage } from "@/shared/types";

export class SmartBloodDB extends Dexie {
  bloodTests!: EntityTable<BloodTest, "id">;
  biomarkers!: EntityTable<Biomarker, "id">;
  chatMessages!: EntityTable<ChatMessage, "id">;

  constructor() {
    super("smart-blood");
    this.version(1).stores({
      bloodTests: "id, uploadedAt, testDate",
      biomarkers: "id, testId, name, [name+unit]",
      chatMessages: "id, createdAt",
    });
  }
}

export const db = new SmartBloodDB();

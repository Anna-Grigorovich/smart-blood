import { db } from "@/shared/storage/db";
import type { Biomarker, BloodTest } from "@/shared/types";

export const bloodTestRepository = {
  async create(test: BloodTest, biomarkers: Biomarker[] = []): Promise<BloodTest> {
    await db.transaction("rw", db.bloodTests, db.biomarkers, async () => {
      await db.bloodTests.add(test);
      if (biomarkers.length) await db.biomarkers.bulkAdd(biomarkers);
    });
    return test;
  },

  async getAll(): Promise<BloodTest[]> {
    return db.bloodTests.orderBy("uploadedAt").reverse().toArray();
  },

  async getById(id: string): Promise<BloodTest | undefined> {
    return db.bloodTests.get(id);
  },

  async update(id: string, patch: Partial<BloodTest>): Promise<void> {
    await db.bloodTests.update(id, patch);
  },

  async delete(id: string): Promise<void> {
    await db.transaction("rw", db.bloodTests, db.biomarkers, async () => {
      await db.biomarkers.where("testId").equals(id).delete();
      await db.bloodTests.delete(id);
    });
  },

  async getBiomarkersForTest(testId: string): Promise<Biomarker[]> {
    return db.biomarkers.where("testId").equals(testId).toArray();
  },

  async addBiomarker(biomarker: Biomarker): Promise<Biomarker> {
    await db.biomarkers.add(biomarker);
    return biomarker;
  },

  async updateBiomarker(id: string, patch: Partial<Biomarker>): Promise<void> {
    await db.biomarkers.update(id, patch);
  },

  async deleteBiomarker(id: string): Promise<void> {
    await db.biomarkers.delete(id);
  },

  async getBiomarkersByName(name: string): Promise<Biomarker[]> {
    return db.biomarkers.where("name").equals(name).toArray();
  },

  async getAllBiomarkers(): Promise<Biomarker[]> {
    return db.biomarkers.toArray();
  },
};

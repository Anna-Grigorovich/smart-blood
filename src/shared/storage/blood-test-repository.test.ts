import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/shared/storage/db";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import type { Biomarker, BloodTest } from "@/shared/types";

const makeTest = (id = "t1"): BloodTest => ({
  id,
  uploadedAt: Date.now(),
  sourceFileName: "labcorp.pdf",
  sourceFileType: "pdf",
});

const makeBiomarker = (testId: string, id = "b1"): Biomarker => ({
  id,
  testId,
  name: "Glucose",
  value: 95,
  unit: "mg/dL",
  status: "normal",
  confidence: "high",
  userVerified: false,
});

afterEach(async () => {
  await db.bloodTests.clear();
  await db.biomarkers.clear();
  await db.chatMessages.clear();
});

describe("bloodTestRepository", () => {
  it("creates a test with biomarkers and reads them back", async () => {
    const test = makeTest();
    await bloodTestRepository.create(test, [makeBiomarker(test.id)]);

    const all = await bloodTestRepository.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe(test.id);

    const biomarkers = await bloodTestRepository.getBiomarkersForTest(test.id);
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0].name).toBe("Glucose");
  });

  it("deletes a test and cascades to its biomarkers", async () => {
    const test = makeTest("t2");
    await bloodTestRepository.create(test, [
      makeBiomarker(test.id, "b1"),
      makeBiomarker(test.id, "b2"),
    ]);

    await bloodTestRepository.delete(test.id);

    expect(await bloodTestRepository.getById(test.id)).toBeUndefined();
    expect(await bloodTestRepository.getBiomarkersForTest(test.id)).toHaveLength(0);
  });

  it("cascade delete leaves other tests' biomarkers untouched", async () => {
    const a = makeTest("ta");
    const b = makeTest("tb");
    await bloodTestRepository.create(a, [makeBiomarker(a.id, "ba")]);
    await bloodTestRepository.create(b, [makeBiomarker(b.id, "bb1"), makeBiomarker(b.id, "bb2")]);

    await bloodTestRepository.delete(a.id);

    expect(await bloodTestRepository.getById(b.id)).toBeDefined();
    expect(await bloodTestRepository.getBiomarkersForTest(b.id)).toHaveLength(2);
    expect(await bloodTestRepository.getAllBiomarkers()).toHaveLength(2);
  });

  it("updates a test patch", async () => {
    const test = makeTest("t3");
    await bloodTestRepository.create(test);
    await bloodTestRepository.update(test.id, { notes: "fasting" });
    const fetched = await bloodTestRepository.getById(test.id);
    expect(fetched?.notes).toBe("fasting");
  });

  it("adds a biomarker to an existing test and finds it via getBiomarkersForTest", async () => {
    const test = makeTest("t4");
    await bloodTestRepository.create(test);

    const added = await bloodTestRepository.addBiomarker(makeBiomarker(test.id, "b-new"));
    expect(added.id).toBe("b-new");

    const biomarkers = await bloodTestRepository.getBiomarkersForTest(test.id);
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0].id).toBe("b-new");
  });

  it("deletes a single biomarker without touching the parent test", async () => {
    const test = makeTest("t5");
    await bloodTestRepository.create(test, [
      makeBiomarker(test.id, "keep"),
      makeBiomarker(test.id, "drop"),
    ]);

    await bloodTestRepository.deleteBiomarker("drop");

    const remaining = await bloodTestRepository.getBiomarkersForTest(test.id);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe("keep");
    expect(await bloodTestRepository.getById(test.id)).toBeDefined();
  });

  it("updates a biomarker patch (recomputed status persists)", async () => {
    const test = makeTest("t6");
    await bloodTestRepository.create(test, [makeBiomarker(test.id, "b")]);
    await bloodTestRepository.updateBiomarker("b", {
      value: 200,
      status: "high",
      userVerified: true,
    });
    const [b] = await bloodTestRepository.getBiomarkersForTest(test.id);
    expect(b.value).toBe(200);
    expect(b.status).toBe("high");
    expect(b.userVerified).toBe(true);
  });
});

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  render,
  fireEvent,
  screen,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { useState } from "react";
import { AddBiomarkerDialog } from "@/features/review/components/add-biomarker-dialog";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { db } from "@/shared/storage/db";
import type { Biomarker } from "@/shared/types";

function Harness({ testId, onClose }: { testId: string; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="open-trigger"
      >
        Open
      </button>
      <AddBiomarkerDialog
        testId={testId}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) onClose?.();
        }}
      />
    </>
  );
}

async function fillRequired() {
  fireEvent.change(await screen.findByLabelText("Biomarker name"), {
    target: { value: "Hemoglobin" },
  });
  fireEvent.change(screen.getByLabelText("Value"), {
    target: { value: "14.2" },
  });
  fireEvent.change(screen.getByLabelText("Unit"), {
    target: { value: "g/dL" },
  });
}

describe("AddBiomarkerDialog", () => {
  beforeEach(async () => {
    await db.biomarkers.clear();
    await db.bloodTests.clear();
    cleanup();
  });

  it("opens when the trigger is clicked", async () => {
    render(<Harness testId="t-open" />);
    expect(screen.queryByText("Add biomarker", { selector: "h2,h3" })).toBeNull();

    fireEvent.click(screen.getByTestId("open-trigger"));

    expect(await screen.findByLabelText("Biomarker name")).toBeInTheDocument();
  });

  it("disables submit until name + value + unit are all filled", async () => {
    render(<Harness testId="t-disabled" />);
    fireEvent.click(screen.getByTestId("open-trigger"));

    const submit = await screen.findByRole("button", { name: "Add biomarker" });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Biomarker name"), {
      target: { value: "Hemoglobin" },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "14.2" },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "g/dL" },
    });
    expect(submit).toBeEnabled();
  });

  it("updates the live status preview as the user types", async () => {
    render(<Harness testId="t-status" />);
    fireEvent.click(screen.getByTestId("open-trigger"));

    await fillRequired();

    fireEvent.change(screen.getByLabelText("Reference minimum"), {
      target: { value: "13" },
    });
    fireEvent.change(screen.getByLabelText("Reference maximum"), {
      target: { value: "17" },
    });
    expect(await screen.findByText("Normal")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Reference maximum"), {
      target: { value: "14" },
    });
    expect(await screen.findByText("High")).toBeInTheDocument();
  });

  it("submits a fully-filled draft, persists it, and closes the dialog", async () => {
    const onClose = vi.fn();
    render(<Harness testId="t-submit" onClose={onClose} />);
    fireEvent.click(screen.getByTestId("open-trigger"));

    await fillRequired();
    fireEvent.change(screen.getByLabelText("Reference minimum"), {
      target: { value: "13" },
    });
    fireEvent.change(screen.getByLabelText("Reference maximum"), {
      target: { value: "17" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add biomarker" }));

    await waitFor(async () => {
      const stored = await bloodTestRepository.getBiomarkersForTest("t-submit");
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({
        name: "Hemoglobin",
        value: 14.2,
        unit: "g/dL",
        referenceMin: 13,
        referenceMax: 17,
        status: "normal",
        userVerified: true,
        confidence: "high",
      });
      expect(stored[0].createdAt).toBeTypeOf("number");
    });

    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("appends the new biomarker after existing rows by createdAt", async () => {
    const testId = "t-bottom";
    const earlier: Biomarker[] = [
      {
        id: "old-1",
        testId,
        name: "Glucose",
        value: 90,
        unit: "mg/dL",
        status: "normal",
        confidence: "high",
        userVerified: true,
        createdAt: 1000,
      },
      {
        id: "old-2",
        testId,
        name: "Cholesterol",
        value: 180,
        unit: "mg/dL",
        status: "normal",
        confidence: "high",
        userVerified: true,
        createdAt: 1001,
      },
    ];
    await db.biomarkers.bulkAdd(earlier);

    render(<Harness testId={testId} />);
    fireEvent.click(screen.getByTestId("open-trigger"));
    await fillRequired();
    fireEvent.click(screen.getByRole("button", { name: "Add biomarker" }));

    await waitFor(async () => {
      const stored = await bloodTestRepository.getBiomarkersForTest(testId);
      expect(stored).toHaveLength(3);
      const sorted = [...stored].sort(
        (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0),
      );
      expect(sorted[sorted.length - 1].name).toBe("Hemoglobin");
    });
  });

  it("Cancel closes the dialog without persisting", async () => {
    render(<Harness testId="t-cancel" />);
    fireEvent.click(screen.getByTestId("open-trigger"));
    await fillRequired();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByLabelText("Biomarker name")).toBeNull();
    });
    const stored = await bloodTestRepository.getBiomarkersForTest("t-cancel");
    expect(stored).toHaveLength(0);
  });

  it("Esc closes the dialog without persisting", async () => {
    render(<Harness testId="t-esc" />);
    fireEvent.click(screen.getByTestId("open-trigger"));
    const nameInput = await screen.findByLabelText("Biomarker name");
    fireEvent.change(nameInput, { target: { value: "Cholesterol" } });

    fireEvent.keyDown(nameInput, { key: "Escape", code: "Escape" });

    await waitFor(() => {
      expect(screen.queryByLabelText("Biomarker name")).toBeNull();
    });
    const stored = await bloodTestRepository.getBiomarkersForTest("t-esc");
    expect(stored).toHaveLength(0);
  });

  it("clears fields between opens (cancel then reopen → empty form)", async () => {
    render(<Harness testId="t-reset" />);
    fireEvent.click(screen.getByTestId("open-trigger"));
    fireEvent.change(await screen.findByLabelText("Biomarker name"), {
      target: { value: "Glucose" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByLabelText("Biomarker name")).toBeNull();
    });

    fireEvent.click(screen.getByTestId("open-trigger"));
    const reopenedName = await screen.findByLabelText(
      "Biomarker name",
    ) as HTMLInputElement;
    expect(reopenedName.value).toBe("");
  });
});

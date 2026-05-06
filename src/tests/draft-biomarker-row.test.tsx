import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, fireEvent, screen, waitFor } from "@testing-library/react";
import { DraftBiomarkerRow } from "@/features/review/components/draft-biomarker-row";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { db } from "@/shared/storage/db";

function renderInTable(ui: React.ReactNode) {
  return render(
    <table>
      <tbody>{ui}</tbody>
    </table>,
  );
}

describe("DraftBiomarkerRow — click-outside commit", () => {
  beforeEach(async () => {
    await db.biomarkers.clear();
    await db.bloodTests.clear();
  });

  it("commits a fully-filled draft when the user clicks outside the row", async () => {
    const onDismiss = vi.fn();
    const testId = "test-123";

    renderInTable(<DraftBiomarkerRow testId={testId} onDismiss={onDismiss} />);

    fireEvent.change(screen.getByLabelText("Biomarker name"), {
      target: { value: "Hemoglobin" },
    });
    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "14.2" },
    });
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "g/dL" },
    });

    // Simulate clicking on page body (outside the row).
    fireEvent.mouseDown(document.body);

    await waitFor(async () => {
      const biomarkers = await bloodTestRepository.getBiomarkersForTest(testId);
      expect(biomarkers).toHaveLength(1);
      expect(biomarkers[0]).toMatchObject({
        name: "Hemoglobin",
        value: 14.2,
        unit: "g/dL",
        userVerified: true,
        confidence: "high",
      });
    });

    await waitFor(() => expect(onDismiss).toHaveBeenCalled());
  });

  it("does not commit when required fields are missing", async () => {
    const onDismiss = vi.fn();
    const testId = "test-456";

    renderInTable(<DraftBiomarkerRow testId={testId} onDismiss={onDismiss} />);

    // Only name — value and unit missing.
    fireEvent.change(screen.getByLabelText("Biomarker name"), {
      target: { value: "Glucose" },
    });

    fireEvent.mouseDown(document.body);

    await new Promise((r) => setTimeout(r, 20));

    const biomarkers = await bloodTestRepository.getBiomarkersForTest(testId);
    expect(biomarkers).toHaveLength(0);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("dismisses when the row is fully empty and the user clicks outside", async () => {
    const onDismiss = vi.fn();
    const testId = "test-789";

    renderInTable(<DraftBiomarkerRow testId={testId} onDismiss={onDismiss} />);

    fireEvent.mouseDown(document.body);

    await waitFor(() => expect(onDismiss).toHaveBeenCalled());
    const biomarkers = await bloodTestRepository.getBiomarkersForTest(testId);
    expect(biomarkers).toHaveLength(0);
  });

  it("commits on row blur when relatedTarget is null (click on non-focusable element)", async () => {
    const onDismiss = vi.fn();
    const testId = "test-blur";

    renderInTable(<DraftBiomarkerRow testId={testId} onDismiss={onDismiss} />);

    const nameInput = screen.getByLabelText("Biomarker name") as HTMLInputElement;
    const valueInput = screen.getByLabelText("Value") as HTMLInputElement;
    const unitInput = screen.getByLabelText("Unit") as HTMLInputElement;
    const maxInput = screen.getByLabelText("Reference maximum") as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: "Cholesterol" } });
    fireEvent.change(valueInput, { target: { value: "180" } });
    fireEvent.change(unitInput, { target: { value: "mg/dL" } });
    fireEvent.change(maxInput, { target: { value: "200" } });

    // Blur with relatedTarget=null — emulates clicking on page padding.
    maxInput.focus();
    fireEvent.blur(maxInput, { relatedTarget: null });

    await waitFor(async () => {
      const biomarkers = await bloodTestRepository.getBiomarkersForTest(testId);
      expect(biomarkers).toHaveLength(1);
      expect(biomarkers[0]).toMatchObject({
        name: "Cholesterol",
        value: 180,
        unit: "mg/dL",
        referenceMax: 200,
      });
    });
  });
});

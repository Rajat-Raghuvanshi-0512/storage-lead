import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkflowPreview } from "@/components/marketing/workflow-preview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

describe("shadcn/ui components and interactive previews", () => {
  it("renders shadcn Button accessibly", () => {
    render(<Button>Submit enquiry</Button>);
    expect(
      screen.getByRole("button", { name: "Submit enquiry" }),
    ).toBeInTheDocument();
  });

  it("renders shadcn Alert with role='alert'", () => {
    render(
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Unable to save enquiry.</AlertDescription>
      </Alert>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to save enquiry.",
    );
  });

  it("renders EmptyState with heading, description, and action", () => {
    render(
      <EmptyState
        title="No leads yet"
        description="Enquiries submitted through the widget appear here."
        action={<Button>Open demo</Button>}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "No leads yet" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open demo" }),
    ).toBeInTheDocument();
  });

  it("switches tabs interactively inside WorkflowPreview", async () => {
    const user = userEvent.setup();
    render(<WorkflowPreview />);

    expect(screen.getByText(/06:00–22:00 daily/i)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Structured lead/i }));
    expect(screen.getByText(/Consent recorded/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Unknown fields remain null/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Sources/i }));
    expect(
      screen.getByText(/FAQ · Bristol Harbour Access Hours/i),
    ).toBeInTheDocument();
  });
});

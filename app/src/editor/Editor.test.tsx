import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditorApp } from "./EditorApp";
import type { StoryDetail } from "./editorApi";

const meta = {
  states: [
    { id: "draft", label: "Draft" },
    { id: "in_review", label: "In Review" },
    { id: "approved", label: "Approved" },
    { id: "published", label: "Published" },
    { id: "unpublished", label: "Unpublished" },
  ],
  checklist: [
    { id: "text", label: "Text reviewed", help: "Text matches the source." },
    { id: "age_sensitivity", label: "Age and sensitivity guidance", help: "Age range set." },
    { id: "cultural", label: "Cultural considerations", help: "Handled respectfully." },
    { id: "rights", label: "Source and rights recorded", help: "Provenance recorded." },
    { id: "media", label: "Illustration and narration status reviewed", help: "Cleared or unavailable." },
    { id: "accessibility", label: "Language and accessibility checked", help: "Tags look right." },
  ],
  textStatuses: ["ocr_draft_unverified", "imported_text_unreviewed", "editorial_draft", "approved"],
};

function record() {
  return {
    id: "TOL-001",
    title: { native: "Test Tale", display: "Test Tale" },
    author: "Test Author",
    language: "en",
    collection: "Test Collection",
    availability: "catalog_only",
    source: {
      file: "test.pdf",
      printedPageStart: 1,
      printedPageEnd: 2,
      pdfPages: [1, 2],
      origin: "https://example.org/test.pdf",
      licenseNote: "Public domain.",
    },
    text: {
      sourceText: "Once upon a time there was a test story.",
      sourceType: "digital_import",
      status: "approved",
      approvedText: "Once upon a time there was a polished test story.",
    },
    media: { audio: { status: "not_available", note: "No narration." }, illustrations: { status: "not_available", note: "No art." } },
    rights: {
      status: "rights_not_verified",
      publishCleared: false,
      note: "",
      reviewedBy: null,
      reviewedAt: null,
      jurisdiction: null,
      clearanceBasis: null,
    },
    editorial: {
      status: "approved",
      publishReady: true,
      reviewedBy: "Founder",
      reviewedAt: "2026-12-18",
      sensitivityReviewedBy: "Founder",
      sensitivityReviewedAt: "2026-12-18",
      ageGuidanceApproved: true,
      literaryReviewRequired: false,
      culturalReviewRequired: false,
    },
    ageRange: { min: 6, max: 10, note: "General audience." },
  };
}

function makeDetail(overrides: Partial<StoryDetail> = {}): StoryDetail {
  return {
    record: record() as unknown as StoryDetail["record"],
    displayText: "Once upon a time there was a polished test story.",
    workflow: {
      state: "approved",
      stateLabel: "Approved",
      checklist: { text: true, age_sensitivity: true, cultural: true, rights: true, media: true, accessibility: true },
      reviewDraft: null,
      previousAvailability: null,
      updatedAt: "2026-12-18T10:00:00.000Z",
    },
    gates: {
      text: true,
      sensitivity: true,
      literary: false,
      cultural: false,
      requiredSpecialists: true,
      editorial: true,
      rights: false,
      audio: false,
      illustrations: false,
      demo: null,
      experience: null,
      publicationReady: false,
    },
    blockers: ["rights_not_verified", "narration_not_cleared", "illustrations_not_cleared"],
    editorialGaps: [],
    requirements: { literaryReviewRequired: false, culturalReviewRequired: false },
    versions: [{ n: 1, at: "2026-12-18T09:00:00.000Z", kind: "text_saved", note: "First save" }],
    history: [{ at: "2026-12-18T09:00:00.000Z", event: "review_approved", state: "approved", note: "" }],
    ...overrides,
  };
}

const listPayload = {
  stories: [
    {
      id: "TOL-001",
      title: "Test Tale",
      author: "Test Author",
      language: "en",
      collection: "Test Collection",
      availability: "catalog_only",
      state: "approved",
      stateLabel: "Approved",
      blockers: ["rights_not_verified"],
      updatedAt: "2026-12-18T10:00:00.000Z",
    },
    {
      id: "TOL-002",
      title: "Second Tale",
      author: "Test Author",
      language: "hi",
      collection: "Test Collection",
      availability: "demo_available",
      state: "draft",
      stateLabel: "Draft",
      blockers: [],
      updatedAt: null,
    },
  ],
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockFetch(detail = makeDetail()) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method || "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url === "/api/editor/login") {
      return body.passphrase === "secret"
        ? jsonResponse({ ok: true })
        : jsonResponse({ error: "Invalid editor passphrase." }, 401);
    }
    if (url === "/api/editor/meta") return jsonResponse(meta);
    if (url === "/api/editor/stories") return jsonResponse(listPayload);
    if (method === "POST" && url === "/api/editor/stories/TOL-001/text") {
      return jsonResponse({ state: "approved", stateLabel: "Approved" });
    }
    if (method === "POST" && url === "/api/editor/stories/TOL-001/publish") {
      return jsonResponse({ state: "published", stateLabel: "Published" });
    }
    if (url === "/api/editor/stories/TOL-001") return jsonResponse(detail);
    return jsonResponse({ error: `Unmocked ${method} ${url}` }, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderEditor(path = "/editor") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      {/* Mirror the production mount: App registers the editor at /editor/* */}
      <Routes>
        <Route path="/editor/*" element={<EditorApp />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Story Editor", () => {
  it("protects the editor behind a passphrase", async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetch();
    renderEditor();

    expect(screen.getByRole("heading", { name: "Story Editor" })).toBeInTheDocument();
    const input = screen.getByLabelText("Editor passphrase");
    await user.type(input, "wrong");
    await user.click(screen.getByRole("button", { name: "Unlock editor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid editor passphrase.");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/editor/login",
      expect.objectContaining({ method: "POST" })
    );

    await user.clear(input);
    await user.type(input, "secret");
    await user.click(screen.getByRole("button", { name: "Unlock editor" }));
    expect(await screen.findByRole("heading", { name: "Stories" })).toBeInTheDocument();
    expect(sessionStorage.getItem("story-editor-token")).toBe("secret");
  });

  it("lists stories with their workflow states", async () => {
    mockFetch();
    sessionStorage.setItem("story-editor-token", "secret");
    renderEditor();

    expect(await screen.findByRole("heading", { name: "Stories" })).toBeInTheDocument();
    const cards = await screen.findAllByRole("link");
    expect(cards.some((card) => card.textContent?.includes("TOL-001"))).toBe(true);
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getByText("1 publish blocker")).toBeInTheDocument();
    const filter = screen.getByRole("button", { name: "Published (0)" });
    fireEvent.click(filter);
    expect(screen.getByText("No stories match.")).toBeInTheDocument();
  });

  it("keeps publishing disabled until clearance gates pass", async () => {
    mockFetch();
    sessionStorage.setItem("story-editor-token", "secret");
    renderEditor("/editor/TOL-001");

    expect(await screen.findByRole("heading", { name: /Test Tale/ })).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Review & Publish" }));
    expect(screen.getByText("Rights clearance", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Rights Not Verified")).toBeInTheDocument();
    const publish = screen.getByRole("button", { name: "Publish story" });
    expect(publish).toBeDisabled();
    expect(screen.getByText(/not publishable yet/)).toBeInTheDocument();
  });

  it("publishes from the GUI once every gate passes", async () => {
    const ready = makeDetail({
      gates: {
        text: true,
        sensitivity: true,
        literary: false,
        cultural: false,
        requiredSpecialists: true,
        editorial: true,
        rights: true,
        audio: true,
        illustrations: true,
        demo: null,
        experience: null,
        publicationReady: true,
      },
      blockers: [],
    });
    const fetchMock = mockFetch(ready);
    sessionStorage.setItem("story-editor-token", "secret");
    renderEditor("/editor/TOL-001");

    await screen.findByRole("heading", { name: /Test Tale/ });
    await userEvent.click(screen.getByRole("button", { name: "Review & Publish" }));
    expect(screen.getByText(/Every clearance gate passes/)).toBeInTheDocument();
    const publish = screen.getByRole("button", { name: "Publish story" });
    expect(publish).toBeEnabled();
    await userEvent.click(publish);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/editor/stories/TOL-001/publish",
        expect.objectContaining({ method: "POST" })
      )
    );
    expect(await screen.findByText(/Published\. The story now shows as live\./)).toBeInTheDocument();
  });

  it("saves story text through the text tab", async () => {
    const fetchMock = mockFetch();
    sessionStorage.setItem("story-editor-token", "secret");
    renderEditor("/editor/TOL-001");

    await screen.findByRole("heading", { name: /Test Tale/ });
    const textarea = screen.getByLabelText("Editable story text");
    expect(textarea).toHaveValue("Once upon a time there was a polished test story.");
    await userEvent.clear(textarea);
    await userEvent.type(textarea, "A newly edited opening line.");
    await userEvent.click(screen.getByRole("button", { name: "Save text" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/editor/stories/TOL-001/text",
        expect.objectContaining({ method: "POST" })
      )
    );
    const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/text"));
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
      approvedText: "A newly edited opening line.",
    });
    expect(await screen.findByRole("status")).toHaveTextContent("version snapshot");
  });
});

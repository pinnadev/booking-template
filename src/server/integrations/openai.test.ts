import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const create = vi.fn();
vi.mock("openai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("openai")>();
  class FakeOpenAI {
    responses = { create };
    static APIError = actual.default.APIError;
    static APIConnectionError = actual.default.APIConnectionError;
  }
  return { default: FakeOpenAI };
});
const settings = { OPENAI_API_KEY: "sk-test", OPENAI_MODEL: "gpt-5-mini" };
vi.mock("@/lib/env", () => ({ env: () => settings }));
const { AssistantNotConfiguredError, classifyAssistantFailure, generateAnswer, isReasoningModel } =
  await import("./openai");
const { APIError, APIConnectionError } = (await import("openai")).default;

const call = () => generateAnswer({ instructions: "…", messages: [{ role: "user", content: "Wifi ?" }] });

describe("generateAnswer", () => {
  beforeEach(() => {
    create.mockReset();
    settings.OPENAI_MODEL = "gpt-5-mini";
  });

  it("returns the structured answer", async () => {
    create.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({ answer: "Réseau GuestAdam.", outcome: "answered" }),
    });
    await expect(call()).resolves.toEqual({ answer: "Réseau GuestAdam.", outcome: "answered" });
  });

  it("gives a reasoning model room to think, with a low effort", async () => {
    create.mockResolvedValue({ status: "completed", output_text: '{"answer":"Oui.","outcome":"answered"}' });
    await call();
    expect(create.mock.calls[0][0]).toMatchObject({ max_output_tokens: 4000, reasoning: { effort: "low" } });
  });

  it("sends no reasoning setting to other models", async () => {
    settings.OPENAI_MODEL = "gpt-4.1-mini";
    create.mockResolvedValue({ status: "completed", output_text: '{"answer":"Oui.","outcome":"answered"}' });
    await call();
    expect(create.mock.calls[0][0]).not.toHaveProperty("reasoning");
  });

  it("says when the answer was cut short", async () => {
    create.mockResolvedValue({
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output_text: "",
    });
    await expect(call()).rejects.toThrow("cut short (max_output_tokens)");
  });

  it("says when the output is not the expected JSON", async () => {
    create.mockResolvedValue({ status: "completed", output_text: "Bonjour !" });
    await expect(call()).rejects.toThrow("does not match the answer schema");
  });
});

describe("isReasoningModel", () => {
  it.each([
    ["gpt-5", true],
    ["gpt-5.1-mini", true],
    ["o4-mini", true],
    ["gpt-4.1-mini", false],
    ["gpt-4o", false],
  ])("%s → %s", (model, expected) => expect(isReasoningModel(model)).toBe(expected));
});

describe("classifyAssistantFailure", () => {
  const apiError = (status: number, code?: string) =>
    APIError.generate(status, { error: { message: "nope", code } }, undefined, new Headers());

  it.each([
    [apiError(401, "invalid_api_key"), "invalidKey"],
    [apiError(403), "forbidden"],
    [apiError(404, "model_not_found"), "unknownModel"],
    [apiError(429, "insufficient_quota"), "noCredit"],
    [apiError(429, "rate_limit_exceeded"), "rateLimited"],
    [new APIConnectionError({ message: "ENOTFOUND" }), "unreachable"],
    [new AssistantNotConfiguredError(), "notConfigured"],
    [new Error("boom"), "other"],
  ])("%s → %s", (error, reason) => expect(classifyAssistantFailure(error).reason).toBe(reason));

  it("tells an answer cut short from a malformed one", async () => {
    create.mockResolvedValue({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" } });
    expect(classifyAssistantFailure(await call().catch((error) => error)).reason).toBe("cutShort");
    create.mockResolvedValue({ status: "completed", output_text: "Bonjour" });
    expect(classifyAssistantFailure(await call().catch((error) => error)).reason).toBe("badAnswer");
  });
});

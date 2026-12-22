import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { rank } from "@/lib/search";
import { refine } from "@/lib/server/ai";
import { understand } from "@/lib/understand";

const day = "2026-12-22";
const says = (content: string, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => Response.json({ choices: [{ message: { content } }] }, { status })));
beforeEach(() => vi.stubEnv("AI_API_KEY", "test"));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const odd = "my nani is fasting, she finds til heavy";
it("drops chatter once the model has read the message", async () => {
  says('{"terms":[],"modes":["vrat"],"avoid":["Sesame"],"kind":null,"max":null,"maxHeat":null}');
  const before = understand(odd, day), after = await refine(odd, before);
  expect(rank(before, day).loose).toBe(true);
  expect(after).toMatchObject({ terms: [], modes: ["vrat"], avoid: ["Sesame"] });
  expect(rank(after, day).loose).toBe(false);
});
it("keeps saying it is a guess when the model read nothing", async () => {
  says('{"terms":[],"modes":[],"avoid":[],"kind":null}');
  expect(rank(await refine("qwerty zxcvb", understand("qwerty zxcvb", day)), day).loose).toBe(true);
});
it("never drops a limit the rules found", async () => {
  says('{"terms":["pickle"],"modes":[],"avoid":[],"max":900}');
  const text = "spicy thing under 300, allergic to peanuts";
  expect(await refine(text, understand(text, day))).toMatchObject({ max: 300, avoid: ["Peanut"], minHeat: 3 });
});
it("falls back to the rules when the model fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const wish = understand(odd, day);
  for (const [body, status] of [["{}", 401], ["not json", 200]] as const) { says(body, status); expect(await refine(odd, wish)).toEqual(wish); }
});

import OpenAI from "openai";
import { z } from "zod";

const RequestSchema = z.object({
  query: z.string().min(1),
  candidates: z.array(z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    text: z.string().min(1),
    kind: z.enum(["donor_receipt", "volunteer_reminder", "campaign_report"])
  })).min(1)
});

export type RerankRequest = z.infer<typeof RequestSchema>;
export type RankedResult = RerankRequest["candidates"][number] & { score: number };

type Envelope<T> = {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string };
  metadata?: unknown;
};

const client = new OpenAI({
  apiKey: process.env.INFRAI_API_KEY,
  baseURL: "https://api.infrai.cc/v1"
});

export function parseSearchRequest(body: unknown): RerankRequest {
  return RequestSchema.parse(body);
}

async function rerank(query: string, candidates: RerankRequest["candidates"]): Promise<RankedResult[]> {
  const payload = JSON.stringify({
    query,
    candidates: candidates.map((candidate) => candidate.text),
    top_k: candidates.length,
    model: "auto",
    vendor: "alibaba_intl"
  });
  let response: Response;
  let envelope: Envelope<{ ranked: Array<{ index: number; score: number }> }>;
  for (let attempt = 0; ; attempt += 1) {
    response = await fetch("https://api.infrai.cc/v1/ai/rerank", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.INFRAI_API_KEY ?? ""}`,
        "Content-Type": "application/json"
      },
      body: payload
    });
    envelope = await response.json() as Envelope<{ ranked: Array<{ index: number; score: number }> }>;
    if (response.status !== 429 || attempt === 4) break;
    const retryAfter = Number(response.headers.get("retry-after"));
    const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  if (!envelope.ok) {
    throw new Error(envelope.error?.message ?? envelope.error?.code ?? "Rerank request was rejected");
  }
  if (!envelope.data) throw new Error("Rerank response did not include data");
  return envelope.data.ranked
    .map((result) => ({ ...candidates[result.index], score: result.score }))
    .sort((a, b) => b.score - a.score);
}

export async function rankNonprofitContent(body: unknown): Promise<RankedResult[]> {
  const request = parseSearchRequest(body);
  await client.embeddings.create({
    model: "text-embedding-3-small",
    input: request.query
  });
  return rerank(request.query, request.candidates);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const body = JSON.parse(process.argv[2] ?? "{}");
  const ranked = await rankNonprofitContent(body);
  console.log(JSON.stringify({ results: ranked }, null, 2));
}

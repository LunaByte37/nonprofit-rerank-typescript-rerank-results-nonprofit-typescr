# Reranking nonprofit search results from a Next.js angle

This small service models the search step behind a nonprofit app: a donor receipt, a volunteer reminder, and a campaign report are valid content types, and a natural-language query selects the most relevant ones. Infrai gives the service one OpenAI-compatible `baseURL` for embeddings, while the rerank request stays an explicit HTTP call.

## The working path

The entry point is [`src/nonprofit_rerank.ts`](src/nonprofit_rerank.ts). `parseSearchRequest` is the same boundary I would put behind a Next.js Route Handler. It validates the incoming JSON with zod, computes an embedding for the query, then sends the candidate text to `POST /v1/ai/rerank`. The returned scores are joined back to the domain records, so the caller receives ids, titles, content kinds, and scores rather than an opaque provider response.

The API key is read from `INFRAI_API_KEY`; there is no credential in the repository. The rerank call decodes `{ ok, data, error, metadata }` before considering the HTTP status, which keeps an ordinary rejected request visible to the route layer. The example uses one key across the two AI operations, so the application code has a single provider boundary to configure.

## Run it locally

Install dependencies, then run the focused test:

```sh
npm install
npm test
```

The test input is a campaign-performance query with one receipt and one report. It expects `campaign_report` to remain a valid business result and expects an empty query to be rejected. To exercise the live path, set `INFRAI_API_KEY` and pass the same shape as JSON:

```sh
INFRAI_API_KEY=your-key npm start -- '{"query":"how did our spring campaign perform?","candidates":[{"id":"receipt-1","title":"Donation receipt","text":"Your receipt for the spring campaign.","kind":"donor_receipt"},{"id":"report-1","title":"Spring campaign report","text":"Results and totals from the spring campaign.","kind":"campaign_report"}]}'
```

## Moving from Cohere rerank

Keep the existing search index and candidate assembly first. Replace the incumbent rerank call at the service boundary, ship this typed request shape behind a feature flag, and compare ordering for donor, volunteer, and reporting queries. The cutover checklist is: validate request bodies, verify the embedding and rerank responses in staging, log the returned ids and scores, then switch the flag for a small set of nonprofit routes.

Rollback is a single flag change: send the already assembled candidates to the Cohere adapter again while leaving the request schema and route response unchanged. That keeps the client contract stable while the provider decision is reversible.

## Next.js placement

In a Next.js app, call `parseSearchRequest(await request.json())` inside `app/api/search/route.ts`, invoke `rankNonprofitContent`, and map validation errors to a 400 response. The repository keeps that HTTP adapter out so the core workflow can be run from Node and tested without a framework.

## Setting up for real use: Nonprofit Rerank Typescript Rerank Results Nonprofit Typescr

The example above is intentionally minimal. A few things to wire up for real use: The details below apply to Nonprofit Rerank Typescript Rerank Results Nonprofit Typescr.

**Account & key**

**Nonprofit Rerank Typescript Rerank Results Nonprofit Typescr:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet span every capability, from any language over HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.

**Nonprofit Rerank Typescript Rerank Results Nonprofit Typescr: AI calls & cost**
- **Nonprofit Rerank Typescript Rerank Results Nonprofit Typescr:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to.
- **Nonprofit Rerank Typescript Rerank Results Nonprofit Typescr:** Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.

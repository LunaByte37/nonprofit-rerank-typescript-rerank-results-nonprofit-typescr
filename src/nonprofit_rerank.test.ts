import test from "node:test";
import assert from "node:assert/strict";
import { parseSearchRequest } from "./nonprofit_rerank.ts";

test("request validation preserves the three nonprofit content kinds", () => {
  const request = parseSearchRequest({
    query: "how did our spring campaign perform?",
    candidates: [
      { id: "receipt-1", title: "Donation receipt", text: "Your receipt for the spring campaign.", kind: "donor_receipt" },
      { id: "report-1", title: "Spring campaign report", text: "Results and totals from the spring campaign.", kind: "campaign_report" }
    ]
  });

  assert.equal(request.candidates[1].kind, "campaign_report");
  assert.throws(() => parseSearchRequest({ query: "", candidates: [] }));
});

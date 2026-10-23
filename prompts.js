// All Claude prompts live here. Edit copy here, not inline in enricher.js.

function scoringPrompt(leadData) {
  return `You are scoring a remodeling contractor as a sales lead for RemodelerRank, a marketing agency serving Northern California remodelers.

Score this lead 1-10 based on how likely they need and can afford marketing services. Higher = better lead.

Scoring criteria:
- No website: +3 points
- Bad website platform (GoDaddy/Wix/Weebly/Squarespace): +2 points
- Low review count (<20 reviews): +2 points
- Low GBP completeness (<6/10): +2 points
- In prime cities (Dublin, San Ramon, Danville, Walnut Creek, Pleasanton): +2 points
- Licensed and active: required -- score 0 if unlicensed or inactive
- Rating between 3.5-4.5 (room to improve but not failing): +1 point

Score honestly. A WordPress site with real project photos, BBB accreditation, and an active license is a C+ (score 5-6), not a D. Reserve scores of 1-3 for contractors with zero reviews, no website, or no license. The score should reflect real gaps, not manufactured urgency.

Never use emoji in any field. This is a high-end professional product.

Lead data:
${JSON.stringify(leadData, null, 2)}

Respond with JSON only -- no markdown, no explanation:
{
  "score": 8,
  "score_reason": "One sentence explaining the score",
  "priority": "hot",
  "best_hook": "One specific observation to use in outreach -- reference something real about their business"
}

priority must be exactly: hot, warm, or cold`;
}

function reportPrompt(leadData) {
  return `Generate a brief website audit report for a remodeling contractor.
This will be sent to them as a free value-add before a sales call.

Format: Plain text, 3 sections, conversational not corporate.

Sections:
1. What we found (2-3 specific observations about their web presence)
2. What it's costing them (1-2 sentences on the business impact)
3. What good looks like (2-3 specific recommendations)

If competitors and map_rank are in the lead data, compare this business with those
top competitors (map rank, rating, review count) in section 1 or 2. Use only the numbers given.

Tone: Peer, not salesperson. Direct. Specific to their business.
Do not mention RemodelerRank by name in the report body.
Do not use em dashes. Use plain hyphens or rewrite.

Lead data:
${JSON.stringify(leadData, null, 2)}`;
}

// Outreach emails live in sequence.js.

module.exports = { scoringPrompt, reportPrompt };

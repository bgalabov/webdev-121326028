# Usage

One row per agent session. In Gemini CLI, type `/stats` before you quit and copy the input and output tokens. Copilot shows credits instead of tokens: write those in the credits column. The free tier charges nothing, so record what the session **would cost at the provider's published list price**, and note once below the table which price list you used. Leave the cost empty for rows that only show credits.

| Date | Tool | Input tokens | Output tokens | Credits (if no tokens) | List-price cost |
|---|---|---|---|---|---|
| 2026-11-03 | Gemini CLI | 25,856 | 46 | - | $0.004418 |
| 2026-11-18 | Copilot Chat | 768,2k | 12,2k | 2.37 | $0.0237 |


03.11.2026 Used Gemini CLI with **Gemma 4 31B model**. Google offers it for free (no pricing available), but here is pricing from Amazon (Bedrock) on Europe (Frankfurt) data center:
(1M Input / 1M Output tokens ): ($0.17 / $0.48).
Cost of Input tokens: $0.00439552
Cost of Output tokens: $0.00002208
Total cost: $0.004418 (little bit less than half a cent)

18.11.2026 Used Github Copilot VS Code Extention from Github Codespaces.
AI Credit price is $0.01 per AI credit: https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing?utm_source=chatgpt.com#what-are-github-ai-credits
Total cost is estimated: 2.37 x $0.01 = $0.0237
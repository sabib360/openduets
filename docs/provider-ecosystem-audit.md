# Provider ecosystem audit

**Audit date:** 2026-10-28  
**Scope:** Existing source, schemas, routes, renderer, focused tests, and verification documentation. This is an inventory of repository behavior, not a claim of live qualification against paid services. Provider APIs, CLI support, model availability, regions, and terms change; integrations must be checked against current official documentation before implementation.

## Summary

OpenDuets already has a dynamic instance registry and a broad set of model/agent adapters. The registry is built from `server/drivers/builtIn.ts`; the provider rail and model picker are driven by server-described configured instances, model catalogs, and availability. Unknown or invalid driver entries remain visible as unavailable shadows rather than crashing the whole configured fleet. Models may be selected per bot and thread, and model overrides persist independently of the conversation.

This is not yet a universal provider marketplace or a single typed catalog of every service in the prompt. The user-facing engine library primarily manages installed/configured instances; only a narrow OpenAI-compatible endpoint flow provides a general “add server” form. Adding the requested provider taxonomy as one feature would require multiple distinct protocols, authentication schemes, capability contracts, management UI, and safety reviews. A provider name in a gateway or model catalog does not qualify as an implemented native adapter.

## 1. Existing providers and integrations

### Chat and coding-agent drivers

The built-in registry currently contains 23 driver kinds:

| Driver kind | Integration and existing coverage |
| --- | --- |
| `claudeAgent` | Claude Code process driver; account/login and Anthropic API-key modes; CLI model catalog; native session, tools, permissions, images, and account flows. Claude API keys go through Claude Code, not a separate Anthropic Messages HTTP driver. |
| `codex` | OpenAI Codex CLI/app-server driver; separate Codex login and an explicitly separate ChatGPT-plan OAuth/catalog path; Responses/app-server protocol, model catalog, tools, device authorization, image generation events, and scoped configuration. |
| `grok` | xAI hosted API over the shared OpenAI chat-completions runtime, with its own key, endpoint, model list, retry/error behavior, and request mapping. |
| `grokAgent` | xAI/Grok CLI through ACP; device authorization and CLI-specific configuration/model behavior. |
| `geminiAgent` | Gemini CLI through ACP. The implementation notes that current CLI access is enterprise-oriented; consumer account coverage is through Antigravity instead. |
| `antigravityAgent` | Google Antigravity managed/runtime ACP adapter, including managed installation and browser authentication. |
| `kimiAgent` | Moonshot/Kimi Code CLI through ACP; local provider/model catalog and local model injection support. |
| `droidAgent` | Factory Droid through ACP; model, authentication, and approval mappings. |
| `cursorAgent` | Cursor agent through ACP, with account/runtime handling and model support. |
| `opencodeGo` | OpenCode ACP adapter and OpenCode model catalog/key support. OpenCode exposes many upstream providers through its own configuration; they remain OpenCode routes, not separate OpenDuets drivers. |
| `qwenAgent` | Qwen Code ACP adapter, model discovery, and CLI-specific approval mapping. |
| `hermesAgent` | Hermes ACP adapter, including its own configured provider/model handling. |
| `clineAgent` | Cline ACP adapter, Cline-managed provider and OAuth settings, and isolated MCP configuration. |
| `deepseekAgent` | DeepSeek Harness ACP adapter; key handling, native model discovery, and selected local-model injection. |
| `customAcp` | User-specified ACP-speaking CLI over stdio. Discovers model/config options from the agent, confirms variant selection, and denies tool/permission requests during isolated discovery. |
| `piAgent` | pi coding-agent CLI adapter; provider/model discovery and local catalog support. |
| `openai-compat` | Shared OpenAI chat-completions adapter for OpenRouter, OpenAI API, named custom gateways, and compatible hosted/local inference servers. Supports multiple configured instances, per-instance endpoint/key/model configuration, `/models` discovery, tools, streaming, and image input where transport/model allow it. |
| `mistral` | Mistral API-specific endpoint, key, model discovery, content parsing, and chat request mapping over shared chat runtime. |
| `cerebras` | Cerebras API-specific endpoint, key, model discovery and context metadata, plus chat request mapping. |
| `groq` | Groq API-specific endpoint, key, model filtering/discovery and chat request mapping. |
| `meta` | Meta Muse API-specific endpoint, key, catalog and model handling over shared chat runtime. |
| `minimax` | MiniMax API-specific endpoint/key and chat/reasoning payload handling. |
| `museCode` | Meta Muse Code agent/CLI integration, distinct from the Meta hosted API driver. |

Native and ACP drivers represent coding-agent runtimes, not interchangeable direct inference APIs. `customAcp` supports additional agents only when they implement the ACP stdio contract; it is not a generic adapter for arbitrary CLI output formats.

### Provider families available through compatible gateways

`openai-compat` is the main extensibility path for providers whose endpoint genuinely implements the supported OpenAI chat-completions contract. The default instance uses OpenRouter, and the application also creates dedicated OpenAI and OpenRouter API-key instances. Arbitrary named endpoint instances have their own base URL and key. The shared configuration supports an OpenRouter upstream pin with `allow_fallbacks: false`; provider selection is not silently delegated to an unspecified upstream.

This route can cover many hosted and local services when their exact endpoint, request/response, tool-call, streaming, and image behavior is compatible. The model catalog does not certify that every listed model supports tools, images, or computer use. Local runtimes such as Ollama's OpenAI-compatible endpoint, llama.cpp server, LM Studio, vLLM, LocalAI, TGI, and SGLang can be configured as endpoints; OpenDuets does not currently ship a separate native driver for each runtime. Ollama's native API is not the same as its OpenAI-compatible endpoint.

### Specialized services and separate integration types

- **MCP:** configured stdio and remote HTTP/SSE servers, with separate MCP OAuth/session handling. MCP servers provide tools/resources; they are not chat inference providers.
- **Connected apps:** Composio manages app connections and tool routing with account/scopes and separate service configuration.
- **Voice:** text-to-speech includes ElevenLabs, Fish Audio, system voices, local Chatterbox, and xAI paths; OpenAI Live calls are configured separately. These capabilities are not part of `ProviderDriver` model selection.
- **Image generation:** avatar generation supports OpenAI, xAI, and one configurable compatible image endpoint. This is separate from chat image input and not a general image-generation provider registry.
- **Computer use:** computer tools are separately permissioned integrations and are only advertised to drivers declaring the relevant capability.
- **Search/research:** web search and research services are exposed as tools/integrations rather than model providers. They do not imply a general service catalog for Tavily, Exa, Firecrawl, or every search API.

No general provider-driver surface was found for video-generation jobs, embeddings/reranking, provider-neutral audio transcription/speech-to-speech, OCR, moderation, or arbitrary structured extraction. Some models or third-party tools may offer these independently, but the chat driver does not make them supported OpenDuets capabilities.

## 2. Implemented, partial, and missing capabilities

### Implemented

- **Extensible runtime registry:** `BUILT_IN_DRIVERS` is the single registration list consumed by `ProviderRegistry`. Per-driver `decodeConfig`, `defaultConfig`, `models`, `metadata`, `install`, instance creation, and adapter capabilities are the existing extension points.
- **Failure isolation:** unknown drivers and decode/create failures become unavailable shadow entries with a reason. Missing credentials commonly yield an unavailable provider snapshot with actionable Settings/environment guidance. A failure in one instance need not prevent sibling instances loading.
- **Dynamic selection of configured instances:** `configuredModelInstances` and `railProviders` operate on the server-returned instance list. Available model catalogs populate the picker; account families intentionally coalesce Claude and OpenAI sign-in instances in the rail. Provider labels, account-family grouping, and some setup/key workflows still contain provider-specific UI logic.
- **Per-agent and per-thread selection:** bot defaults and thread selections use instance ID plus model ID, with optional effort/opaque variants; thread/model switching and capability validation are covered by tests and the verification recipes.
- **Dynamic model discovery in selected drivers:** providers with supported catalog endpoints or ACP/session catalogs refresh their model options. Several retain static/configured catalogs when remote discovery fails. Custom ACP discovery is bounded, isolated, and does not execute the agent's tools.
- **Explicit automatic recovery:** `automaticRecovery.backup` is a single explicit model selection. Recovery is opt-in, only occurs for proven pre-prompt failures, is limited to one safe attempt, and checks workspace/tool/attachment compatibility. This is not general cross-provider failover and is not an implicit network retry policy.
- **Protocol separation:** OpenAI-compatible chat, native CLI/app-server integrations, ACP agents, and MCP tool servers have distinct runtime boundaries.
- **Capability and permission gates:** adapters expose actual selected capability fields (images, MCP surfaces, computer tools, model variants, effort, etc.). Coverage tests tie the built-in list to tool-scope support so adding a driver requires accounting for its policy behavior.
- **Credential boundaries:** provider keys are mapped per instance/family; child processes generally strip unrelated provider and workspace credentials. API-key and provider status routes expose safe metadata rather than keys. Config files are written with restrictive mode, though many saved credentials remain plaintext in the local config file as documented.

### Partially implemented

- **Provider discovery/catalog:** `server/model-catalog/` bundles and trims models.dev data for catalog-related flows; OpenCode and compatible endpoints can discover upstream models. There is no central typed provider descriptor catalog that powers a universal browse/add/configure/test UI, and a model catalog entry is not proof that an OpenDuets adapter exists.
- **Endpoint configuration:** multiple named OpenAI-compatible endpoints can be added and removed from Settings, but the form requires a key, has no general connection-test operation, and supports only a limited configuration surface. Keyless local endpoints can be configured through instance configuration, but are not fully represented by that add-server flow. Endpoint validation strips userinfo/query/fragment and rejects non-HTTP(S), but deliberately permits HTTP for local endpoints.
- **Connection and error status:** setup, missing-login/key states, provider snapshots, model refresh, and selected provider error classification exist. Error normalization and diagnostics differ by adapter; there is no uniform status contract for every protocol or service class.
- **Model catalog lifecycle:** selected drivers load/cache catalogs and retain successful options on some refresh failures. A common cache TTL/staleness/pagination contract is not part of the provider driver interface and is not uniformly implemented.
- **Endpoint safety:** image/computer operations enforce HTTPS for remote compatible endpoints and disallow image-request redirects. Other compatible text/model requests may use ordinary HTTP or follow redirects. There is no general DNS/IP-based SSRF policy for arbitrary endpoints; local-network inference is an intentional use case and requires a deployment-aware policy rather than simply blocking private addresses.
- **Provider extensibility UI:** the engine settings surface renders configured instances, and the picker rail renders eligible catalog-bearing instances. Adding providers still depends on config/default fleet entries, driver metadata, setup components, key flows, provider marks/labels, and sometimes localized strings. This is not fully metadata-driven.
- **Fallback:** one explicitly configured, capability-checked pre-start backup exists. There is no general user-managed ordered provider fallback list, capability-based routing policy, or gateway-independent cross-provider fallback. This limitation prevents unexpected provider/data-sharing or billing changes.

### Not implemented as first-party OpenDuets chat drivers

The repository does not show dedicated OpenDuets inference drivers for the full evaluation list: Google Gemini API/Vertex AI, Azure OpenAI, DeepSeek hosted API, Cohere, AI21, Bedrock, Hugging Face Inference, NVIDIA NIM, Perplexity chat, Together, Fireworks, DeepInfra, Replicate, Novita, SiliconFlow, Hyperbolic, Lepton, Nebius, OVHcloud, Scaleway, IBM watsonx, Databricks, Cloudflare Workers AI, Alibaba DashScope, Tencent, Baidu, Volcengine, Yi/01.AI, Vercel AI Gateway, Portkey, Helicone, Kong, or other protocol-specific gateways. Some may be reachable through OpenRouter, OpenCode, or a compatible endpoint; that is compatibility-by-route, not dedicated native support.

Nor were independent OpenDuets CLI adapters found for Claude Code alternatives such as GitHub Copilot CLI, Aider, Goose, Continue, Roo Code, or Amazon Q Developer. A supported ACP implementation may connect via `customAcp`; otherwise a verified adapter would be needed. An integration must respect the provider's supported authentication, terms, and runtime contract.

## 3. Authentication and protocol support

| Mechanism/protocol | Existing use |
| --- | --- |
| API keys | Dedicated API drivers and OpenAI-compatible instances; selected keys are injected to the matching driver. Keyless compatible endpoints are possible by configuration, depending on endpoint behavior. |
| Existing CLI login | Claude Code, Codex, Cursor, OpenCode, Kimi, Qwen, Cline, Hermes, Droid, pi, and other local agent CLIs as their own integration permits. |
| Device/browser auth | Codex device auth, Grok CLI device auth, Antigravity browser auth, ChatGPT-plan auth where allowed, and MCP OAuth flows. Exact flow availability is provider-specific. |
| ACP over stdio | Native managed/provider ACP drivers and `customAcp`; JSON-RPC requests, session model/config controls, permission requests, and notifications use ACP-specific handling. |
| OpenAI chat completions | Shared `openai-compat`, Grok, Mistral, Cerebras, Groq, Meta, and MiniMax implementations, with provider-specific request/error/model mapping where needed. |
| OpenAI Responses/app-server | Codex's native app-server flow; not the same as chat-completions compatibility. |
| MCP | Tool/resource connectors over stdio and remote HTTP/SSE; OAuth is a separate connector flow. MCP is not an LLM fallback protocol. |

The shared configuration schema accepts instance entries with a string driver, optional environment, access category, and JSON config; the individual driver decoder is responsible for validating its config. Top-level schemas and route handling map provider credentials and explicit `automaticRecovery`. Environment fallback is deliberately provider-specific rather than a universal “try any available key” rule.

## 4. Duplicate and overlapping adapters

- `OpenAICompatDriver` is the reusable generic adapter; Grok, Mistral, Cerebras, Groq, Meta, and MiniMax share `openai-chat.ts` but have dedicated driver kinds because their endpoints, models, errors, or payload details differ.
- `ClaudeDriver` and `CodexDriver` are coding-agent process integrations; Claude's API-key mode and Codex/ChatGPT plan/API modes are not interchangeable with their CLI subscription logins.
- `GrokDriver` and `GrokAgentDriver` intentionally separate hosted API from Grok CLI/ACP.
- `MetaDriver` and `MuseCodeDriver` intentionally separate hosted Muse inference from Muse Code agent execution.
- OpenCode may expose providers also supported by native OpenDuets drivers. Users can therefore have overlapping routes/catalogs, but these are not duplicates at the protocol implementation level.
- Custom ACP and OpenAI-compatible endpoints are generic protocol adapters. Additional native adapters should be added only where the protocol/config/auth behavior materially differs, not to duplicate a gateway alias.

## 5. Compatibility and security risks

1. **API drift and catalog staleness:** model IDs, availability, regions, tiers, and payload fields change. Current static lists and provider catalog snapshots can lag; model discovery is preferable where the official endpoint is safe and useful. No live paid API qualification was performed for this audit.
2. **Compatible is not identical:** providers often accept a subset or variation of OpenAI chat-completions. Tool schema, streaming usage, reasoning, image content, context window, response-format, and error behavior must be tested separately. A successful `/models` response does not prove turn compatibility.
3. **Custom endpoint network reachability:** supporting Ollama and other local services means private/loopback hosts may be intentional. Configurable endpoints can also reach sensitive network services. Endpoint operations need explicit deployment-aware SSRF protections, redirect behavior, and clear warnings; indiscriminate private-address blocking would break local runners.
4. **Credential transport:** keys for configured endpoints must be scoped to the intended instance and never inherited by unrelated CLI/provider children. Plaintext local config storage is an existing documented limitation; do not return secrets in renderer metadata or errors.
5. **Fallback and data boundaries:** an ordered fallback across vendors changes who receives prompts and may incur separate charges. Current automatic recovery avoids silent general fallback and excludes failures where work may have started. A future fallback design needs explicit user policy and compatible capability/privacy checks.
6. **Capability claims:** tool, computer-use, image, audio, and generation support must be declared only when the adapter implements and tests the operation. Chat generation must not imply embedding, reranking, transcription, or media-generation support.
7. **ACP variability:** ACP implementations differ in model selection, variants, approval/session behavior, authentication and advertised capabilities. Custom ACP discovery is deliberately isolated, but normal turns still rely on the agent honoring the ACP contract and the driver-specific approval integration.
8. **Provider labels and families:** some renderer labels, API key forms, sign-in coalescing, icons, and account management are still hardcoded for recognized families. New metadata alone will not necessarily provide polished setup/authentication UI.

## 6. High-value gaps

1. A central **typed driver/provider metadata view** derived from the existing registry—driver ID, integration kind, category, docs, auth/setup hints and implemented capabilities—could remove duplicated labels without replacing the runtime registry. It must distinguish driver support from provider catalog entries and configured instances.
2. Improve the existing **OpenAI-compatible endpoint management** for keyless local servers, validate/test connection status, manual model selection, and clear local/offline notices. Keep configuration and credentials server-side and maintain the intentional local-network use case.
3. Define reusable **protocol adapter qualification tests** for OpenAI-compatible model listing, chat payload/stream/tool parsing, image gating, endpoint errors, and safe key/redirect handling; similarly retain ACP conformance fixtures for dynamic models and permissions.
4. Add high-value **native direct APIs** only after official protocol/auth/model endpoints and terms are checked. Potential candidates include Anthropic Messages and Google Gemini/Vertex; these are distinct protocols and should not be mislabeled as OpenAI-compatible.
5. Add separate specialized capability interfaces only when the product needs them: image/video async jobs, speech/transcription, embeddings/reranking, and search/research services. Keep tools and MCP services separate from inference providers.
6. Extend provider-neutral status/error metadata and model catalog freshness only where existing driver boundaries can express it without making the renderer receive secrets or unsafe upstream details.

## 7. Prioritized implementation phases

1. **Keep the current registry authoritative:** expose safe driver descriptors from the built-in registry where needed; avoid a second provider list that can diverge. Add tests that registration, display metadata and capability declarations remain aligned.
2. **Strengthen compatible endpoints:** support intentional keyless local setup, validate endpoint scheme/host policy per desktop/local/hosted mode, add a safe test/health action and actionable missing/offline states, and verify custom model retention/discovery. Review redirects and response redaction with isolated mocks.
3. **Improve metadata-driven UI incrementally:** render available configured drivers and their actual capabilities/setup links from safe server metadata; preserve specialized account/auth components where required. Do not imply arbitrary providers are installable just because a catalog knows their names.
4. **Qualify one native hosted API at a time:** select based on demand and official API fit, implement request, streaming, tool, model, auth, error and capability tests, and add docs. Keep CLI/agent products separate from hosted APIs.
5. **Local runtime and agent coverage:** continue supporting compatible local HTTP endpoints and ACP CLIs through their protocols; implement native runtime-specific health/discovery only when it provides behavior the generic path cannot safely offer.
6. **Specialized services:** only after defining typed operation-specific contracts, add media jobs/audio/embeddings/reranking/research adapters independently from chat.
7. **Security and regression qualification:** apply provider-specific secret redaction and endpoint trust policies; verify each server/conversation mutation with the isolated fake-engine workflow in `docs/verification/README.md`.

## Verification evidence and limits

The audit inspected `server/drivers/builtIn.ts`, driver implementations and tests, `server/contracts.ts`, `server/config.ts`, `server/harness/registry.ts`, instance routes and tests, `src/lib/engine-rail.ts`, `src/components/ModelPicker.tsx`, `EngineLibrary.tsx`, `EnginesSettings.tsx`, `OpenAiCompatServers.tsx`, provider-related docs, and the verification map. Existing focused evidence includes driver tests for OpenAI-compatible, Grok, Mistral, Cerebras, Groq, Meta, MiniMax, Claude, Codex, ACP, local model injection, and registry failure isolation. Provider workflow recipes include custom ACP models, recovery, Claude/Codex account flows, provider recovery, and avatar providers.

This document-only audit does not prove live access to paid providers, current model availability, production DNS/SSRF behavior, or a complete renderer walkthrough. The full `pnpm test` suite includes isolated project tests and unrelated packages; completion results are reported separately from this inventory.
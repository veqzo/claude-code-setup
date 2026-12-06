# Configure Paseo Plugins

In Paseo, select the host where the agent runs and open **Settings → Plugins**. Plugin settings apply per host. The values below were verified on Windows.

Smart Session and Progress were removed on 2026-12-02. Ticket comments, `/handoff`, and handoff in `agent-policy` replace them.

## Turn Speed 1.4.2

Keep these defaults. They show the current output rate during work and keep the input bar clean when agents are idle.

| Setting | Recommendation |
| --- | --- |
| Speed basis · Live smoothing window | **Live decode · 2 s** |
| Show pills for idle agents · Cache hit rate in the pill | **Both off** |
| Token format · Cache read accounting | **1.2k · Auto** |
| Manual chars per token · Implausible rate limit | **Off (auto) · 400 tok/s** |

Open the speed pill during a reply for wait time, token, and cache details. **≈** marks estimated values. No provider changes are needed. [Turn Speed by Bogdan Yanysh in the plugin registry](https://paseo.sh/plugins/drenalol/turn-speed)

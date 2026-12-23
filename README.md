# Kudos Jar 🫙

A public jar of thank-yous on BOT Chain. Pick a person, choose a sticker, write a note, and it drops into their jar for everyone to read.

**Contract (BOT Chain mainnet, chain 677):** _not deployed yet, paste the address here_

| Folder | What it is |
| --- | --- |
| `contracts/` | `KudosJar.sol` (Solidity ^0.8.20, evmVersion paris) |
| `web/` | The site: `/`, `/app`, `/jars`, `/j/:address`, `/w/:tag`, `/privacy` (Vite, ethers v6, GSAP) |
| `worker/` | Cloudflare Worker: `POST /kudos/warm` and `/kudos/check`, using Claude |
| `test/` | Contract and worker tests |

## Try it locally

```bash
npm install
npm test
npm run chain     # local chain with sample notes, prints the contract address
VITE_CONTRACT_ADDRESS=0x… VITE_RPC_URL=http://127.0.0.1:8545 npm run dev
```

## Go live

1. **Contract.** Run `npm run compile && npm run dev`, open `http://localhost:5173/deploy.html` and deploy with MetaMask, testnet (968) first, then mainnet (677). In Remix, use compiler 0.8.28, evmVersion `paris`, optimizer 200 runs. Or put `PRIVATE_KEY` in `.env` and run `npm run deploy:testnet` / `npm run deploy:mainnet`. The deploying wallet becomes the curator.
2. **Worker.** In `worker/wrangler.toml`, add your site's origin to `ALLOWED_ORIGINS`. Then, inside `worker/`:
   ```bash
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler deploy
   ```
3. **Addresses.** Set `CONTRACT_ADDRESS` and `WORKER_URL` in `web/src/config.js`, and the contract address above.
4. **Site.** Push to GitHub, set Settings → Pages → Source to "GitHub Actions", and add your custom domain there.

## Good to know

- Notes are limited to 280 **bytes**. Accents and emoji count for more than one.
- Names aren't on-chain. A nickname is saved in the visitor's browser and travels in jar links (`?n=Nina`).
- Hiding a note removes it from the site and the counts. The original transaction stays public.
- Moderation runs in the app, not the contract. Someone calling the contract directly skips it, which is what `curatorHide` is for.
- If the AI worker is down, the sender's original words still go through.
- The worker uses `claude-opus-5-6`; change `MODEL` in `wrangler.toml` to use another. Opus 5.6 requires 30-day data retention on your Anthropic account.

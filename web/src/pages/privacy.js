import { h } from '../dom.js';

export default function privacy() {
  const b = (t, p) => [h('h2.h4', t), h('p', p)];
  return h('section.white.top-pad.prose', h('div.wrap', h('h1.h2', 'Privacy'),
    b('Notes are public and permanent', 'A kudos stores your wallet address, the recipient’s address, the sticker, the note, the community tag and the time on BOT Chain. Anyone can read it. Nobody can delete it, including us. Don’t put private details in a note.'),
    b('Hiding a note', 'The person who received a note can hide it, and so can the curator. It disappears from this site. The original transaction stays on the chain.'),
    b('The AI helper', 'When you ask for a warmer version, or press Send, the text and sticker go to our worker and to Anthropic’s Claude API to rewrite or check it. Your wallet address isn’t included. The worker doesn’t store notes.'),
    b('On your device', 'Nicknames you give people stay in this browser. A jar link you share includes the nickname, so whoever opens it sees that name.'),
    b('Everything else', 'There are no accounts, ads or analytics. The site reads BOT Chain through its public RPC, which can see your IP address like any website you visit.')));
}

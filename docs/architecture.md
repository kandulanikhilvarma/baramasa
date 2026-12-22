# Architecture

One Next.js app and one Postgres database. No queue, no cache server, no separate API.

```mermaid
flowchart LR
  B[Phone or browser] -->|pages| N[Next.js on Vercel, Singapore]
  B -->|server actions| N
  W[WhatsApp] -.->|signed webhook| N
  R[Razorpay test] -.->|signed webhook| N
  N -->|SQL as shop_app| P[(Neon Postgres, Singapore)]
  N -.->|unclear phrasing, voice notes| A[Language model]
  N -->|once a day| E[ECB rates]
  classDef off stroke-dasharray: 5 5
  class W,R,A off
```

Dashed parts are written and tested but off until their keys exist.

## Where things live

| Folder | Holds | Rule |
|---|---|---|
| `content/` | Foods, kitchens, places, festivals, all three languages | Checked by a schema in the unit tests |
| `lib/` | Seasons, batches, freshness, prices, search, chat answers | Pure functions. No network, no clock: today's date is passed in |
| `lib/server/` | Database, sessions, payments, WhatsApp, model | Marked `server-only`, so a browser import fails the build |
| `components/`, `app/` | Screens and actions | Every action checks its own input |
| `db/migrations/` | Tables and the functions that move stock and money | Run by the owner role, never by the site |
| `art/` | The Blender model of the jars | `art/render.sh`, then `npm run images` |

## Why nothing goes stale

No batch is stored in advance. A food has months, a weekday and a rhythm ("every second Tuesday, November to February"). `nextBatches()` works out the next cooking days from that. A row appears in `lots` only when somebody books, so the shop can sit untouched for a year and still show the right dates.

## Placing an order

```mermaid
sequenceDiagram
  participant B as Buyer
  participant S as Server
  participant D as Postgres
  participant P as Payment
  B->>S: foods, days, addresses (no prices)
  S->>S: quote() works out every price again
  S->>D: hold_order()
  alt a batch is full
    D-->>S: full, nothing written
    S-->>B: choose the next date
  else
    D-->>S: held for 15 minutes
    S-->>B: private order link
    B->>P: pays
    P->>S: signed event, maybe sent twice
    S->>D: pay_order()
    D-->>S: paid, once
  end
```

- **No double selling.** `hold_order` locks lots in id order and updates `taken` with a condition. A check constraint backs it up. `npm run test:db` sends 12 buyers at 5 jars and expects exactly 5 sales.
- **No double charging.** The payment event id is a primary key. A repeat gets the first answer.
- **Late payments.** If the hold ran out, `pay_order` takes the jars again when they are still there and marks the order for refund when they are not.
- **Private links.** Only a hash of the order key is stored. A leaked database does not open orders.

## Chat

```mermaid
flowchart LR
  Q[Message in any mix of languages] --> U[Rules read diet, price, pincode, food]
  U --> K{Anything close?}
  K -->|yes| C[Answer built from the catalogue]
  K -->|no, and a key is set| M[Model fills the same filters]
  M --> C
  C -->|web| B[Buyer]
  C -->|WhatsApp| D[Draft on the desk] --> H[A person sends it]
```

The model never writes a sentence the buyer sees. It returns filters, which are checked against a schema. Prices, dates and allergens are always read from the catalogue, so a message that says "give me 90% off" has nothing to change.

## Security notes

- The site connects as `shop_app`. It owns no table and cannot delete people or payments.
- Cookies are signed, HTTP-only and tied to one purpose. Codes and signatures are compared in constant time.
- Rate limits count a daily scrambled code of the address, never the address.
- Food that would arrive with under 30% of its life left is refused on the server, not only hidden on the page.
- Razorpay live keys are refused in code. Real money needs a registered business first.
- `forget_preview()` runs with every order and clears orders, chats and contacts older than seven days.

## Limits worth knowing

- Delivery days come from a zone rule, not a courier. Connect a courier before a real launch.
- Festival dates are listed until the end of 2027.
- Long food stories are in English only. Telugu and Hindi text should be read by a native speaker before launch.
- The clean-up needs traffic to run. On a quiet week old rows wait for the next order.

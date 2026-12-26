https://github.com/user-attachments/assets/1fa919fa-58b7-4b16-b057-183256b4557b

<p align="center"><a href="https://baramasa-food.vercel.app/#film">Watch the film on the site</a></p>

# Baramasa

**Food from small Indian kitchens, in its month.** Mango pickle in May. Date-palm jaggery only when mornings are cold. You book a jar before it is cooked, and see the day it reaches your pincode.

**[Open the site](https://baramasa-food.vercel.app)** &nbsp; [Architecture](docs/architecture.md) &nbsp; [Switching on AI, payments and WhatsApp](docs/keys.md)

> A working preview. The shop runs from search to delivery on a real database. The kitchens are samples, payment is a test, and nothing is shipped. The site says so on every page.

![Home page: a search box that asks what you feel like eating, and the December jar](docs/images/home.webp)

The name is from *barahmasa*, songs from north India that walk through the twelve months. The page takes the colour of the current month, and the jar on it opens.

## What it does

| | |
|---|---|
| **Ask in your own words** | Type or speak English, Telugu, Hindi, or a mix. "Sattvic sweets under 500 to Pune" becomes diet, price and pincode, each shown as a chip you can remove. |
| **Batches, not stock** | Each food has a season, a cooking day and a fixed number of jars. Dates are worked out from the calendar, so nothing goes stale. |
| **Honest freshness** | If food would reach you with under 30% of its life left, the shop refuses the sale and says why. |
| **Diet that fits India** | Sattvic, Jain, Ekadashi and vrat, no dairy. Everything is vegetarian and has no egg. |
| **Gifts for a scattered family** | Several addresses in one order, a card for each person in one of six languages, price left out, and a check that it lands before the festival. |
| **Jar passport** | Who cooked it, where, on what day, with what, and how long it keeps. The person who gets a gift can open it too. |
| **A person when you want one** | Chat answers come from the catalogue. Ask for a person and it goes to the maker desk. WhatsApp replies wait there for approval. |
| **One jar a month** | 3, 6 or 12 months, paid once. No auto-debit. Skip any month. |
| **Also** | A map of 60 food towns, a season calendar, tastings, shareable shelves, reviews only from delivered orders, sign-in by passkey, and price drops measured against the lowest price of the last 30 days. |

![Four phone screens: Telugu home, search, chat, gift card](docs/images/phone.webp)

| Choosing a batch | The taste map |
|---|---|
| ![Product page with batch dates and freshness](docs/images/batch.webp) | ![Map of India drawn as dots, one for each food town](docs/images/map.webp) |

## How it is built

```mermaid
flowchart LR
  B[Browser] --> N[Next.js 16 on Vercel]
  N --> P[(Neon Postgres)]
  N -.-> A[Language model]
  N -.-> R[Razorpay test]
  W[WhatsApp] -.-> N
  classDef off stroke-dasharray: 5 5
  class A,R,W off
```

Dashed parts are written and off until their keys are added.

- **Stock and money live in Postgres functions.** Twelve buyers racing for five jars get exactly five sales. The same payment sent three times counts once.
- **The model never writes facts.** It can only turn a message into filters. Prices, dates and allergens are read from the catalogue.
- **The site cannot harm its own database.** It signs in as a role that owns no table and cannot delete people or payments.
- **Every picture is modelled.** Twenty jars built in Blender by [one script](art/jars.py). No stock photos and no faces on made-up names.
- **The film is made by scripts too.** [`art/film`](art/film) reads one script for the voice, the pictures, the captions and the transcript. The screens in it are taken from the running site, and it stops if the site no longer says what the voice says. The voice is synthetic ([Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0) and the music is worked out from numbers.

More in [docs/architecture.md](docs/architecture.md).

## Run it

Needs Node 22 or newer and a Postgres database on [Neon](https://neon.com).

```bash
npm install
cp .env.example .env.local   # fill in the "Needed" and migration lines
npm run db:migrate
npm run dev
```

| Command | Does |
|---|---|
| `npm run check` | Contrast, types, lint, unit tests, build, page weight |
| `npm run test:db` | Races buyers for jars on your database, then removes its rows |
| `npm run e2e` | Buys, gifts and chats in Chrome on desktop and phone sizes, and checks 20 pages with axe |
| `npm run images` | Turns Blender renders into web images |
| `node art/film/make.mjs` | Draws the film. The top of the file says what to run before it |

## Folders

```
app/          pages, server actions, two webhooks
components/   screens in parts
content/      foods, kitchens, places, festivals, three languages
lib/          season, freshness, price and search rules, all pure functions
lib/server/   database, sessions, payments, WhatsApp, model
db/           migrations
art/          Blender model of the jars
tests/        unit, database, browser
docs/         architecture, keys
```

## Not done yet

- Telugu and Hindi need a native reader. Long food stories are in English only.
- Delivery days come from a zone rule, not a courier.
- Real sales need food licences and a registered business. See [the licences page](https://baramasa-food.vercel.app/licences).

## Credits

Designed and built by [Ruruma](https://ruruma.me). Playfair, Anek and Tiro are under the SIL Open Font License. Festival dates are from [Templepedia](https://templepedia.in/hindu-festival-calendar-2027/). Code is under the [Apache License 2.0](LICENSE).

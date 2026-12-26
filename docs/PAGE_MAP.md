# Page Map — approval prototype

Route manifest: `src/data/routes.js`. Primary nav derives from routes marked `nav`.
All routes currently render the labelled pending view; homepage stays outside the inner-page design task and its approved reference is locked/pending.

| # | Template | Proposed path | Route id | Status |
|---|---|---|---|---|
| — | Home (locked) | `/` | `home` | Pending approved homepage reference |
| 1 | Shop | `/shop` | `shop` | Pending design/assets/data |
| 2 | Category | `/shop/:category` | `category` | Pending |
| 3 | Product | `/product/:slug` | `product` | Pending |
| 4 | Compatibility | `/find-my-bike` | `find-my-bike` | Pending |
| 5 | Configurator | `/configure` | `configure` | Pending |
| 6 | Merchandise | `/merchandise` | `merchandise` | Pending |
| 7 | Search | `/search?q=…` | `search` | Pending |
| 8 | Wishlist | `/wishlist` | `wishlist` | Pending |
| 9 | Cart | `/cart` | `cart` | Pending |
| 10 | Checkout | `/checkout` | `checkout` | Pending |
| 11 | Confirmation | `/order-confirmation` | `order-confirmation` | Pending |
| 12 | Auth | `/login`, `/register`, `/reset-password` | `login`, `register`, `reset-password` | Pending |
| 13 | Account | `/account`, `/account/:section` | `account`, `account-section` | Pending |
| 14 | Support | `/support`, `/contact`, `/faq` | `support`, `contact`, `faq` | Pending |
| 15 | Policies | `/policies/:slug`, `/warranty` | `policies`, `warranty` | Pending |

Unknown paths → explicit not-found state (`Page not found`), never a substitution.

Primary nav (placeholder order): Shop `/shop` · Find My Bike `/find-my-bike` · Configure `/configure` · Merchandise `/merchandise` · Support `/support` · Cart `/cart`.
Existing URL contracts may differ; map them rather than renaming silently.

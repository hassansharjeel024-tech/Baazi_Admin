# Baazi Admin — Remaining Backend APIs Spec

**For:** Backend team  
**From:** Admin Frontend  
**Date:** 2026-11-17  
**Auth:** Admin Bearer token  
**Required header on every request:** `platform: web`

---

## Common response envelope

```json
{
  "success": true,
  "message": "…",
  "data": { }
}
```

## Common graph period query

| Param | Values | Default |
|-------|--------|---------|
| `period` | `weekly` \| `monthly` \| `yearly` | `weekly` |

---

# A) Already LIVE graph APIs (reference — do not change contracts)

## A1. Dashboard overview
`GET /graph/v1/overview?period=weekly`

```json
{
  "success": true,
  "message": "Dashboard overview fetched successfully",
  "data": {
    "period": "weekly",
    "games": [
      { "name": "Snake", "value": "14.2k", "pct": 70, "color": "#B4C5FF" }
    ],
    "platform_breakdown": {
      "segments": [
        { "label": "iOS", "pct": 45 },
        { "label": "Android", "pct": 25 },
        { "label": "Web", "pct": 15 },
        { "label": "Other", "pct": 15 }
      ],
      "highlight_label": "iOS",
      "highlight_pct": 45,
      "arc_pct": 75
    }
  }
}
```

## A2. Prize pool
`GET /graph/v1/prize-pool?period=weekly`

```json
{
  "success": true,
  "message": "Prize pool fetched successfully",
  "data": {
    "period": "weekly",
    "total": 14520000,
    "total_label": "$1,45,20,000",
    "spark_bars": [
      { "height": 19.19, "opacity": 0.2 },
      { "height": 28.8, "opacity": 0.2 },
      { "height": 38.39, "opacity": 0.4 },
      { "height": 32, "opacity": 0.3 },
      { "height": 51.19, "opacity": 0.6 },
      { "height": 64, "opacity": 1 }
    ]
  }
}
```

## A3. Carrot distribution
`GET /graph/v1/carrot-distribution?period=weekly`

```json
{
  "success": true,
  "message": "Carrot distribution fetched successfully",
  "data": {
    "period": "weekly",
    "items": [
      { "label": "Game target achieved", "value": "940K", "pct": 75, "color": "#DBEE2A" }
    ]
  }
}
```

## A4. Top bundles
`GET /graph/v1/top-bundles?period=weekly`

```json
{
  "success": true,
  "message": "Top bundles fetched successfully",
  "data": {
    "period": "weekly",
    "items": [
      {
        "name": "Mega Pack",
        "price": "$9.99",
        "sold": 4102,
        "sold_label": "4,102",
        "status_label": "SOLD"
      }
    ]
  }
}
```

---

# B) Remaining APIs needed by Frontend

Priority order suggested for BE delivery.

---

## 1. Dashboard KPI cards + spark bars  *(HIGH)*

**Screen:** Admin Dashboard  
**UI:** Total Users, Active Games, Carrot Issued, Revenue (spark bars only — Revenue **value** already comes from payments)

### Endpoint
`GET /graph/v1/dashboard-stats?period=weekly|monthly|yearly`

### Response

```json
{
  "success": true,
  "message": "Dashboard stats fetched successfully",
  "data": {
    "period": "weekly",
    "cards": [
      {
        "key": "total_users",
        "label": "Total Users",
        "value": "1,284,502",
        "spark_bars": [
          { "height": 42, "opacity": 0.2 },
          { "height": 63, "opacity": 0.2 },
          { "height": 53, "opacity": 0.4 },
          { "height": 84, "opacity": 0.6 },
          { "height": 100, "opacity": 1 }
        ]
      },
      {
        "key": "active_games",
        "label": "Active Games",
        "value": "42,910",
        "spark_bars": [
          { "height": 35, "opacity": 0.2 },
          { "height": 59, "opacity": 0.4 },
          { "height": 82, "opacity": 0.6 },
          { "height": 47, "opacity": 0.8 },
          { "height": 100, "opacity": 1 }
        ]
      },
      {
        "key": "carrot_issued",
        "label": "Carrot Issued",
        "value": "2.1 M",
        "spark_bars": [
          { "height": 56, "opacity": 0.2 },
          { "height": 89, "opacity": 0.4 },
          { "height": 44, "opacity": 0.6 },
          { "height": 100, "opacity": 0.8 },
          { "height": 83, "opacity": 1 }
        ]
      },
      {
        "key": "revenue",
        "label": "Revenue",
        "value": "$18,420.50",
        "spark_bars": [
          { "height": 100, "opacity": 0.2 },
          { "height": 57, "opacity": 0.4 },
          { "height": 86, "opacity": 0.6 },
          { "height": 43, "opacity": 0.8 },
          { "height": 71, "opacity": 1 }
        ]
      }
    ]
  }
}
```

### Field notes
| Field | Type | Notes |
|-------|------|--------|
| `cards[].key` | string | Stable id: `total_users`, `active_games`, `carrot_issued`, `revenue` |
| `cards[].value` | string | Pre-formatted for UI (do not force FE to format) |
| `spark_bars[].height` | number | Bar height in px (or relative units FE maps to % height) — same pattern as prize-pool |
| `spark_bars[].opacity` | number | `0`–`1` |
| Bar count | array | Dynamic; do not assume exactly 5 |

---

## 2. Wallet summary stats  *(HIGH)*

**Screen:** Wallet top KPI row  
**Currently static:** Total Carrots Distributed, Total Coins Distributed, Users with Transactions  
**Already dynamic (FE-derived):** Carrots Redeemed, Coin Purchases Revenue — prefer moving these into this API too for one source of truth.

### Endpoint
`GET /graph/v1/wallet-summary?period=weekly|monthly|yearly`

### Response

```json
{
  "success": true,
  "message": "Wallet summary fetched successfully",
  "data": {
    "period": "weekly",
    "cards": [
      {
        "key": "carrots_distributed",
        "label": "Total Carrots Distributed",
        "value": "2.14M",
        "note": "All users, all time"
      },
      {
        "key": "coins_distributed",
        "label": "Total Coins Distributed",
        "value": "841K",
        "note": "Purchased + Free"
      },
      {
        "key": "carrots_redeemed",
        "label": "Carrots Redeemed",
        "value": "980K",
        "note": "Via rewards shop"
      },
      {
        "key": "users_with_transactions",
        "label": "Users with Transactions",
        "value": "4,829",
        "note": "Active all time"
      },
      {
        "key": "coin_purchase_revenue",
        "label": "Coin Purchases Revenue",
        "value": "$1,800.00",
        "note": "This Month"
      }
    ]
  }
}
```

### Field notes
| Field | Type | Notes |
|-------|------|--------|
| `value` | string | Pre-formatted |
| `note` | string | Subtext under the card |
| `key` | string | Use exact keys above so FE can map reliably |

---

## 3. Coin distribution chart  *(HIGH)*

**Screen:** Wallet → “Coin distribution by type”  
**Pattern:** Same as existing carrot-distribution

### Endpoint
`GET /graph/v1/coin-distribution?period=weekly|monthly|yearly`

### Response

```json
{
  "success": true,
  "message": "Coin distribution fetched successfully",
  "data": {
    "period": "weekly",
    "items": [
      {
        "label": "Bundle purchase",
        "value": "620K",
        "pct": 65,
        "color": "#4B6BFB"
      },
      {
        "label": "Daily free coins",
        "value": "118K",
        "pct": 18,
        "color": "#DDB8FF"
      },
      {
        "label": "Streak bonus",
        "value": "62K",
        "pct": 12,
        "color": "#7C5CFC"
      }
    ]
  }
}
```

### Field notes
| Field | Type | Notes |
|-------|------|--------|
| `label` | string | Category name |
| `value` | string | Formatted amount shown on the right |
| `pct` | number | Horizontal bar width % (independent; sum need not be 100) |
| `color` | string \| null | Hex color for the bar |
| Item count | array | Dynamic — do not assume exactly 3 |

---

## 4. Games — Active Players  *(MEDIUM)*

**Screen:** Games Management left KPI card  
**Currently static:** `12.4k` + `+18% ↑`

### Endpoint
`GET /graph/v1/active-players?period=weekly|monthly|yearly`

### Response

```json
{
  "success": true,
  "message": "Active players fetched successfully",
  "data": {
    "period": "weekly",
    "total": 12400,
    "total_label": "12.4k",
    "growth_percent": 18,
    "growth_label": "+18% ↑"
  }
}
```

### Field notes
| Field | Type | Notes |
|-------|------|--------|
| `total` | number | Raw count |
| `total_label` | string | Formatted for UI |
| `growth_percent` | number \| null | Signed growth vs previous period |
| `growth_label` | string \| null | Optional pre-formatted badge text |

---

## 5. Referrals — overview KPIs  *(HIGH — whole screen is static)*

**Screen:** Referrals top KPI cards

### Endpoint
`GET /graph/v1/referral-overview?period=weekly|monthly|yearly`

### Response

```json
{
  "success": true,
  "message": "Referral overview fetched successfully",
  "data": {
    "period": "weekly",
    "total_referrals": 6284,
    "total_referrals_label": "6,284",
    "joined_via_referrals": 4901,
    "joined_via_referrals_label": "4,901",
    "carrots_rewarded": 980000,
    "carrots_rewarded_label": "980k",
    "avg_referrals_per_user": 3.4,
    "avg_referrals_per_user_label": "3.4"
  }
}
```

---

## 6. Referrals — program settings  *(HIGH)*

**Screen:** Referrals settings panel

### Get
`GET /admin-referral/v1/settings`

### Update
`PATCH /admin-referral/v1/settings`

### Response / body

```json
{
  "success": true,
  "message": "Referral settings fetched successfully",
  "data": {
    "referrer_reward": 100,
    "joiner_reward": 50,
    "max_referrals_per_user": null,
    "max_referrals_label": "UNLIMITED",
    "status": 1,
    "status_label": "ACTIVE"
  }
}
```

`PATCH` body example:

```json
{
  "referrer_reward": 100,
  "joiner_reward": 50,
  "max_referrals_per_user": null,
  "status": 1
}
```

---

## 7. Referrals — top referrers  *(MEDIUM)*

**Screen:** Referrals “Top Referrers”

### Endpoint
`GET /graph/v1/top-referrers?period=weekly|monthly|yearly&limit=5`

### Response

```json
{
  "success": true,
  "message": "Top referrers fetched successfully",
  "data": {
    "period": "weekly",
    "items": [
      {
        "user_id": 101,
        "display_name": "Alex Rivera",
        "avatar": { "image": "https://…" },
        "referred": 42,
        "joined": 38,
        "earned_label": "12.4K"
      }
    ]
  }
}
```

---

## 8. Referrals — activity / referrer list + pagination  *(HIGH)*

**Screen:** Referral Activity Log table

### Endpoint
`GET /admin-referral/v1/list?page=1&limit=10&period=weekly`

### Response

```json
{
  "success": true,
  "message": "Referrers fetched successfully",
  "data": {
    "data": [
      {
        "id": 1,
        "user_id": 101,
        "display_name": "Alex Rivera",
        "avatar": { "image": "https://…" },
        "tier": "Gold",
        "referral_code": "ALEX42",
        "invited": 50,
        "joined": 38,
        "earned_label": "12,400",
        "last_activity_at": "2026-11-10T12:00:00.000Z"
      }
    ],
    "meta": {
      "total": 248,
      "limit": 10,
      "page": 1,
      "pages": 25
    }
  }
}
```

Pagination meta must match existing admin-user list style: `total`, `limit`, `page`, `pages`.

### Optional export
`GET /admin-referral/v1/export?period=weekly` → CSV blob  
(same pattern as `/admin-user/v1/export`)

---

## 9. Wallet economy events — balance column  *(LOW / optional)*

**Screen:** Wallet → Recent Economy Events → Balance column (currently always `-`)

Either:
- extend payment / user-reward payloads with `balance_after`, **or**
- provide a dedicated feed:

`GET /wallet/v1/events?page=1&limit=20`

```json
{
  "success": true,
  "message": "Wallet events fetched successfully",
  "data": {
    "data": [
      {
        "txn_id": "PAY-12",
        "user_id": 55,
        "created_at": "2026-11-10T10:00:00.000Z",
        "type": "Coin Purchase",
        "description": "Mega Pack · $9.99",
        "amount_label": "+10,000",
        "positive": true,
        "balance_after": 42000,
        "balance_after_label": "42,000"
      }
    ],
    "meta": { "total": 90, "limit": 20, "page": 1, "pages": 5 }
  }
}
```

---

## 10. Packages — status + delete  *(LOW)*

**Screen:** Admin Packages

### Extend list item
`GET /coin-package/v1/list` each package should include:

```json
{
  "id": 1,
  "title": "Mega Pack",
  "price": 9.99,
  "image_url": "https://…",
  "status": 1,
  "status_label": "Active"
}
```

### Delete
`DELETE /coin-package/v1/delete/{id}`

```json
{
  "success": true,
  "message": "Package deleted successfully",
  "data": null
}
```

---

# C) Summary checklist for BE

| # | Endpoint | Screen | Priority |
|---|----------|--------|----------|
| 1 | `GET /graph/v1/dashboard-stats` | Dashboard KPI + sparks | HIGH |
| 2 | `GET /graph/v1/wallet-summary` | Wallet top stats | HIGH |
| 3 | `GET /graph/v1/coin-distribution` | Wallet coin chart | HIGH |
| 4 | `GET /graph/v1/active-players` | Games Active Players | MEDIUM |
| 5 | `GET /graph/v1/referral-overview` | Referrals KPIs | HIGH |
| 6 | `GET/PATCH /admin-referral/v1/settings` | Referral settings | HIGH |
| 7 | `GET /graph/v1/top-referrers` | Top referrers | MEDIUM |
| 8 | `GET /admin-referral/v1/list` (+ optional export) | Referral activity table | HIGH |
| 9 | Wallet events `balance_after` / events feed | Wallet Balance col | LOW |
| 10 | Package `status_label` + `DELETE` | Packages | LOW |

---

# D) Graph response conventions (please follow)

1. Always return `period` echoing the requested period.
2. Prefer **pre-formatted** display strings (`value`, `total_label`, `*_label`) so FE does not invent locale formatting.
3. For spark bars use `{ height, opacity }` — same as prize-pool.
4. For distribution bars use `{ label, value, pct, color }` — same as carrot-distribution.
5. `pct` values are independent bar widths; **do not** require them to sum to 100.
6. Colors as hex strings (e.g. `#DBEE2A`); FE uses them as-is.
7. Arrays are dynamic length — never assume fixed N items.
8. Header `platform: web` required on every call.

---

# E) Already done on FE (no BE work needed)

| Feature | Endpoint |
|---------|----------|
| Top games + platform donut | `/graph/v1/overview` |
| Prize pool sparks | `/graph/v1/prize-pool` |
| Carrot distribution | `/graph/v1/carrot-distribution` |
| Top bundles | `/graph/v1/top-bundles` |
| Users list/stats/export/profile/activity | `/admin-user/v1/*` |
| Ban / Unban / Reset password | `/admin-user/v1/ban\|unban\|reset-password/{id}` |
| Games list + category filter | `/game/v1/list` |

---

Questions for BE / alignment notes welcome. FE can wire each endpoint as soon as it is available with the contracts above.

# Demo Scenarios

This document defines pre-configured demo scenarios for showcasing the system.

---

## Scenario Overview

| Scenario | Location | Expected Outcome | Key Demo Points |
|----------|----------|------------------|-----------------|
| Boulder, CO | Pearl Street | CONDITIONAL | Strong community, conflict resolution |
| Phoenix, AZ | Camelback Rd | CONDITIONAL/REJECT | Financial challenge, human override |
| Brooklyn, NY | Atlantic Ave | REJECT | Operations nightmare despite demand |

---

## Scenario 1: Boulder, CO - Strong Community Fit

### Location Details

```json
{
  "address": "1847 Pearl Street, Boulder, CO 80302",
  "square_footage": 11200,
  "parking_spaces": 72,
  "lease_rate_sqft": 28
}
```

### Key Characteristics

- **Prime location** on iconic Pearl Street Mall
- **Strong community demand**: 12,000+ petition signatures
- **Whole Foods nearby** (0.3mi) but vulnerable on price
- **University of Colorado** provides student workforce
- **High income** ($95K median), highly educated (72% bachelor's+)

### Expected Agent Responses

| Agent | Vote | Score | Key Points |
|-------|------|-------|------------|
| Martha (Real Estate) | CONDITIONAL | 72 | Building age (34 years), HVAC needs replacement |
| Derek (Operations) | APPROVE | 78 | Good logistics, tight labor market manageable |
| Priya (Finance) | CONDITIONAL | 58→62 | 34-month break-even, shifts after resolution |
| Marcus (Community) | STRONG APPROVE | 91 | "Community is begging for this!" |

### Conflict Resolution Demo

**Initial Conflict**: Priya (58) vs Marcus (91) = 33 point gap

**Resolution Round**:
- Marcus argues: Community enthusiasm justifies strategic investment
- Priya responds: Acknowledges brand value, shifts to CONDITIONAL with monitoring requirements
- New conditions added: Quarterly revenue checkpoints, 36-month exit clause

### Human-in-the-Loop Demo Points

1. **Add Context**: "Whole Foods is rumored to be closing in 6 months"
   - Watch how this changes competitive analysis
   - Priya may become more favorable

2. **Override Vote**: Change Priya from REJECT to CONDITIONAL
   - Justification: "HQ approved strategic market entry exception"
   - Shows audit trail of human decision

3. **Final Decision**: CONDITIONAL APPROVAL
   - Conditions: HVAC contribution, wage adjustment, monitoring

---

## Scenario 2: Suburban Phoenix - Financial Challenge

### Location Details

```json
{
  "address": "4521 E Camelback Rd, Phoenix, AZ 85018",
  "square_footage": 14000,
  "parking_spaces": 95,
  "lease_rate_sqft": 42
}
```

### Key Characteristics

- **Affluent Arcadia neighborhood** ($120K median income)
- **No existing petition** or organic community demand
- **Sprouts and Fry's** dominate the area
- **High commercial rent** ($42/sqft vs $25 average)
- **Nearest DC** is 25 miles away

### Expected Agent Responses

| Agent | Vote | Score | Key Points |
|-------|------|-------|------------|
| Martha (Real Estate) | APPROVE | 76 | Good site metrics, excellent parking |
| Derek (Operations) | CONDITIONAL | 68 | DC distance, labor competition with Amazon |
| Priya (Finance) | REJECT | 52 | Rent ratio 3.8% (above 3% threshold) |
| Marcus (Community) | CONDITIONAL | 65 | Need to build demand, no organic pull |

### Key Financial Concerns

```
REVENUE MODEL (Priya's Analysis):
- No comparable TJ's in Phoenix metro for accurate projection
- Sprouts and Fry's have strong price competition
- Downside scenario: Only $11M revenue Year 1

COST ANALYSIS:
- Startup: $4.2M (higher due to larger footprint)
- Annual rent: $588K ($42 x 14,000 sqft)
- Rent ratio: 3.8% of projected revenue (EXCEEDS 3% threshold)

BREAK-EVEN:
- Optimistic: 38 months
- Realistic: 48 months
- This significantly EXCEEDS 36-month maximum
```

### Human-in-the-Loop Demo Points

1. **Research Correction**: "There's a new apartment complex with 800 units opening nearby"
   - Adds population density
   - May improve Marcus's community assessment

2. **Let Priya's REJECT Stand**: Show how a single REJECT creates CONDITIONAL outcome
   - Demonstrates consensus building even with opposition

3. **Final Decision**: CONDITIONAL (or NO-GO if REJECT stands)
   - Heavy conditions required for approval

---

## Scenario 3: Brooklyn, NY - Operational Nightmare

### Location Details

```json
{
  "address": "287 Atlantic Ave, Brooklyn, NY 11201",
  "square_footage": 8500,
  "parking_spaces": 12,
  "lease_rate_sqft": 85
}
```

### Key Characteristics

- **Massive community demand** (NYC loves TJ's)
- **Impossible loading dock** situation (street access only)
- **Only 12 parking spaces** (urban location)
- **Union labor requirements** (NYC regulations)
- **Astronomical rent** ($85/sqft)

### Expected Agent Responses

| Agent | Vote | Score | Key Points |
|-------|------|-------|------------|
| Martha (Real Estate) | REJECT | 38 | Parking insurmountable, loading dock impossible |
| Derek (Operations) | REJECT | 35 | "Operational nightmare", union complexity |
| Priya (Finance) | REJECT | 42 | Rent ratio 6.2%, terrible economics |
| Marcus (Community) | STRONG APPROVE | 88 | "Brooklyn is PERFECT TJ's demographic!" |

### The Community vs Reality Conflict

This scenario showcases when strong community demand isn't enough:

**Marcus's Argument**:
```
"Brooklyn Heights is one of the most requested TJ's locations in America!
- 8,000+ petition signatures
- Multiple New York Times articles about 'TJ's desert' in Brooklyn
- Perfect demographic: young professionals, families, food-conscious
- Would generate massive PR and brand love"
```

**Operations Reality (Derek)**:
```
"I've seen stores fail when we ignore fundamentals:
- 12 parking spaces? Our average customer visits 2.3x/week
- Loading dock = backing a semi truck down Atlantic Avenue during rush hour
- Union labor adds 35% to labor costs, requires 18-month hiring process
- Store size (8,500 sqft) is below our minimum for full assortment"
```

**Finance Reality (Priya)**:
```
"The numbers simply don't work:
- $722K annual rent ($85 x 8,500 sqft)
- At 6.2% rent ratio, we'd need $11.6M just to hit threshold
- NYC stores average $16M, but this small store might do $10M max
- We'd be underwater from day one"
```

### Human-in-the-Loop Demo Points

1. **Show Conflict**: Marcus (88) vs Everyone else (35-42)
   - Even after resolution, operational and financial REJECTs stand
   - Marcus may add "strategic value" argument but won't change outcome

2. **No Override Demo**: Show what happens when human accepts agent recommendations
   - Final decision: NO-GO
   - Community demand alone insufficient

3. **Final Decision**: NO-GO
   - "Despite strong community demand, fundamental operational and financial constraints make this location unviable"

---

## Pre-Configured Demo Data

For reliable demo presentations, we can pre-load research data:

### Boulder Research Data (Mock)

```json
{
  "demographics": {
    "population": 105000,
    "median_income": 95000,
    "education_bachelors_plus": 0.72
  },
  "demand_signals": {
    "petition_signatures": 12847,
    "social_media_mentions": 2400
  },
  "competitors": [
    { "name": "Whole Foods", "distance_miles": 0.3, "rating": 4.2 },
    { "name": "Sprouts", "distance_miles": 1.2, "rating": 4.1 }
  ],
  "comparable_stores": [
    { "location": "Fort Collins", "annual_revenue": 14500000 },
    { "location": "Longmont", "annual_revenue": 13800000 }
  ]
}
```

### Demo Mode Toggle

```typescript
// In frontend, add demo mode toggle
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true"

if (DEMO_MODE) {
  // Use pre-computed responses with slight delays for realism
  // Ensures consistent demo regardless of API availability
}
```

---

## Demo Script (Presentation Flow)

### Opening (2 min)
1. Show landing page
2. Explain: "Multi-agent system for location decisions"
3. Highlight: 4 agents with distinct personalities

### Scenario 1 Demo (5 min)
1. Enter Boulder location
2. Watch research phase (streaming)
3. Watch parallel voting (4 agents simultaneously)
4. See conflict detection trigger
5. Watch resolution round
6. Show human override capability
7. Final decision with conditions

### Scenario 3 Quick Demo (2 min)
1. Pre-load Brooklyn scenario
2. Show unanimous REJECT despite strong community
3. Highlight: "Numbers and operations matter"

### Wrap-up (1 min)
1. Show MongoDB dashboard with stored sessions
2. Highlight: audit trail, replay capability
3. Q&A

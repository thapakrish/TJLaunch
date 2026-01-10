"""Research Agent for gathering location data.

Uses Google Search API when available, falls back to mock data for demo.
"""

import asyncio
from datetime import datetime, timedelta
from typing import Optional
import random

from app.config import GOOGLE_API_KEY, GOOGLE_SEARCH_API_KEY, GOOGLE_SEARCH_CX
from app.schemas.research import (
    ResearchData,
    Demographics,
    DemandSignals,
    Competitor,
    CompetitorAnalysis,
    ComparableStore,
    LaborMarket,
    DistributionCenter,
    SupplyChain,
    SiteResearchDetails,
    ResearchSource,
)


# Demo data presets for known scenarios
DEMO_SCENARIOS = {
    "boulder": {
        "city": "Boulder",
        "state": "CO",
        "demographics": Demographics(
            population=105000,
            population_growth_5yr=0.08,
            median_income=95000,
            median_age=28.6,
            education_bachelors_plus=0.72,
            households=45000,
            household_size_avg=2.1,
        ),
        "demand_signals": DemandSignals(
            petition_signatures=12847,
            petition_url="https://change.org/bring-tjs-to-boulder",
            social_media_mentions=2400,
            social_media_hashtag="#TraderJoesBoulder",
            local_press_articles=3,
            press_sentiment="positive",
        ),
        "competitors": [
            Competitor(
                name="Whole Foods Market",
                address="2905 Pearl St, Boulder, CO",
                distance_miles=0.3,
                rating=4.2,
                review_count=847,
                price_level="$$$",
            ),
            Competitor(
                name="Sprouts Farmers Market",
                address="2500 Arapahoe Ave, Boulder, CO",
                distance_miles=1.2,
                rating=4.1,
                review_count=423,
                price_level="$$",
            ),
        ],
        "market_saturation": "MEDIUM",
        "comparable_stores": [
            ComparableStore(
                location="Fort Collins, CO",
                address="2601 S Lemay Ave",
                distance_miles=45,
                annual_revenue=14500000,
                store_size_sqft=12000,
                years_open=5,
                demographics_similar=True,
            ),
            ComparableStore(
                location="Longmont, CO",
                address="2255 Main St",
                distance_miles=15,
                annual_revenue=13800000,
                store_size_sqft=11500,
                years_open=3,
                demographics_similar=True,
            ),
        ],
        "labor_market": LaborMarket(
            unemployment_rate=0.028,
            retail_wage_avg=19.50,
            retail_wage_range={"min": 18, "max": 22},
            labor_pool_size="Limited",
            university_nearby=True,
            university_name="University of Colorado Boulder",
            seasonal_workforce=True,
        ),
        "nearest_dc": DistributionCenter(
            location="Denver, CO",
            distance_miles=47,
            drive_time_minutes=55,
        ),
        "site_details": SiteResearchDetails(
            building_age_years=34,
            zoning="Commercial Mixed-Use",
            liquor_license_status="Available, 4-month process",
            loading_dock="Street access only",
            hvac_condition="End of life (3 years)",
            electrical_capacity="Adequate for retail",
        ),
    },
    "phoenix": {
        "city": "Phoenix",
        "state": "AZ",
        "demographics": Demographics(
            population=1680000,
            population_growth_5yr=0.12,
            median_income=72000,
            median_age=34.2,
            education_bachelors_plus=0.35,
            households=610000,
            household_size_avg=2.6,
        ),
        "demand_signals": DemandSignals(
            petition_signatures=0,
            social_media_mentions=150,
            local_press_articles=0,
            press_sentiment="neutral",
        ),
        "competitors": [
            Competitor(
                name="Sprouts Farmers Market",
                address="4402 E Camelback Rd, Phoenix, AZ",
                distance_miles=0.1,
                rating=4.3,
                review_count=512,
                price_level="$$",
            ),
            Competitor(
                name="AJ's Fine Foods",
                address="4731 E Indian School Rd, Phoenix, AZ",
                distance_miles=0.8,
                rating=4.5,
                review_count=289,
                price_level="$$$",
            ),
            Competitor(
                name="Whole Foods Market",
                address="2626 E Camelback Rd, Phoenix, AZ",
                distance_miles=1.5,
                rating=4.1,
                review_count=634,
                price_level="$$$",
            ),
        ],
        "market_saturation": "HIGH",
        "comparable_stores": [
            ComparableStore(
                location="Scottsdale, AZ",
                address="7720 E McDowell Rd",
                distance_miles=8,
                annual_revenue=11200000,
                store_size_sqft=13000,
                years_open=7,
                demographics_similar=True,
            ),
        ],
        "labor_market": LaborMarket(
            unemployment_rate=0.042,
            retail_wage_avg=16.50,
            retail_wage_range={"min": 15, "max": 19},
            labor_pool_size="Abundant",
            university_nearby=False,
            seasonal_workforce=False,
        ),
        "nearest_dc": DistributionCenter(
            location="Phoenix, AZ",
            distance_miles=12,
            drive_time_minutes=20,
        ),
        "site_details": SiteResearchDetails(
            building_age_years=8,
            zoning="Commercial Retail",
            liquor_license_status="Available, 2-month process",
            loading_dock="Dedicated rear access",
            hvac_condition="Excellent",
            electrical_capacity="Adequate for retail",
        ),
    },
    "brooklyn": {
        "city": "Brooklyn",
        "state": "NY",
        "demographics": Demographics(
            population=2736000,
            population_growth_5yr=0.03,
            median_income=68000,
            median_age=35.4,
            education_bachelors_plus=0.42,
            households=980000,
            household_size_avg=2.4,
        ),
        "demand_signals": DemandSignals(
            petition_signatures=28500,
            petition_url="https://change.org/tjs-brooklyn",
            social_media_mentions=8900,
            social_media_hashtag="#TJsBrooklyn",
            local_press_articles=12,
            press_sentiment="very positive",
        ),
        "competitors": [
            Competitor(
                name="Whole Foods Market",
                address="214 3rd St, Brooklyn, NY",
                distance_miles=0.4,
                rating=4.0,
                review_count=1247,
                price_level="$$$",
            ),
            Competitor(
                name="Sahadi's",
                address="187 Atlantic Ave, Brooklyn, NY",
                distance_miles=0.1,
                rating=4.7,
                review_count=892,
                price_level="$$",
            ),
        ],
        "market_saturation": "LOW",
        "comparable_stores": [
            ComparableStore(
                location="Manhattan, NY",
                address="675 6th Ave",
                distance_miles=4,
                annual_revenue=22000000,
                store_size_sqft=9500,
                years_open=15,
                demographics_similar=True,
            ),
            ComparableStore(
                location="Hoboken, NJ",
                address="700 Washington St",
                distance_miles=5,
                annual_revenue=18500000,
                store_size_sqft=8800,
                years_open=8,
                demographics_similar=True,
            ),
        ],
        "labor_market": LaborMarket(
            unemployment_rate=0.052,
            retail_wage_avg=21.00,
            retail_wage_range={"min": 18, "max": 25},
            labor_pool_size="Moderate",
            university_nearby=True,
            university_name="NYU, Pratt Institute",
            seasonal_workforce=False,
        ),
        "nearest_dc": DistributionCenter(
            location="Secaucus, NJ",
            distance_miles=15,
            drive_time_minutes=45,
        ),
        "site_details": SiteResearchDetails(
            building_age_years=95,
            zoning="Commercial C4",
            liquor_license_status="Extremely difficult, 12+ month process",
            loading_dock="Street-only, permit required",
            hvac_condition="Recently renovated",
            electrical_capacity="Limited, may need upgrade",
        ),
    },
}


def detect_demo_scenario(address: str, city: Optional[str], state: Optional[str]) -> Optional[str]:
    """Detect if this is a known demo scenario."""
    address_lower = address.lower()

    if city:
        city_lower = city.lower()
        if "boulder" in city_lower or "boulder" in address_lower:
            return "boulder"
        if "phoenix" in city_lower or "phoenix" in address_lower:
            return "phoenix"
        if "brooklyn" in city_lower or "brooklyn" in address_lower:
            return "brooklyn"

    # Check address for city names
    if "boulder" in address_lower:
        return "boulder"
    if "phoenix" in address_lower:
        return "phoenix"
    if "brooklyn" in address_lower:
        return "brooklyn"

    return None


def generate_mock_research(
    session_id: str,
    address: str,
    city: Optional[str] = None,
    state: Optional[str] = None,
    square_footage: Optional[int] = None,
) -> ResearchData:
    """Generate mock research data for demo purposes."""

    now = datetime.utcnow()

    # Check for demo scenario
    scenario_key = detect_demo_scenario(address, city, state)

    if scenario_key and scenario_key in DEMO_SCENARIOS:
        scenario = DEMO_SCENARIOS[scenario_key]

        return ResearchData(
            session_id=session_id,
            demographics=scenario["demographics"],
            demand_signals=scenario["demand_signals"],
            competitor_analysis=CompetitorAnalysis(
                competitors=scenario["competitors"],
                total_competitors=len(scenario["competitors"]),
                market_saturation=scenario["market_saturation"],
                competitive_advantage="Value positioning vs premium competitors",
            ),
            comparable_stores=scenario["comparable_stores"],
            labor_market=scenario["labor_market"],
            supply_chain=SupplyChain(
                nearest_dc=scenario["nearest_dc"],
                delivery_frequency="3x weekly",
                route_efficiency="Can integrate with existing routes",
                backup_dc=DistributionCenter(
                    location="Regional backup",
                    distance_miles=scenario["nearest_dc"].distance_miles * 3,
                ),
            ),
            site_details=scenario["site_details"],
            sources=[
                ResearchSource(name="Demo Data", query=f"Pre-loaded scenario: {scenario_key}", fetched_at=now),
            ],
            fetched_at=now,
            cache_valid_until=now + timedelta(hours=12),
        )

    # Generate generic mock data for unknown locations
    return ResearchData(
        session_id=session_id,
        demographics=Demographics(
            population=random.randint(50000, 500000),
            population_growth_5yr=round(random.uniform(0.02, 0.15), 2),
            median_income=random.randint(55000, 120000),
            median_age=round(random.uniform(28, 42), 1),
            education_bachelors_plus=round(random.uniform(0.25, 0.65), 2),
            households=random.randint(20000, 200000),
            household_size_avg=round(random.uniform(2.0, 3.2), 1),
        ),
        demand_signals=DemandSignals(
            petition_signatures=random.choice([0, random.randint(500, 15000)]),
            social_media_mentions=random.randint(50, 3000),
            local_press_articles=random.randint(0, 5),
            press_sentiment=random.choice(["neutral", "positive", "negative"]),
        ),
        competitor_analysis=CompetitorAnalysis(
            competitors=[
                Competitor(
                    name="Generic Grocery Store",
                    address=f"Near {address}",
                    distance_miles=round(random.uniform(0.2, 2.0), 1),
                    rating=round(random.uniform(3.5, 4.8), 1),
                    review_count=random.randint(100, 800),
                    price_level=random.choice(["$", "$$", "$$$"]),
                ),
            ],
            total_competitors=random.randint(1, 5),
            market_saturation=random.choice(["LOW", "MEDIUM", "HIGH"]),
            competitive_advantage="Unique product selection and value pricing",
        ),
        comparable_stores=[
            ComparableStore(
                location=f"Nearby {state or 'Region'}",
                address="Comparable store location",
                distance_miles=random.randint(10, 100),
                annual_revenue=random.randint(10000000, 20000000),
                store_size_sqft=random.randint(9000, 14000),
                years_open=random.randint(2, 10),
                demographics_similar=True,
            ),
        ],
        labor_market=LaborMarket(
            unemployment_rate=round(random.uniform(0.025, 0.065), 3),
            retail_wage_avg=round(random.uniform(15.0, 22.0), 2),
            retail_wage_range={"min": 14, "max": 24},
            labor_pool_size=random.choice(["Limited", "Moderate", "Abundant"]),
            university_nearby=random.choice([True, False]),
            seasonal_workforce=random.choice([True, False]),
        ),
        supply_chain=SupplyChain(
            nearest_dc=DistributionCenter(
                location="Regional DC",
                distance_miles=random.randint(20, 150),
                drive_time_minutes=random.randint(30, 180),
            ),
            delivery_frequency="2-3x weekly",
            route_efficiency="Standard routing",
        ),
        site_details=SiteResearchDetails(
            building_age_years=random.randint(5, 50),
            zoning="Commercial Retail",
            liquor_license_status="Available with standard process",
            loading_dock="Standard access",
            hvac_condition="Good condition",
            electrical_capacity="Adequate",
        ),
        sources=[
            ResearchSource(name="Mock Data Generator", query=f"Generic research for {address}", fetched_at=now),
        ],
        fetched_at=now,
        cache_valid_until=now + timedelta(hours=12),
    )


async def run_research(
    session_id: str,
    address: str,
    city: Optional[str] = None,
    state: Optional[str] = None,
    square_footage: Optional[int] = None,
    on_progress: Optional[callable] = None,
) -> ResearchData:
    """
    Run research for a location.

    Uses Google Search API if configured, otherwise falls back to mock data.
    """

    # Check if Google Search API is configured
    use_live_search = bool(GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_CX)

    if on_progress:
        await on_progress("Starting research phase...")

    if use_live_search:
        # TODO: Implement real Google Search API integration
        # For now, fall through to mock data
        if on_progress:
            await on_progress("Google Search API integration coming soon, using demo data...")

    # Simulate research time
    if on_progress:
        await on_progress("Gathering demographic data...")
    await asyncio.sleep(0.5)

    if on_progress:
        await on_progress("Analyzing competition...")
    await asyncio.sleep(0.5)

    if on_progress:
        await on_progress("Checking community demand signals...")
    await asyncio.sleep(0.5)

    if on_progress:
        await on_progress("Evaluating labor market...")
    await asyncio.sleep(0.3)

    if on_progress:
        await on_progress("Calculating supply chain logistics...")
    await asyncio.sleep(0.3)

    # Generate research data
    research = generate_mock_research(
        session_id=session_id,
        address=address,
        city=city,
        state=state,
        square_footage=square_footage,
    )

    if on_progress:
        await on_progress("Research complete!")

    return research

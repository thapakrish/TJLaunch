"""Research Agent for gathering location data.

Uses Google Search API + Gemini to gather and analyze real market data.
"""

import asyncio
import json
import re
import requests
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

from google import genai
from google.genai import types

from app.config import GOOGLE_API_KEY, GOOGLE_SEARCH_API_KEY, GOOGLE_SEARCH_CX, FAST_MODEL
from app.schemas.research import (
    ResearchData,
    Demographics,
    DemandSignals,
    Competitor,
    CompetitorAnalysis,
    ExistingTJStore,
    ComparableStore,
    LaborMarket,
    DistributionCenter,
    SupplyChain,
    SiteResearchDetails,
    ResearchSource,
)


def google_search(query: str, num_results: int = 5) -> List[Dict[str, Any]]:
    """Perform a Google Custom Search and return results."""
    if not GOOGLE_SEARCH_API_KEY or not GOOGLE_SEARCH_CX:
        return []

    url = "https://www.googleapis.com/customsearch/v1"
    params = {
        "key": GOOGLE_SEARCH_API_KEY,
        "cx": GOOGLE_SEARCH_CX,
        "q": query,
        "num": min(num_results, 10),
    }

    try:
        response = requests.get(url, params=params, timeout=10)
        if response.status_code == 200:
            data = response.json()
            return data.get("items", [])
        else:
            print(f"Search error: {response.status_code} - {response.text[:200]}")
            return []
    except Exception as e:
        print(f"Search exception: {e}")
        return []


def format_search_results(results: List[Dict[str, Any]]) -> str:
    """Format search results into a readable string for the LLM."""
    if not results:
        return "No search results found."

    formatted = []
    for i, item in enumerate(results, 1):
        title = item.get("title", "No title")
        snippet = item.get("snippet", "No description")
        link = item.get("link", "")
        formatted.append(f"{i}. {title}\n   {snippet}\n   Source: {link}")

    return "\n\n".join(formatted)


def extract_json_from_response(text: str) -> dict:
    """Extract JSON from LLM response, handling markdown code blocks."""
    # Try to find JSON in code blocks first
    json_match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', text)
    if json_match:
        try:
            return json.loads(json_match.group(1))
        except json.JSONDecodeError:
            pass

    # Try to find raw JSON object
    json_match = re.search(r'\{[\s\S]*\}', text)
    if json_match:
        try:
            return json.loads(json_match.group(0))
        except json.JSONDecodeError:
            pass

    return {}


async def research_demographics(
    client: genai.Client,
    location: str,
    city: str,
    state: str,
) -> tuple[Demographics, List[ResearchSource]]:
    """Research demographic data for the location."""

    sources = []
    now = datetime.utcnow()

    # Search for demographic data
    query = f"{city} {state} demographics population median income census data"
    results = google_search(query, 5)
    sources.append(ResearchSource(name="Demographics Search", query=query, fetched_at=now))

    search_context = format_search_results(results)

    prompt = f"""Based on the following search results about {city}, {state}, extract demographic information.

SEARCH RESULTS:
{search_context}

Extract and estimate the following metrics. Use the search results and your knowledge to provide reasonable estimates.
Output ONLY valid JSON matching this structure:

{{
    "population": 100000,
    "population_growth_5yr": 0.05,
    "median_income": 75000,
    "median_age": 35.0,
    "education_bachelors_plus": 0.40,
    "households": 40000,
    "household_size_avg": 2.5
}}

Be realistic based on the data. If specific data isn't available, make reasonable estimates for {city}, {state}."""

    try:
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=1024),
        )
        data = extract_json_from_response(response.text)

        return Demographics(
            population=data.get("population", 100000),
            population_growth_5yr=data.get("population_growth_5yr", 0.05),
            median_income=data.get("median_income", 70000),
            median_age=data.get("median_age", 35.0),
            education_bachelors_plus=data.get("education_bachelors_plus", 0.35),
            households=data.get("households", 40000),
            household_size_avg=data.get("household_size_avg", 2.5),
        ), sources
    except Exception as e:
        print(f"Demographics research error: {e}")
        return Demographics(
            population=100000,
            population_growth_5yr=0.05,
            median_income=70000,
            median_age=35.0,
            education_bachelors_plus=0.35,
            households=40000,
            household_size_avg=2.5,
        ), sources


async def research_competitors(
    client: genai.Client,
    location: str,
    city: str,
    state: str,
) -> tuple[CompetitorAnalysis, List[ResearchSource]]:
    """Research competitor grocery stores AND existing Trader Joe's stores in the area."""

    sources = []
    now = datetime.utcnow()

    # Search for grocery competitors
    query = f"grocery stores near {location} Whole Foods Sprouts specialty grocery"
    results = google_search(query, 7)
    sources.append(ResearchSource(name="Competitor Search", query=query, fetched_at=now))

    # Also search for existing Trader Joe's stores (cannibalization risk)
    tj_query = f"Trader Joe's near {city} {state} store locations"
    tj_results = google_search(tj_query, 5)
    sources.append(ResearchSource(name="Existing TJ Stores", query=tj_query, fetched_at=now))

    search_context = format_search_results(results)
    tj_search_context = format_search_results(tj_results)

    # First, extract competitor info
    prompt = f"""Based on the following search results, identify grocery store competitors near {location}.

SEARCH RESULTS:
{search_context}

Identify competitor grocery stores (Whole Foods, Sprouts, local specialty grocers, etc.) near this location.
Output ONLY valid JSON matching this structure:

{{
    "competitors": [
        {{
            "name": "Store Name",
            "address": "Full address",
            "distance_miles": 0.5,
            "rating": 4.2,
            "review_count": 500,
            "price_level": "$$"
        }}
    ],
    "total_competitors": 3,
    "market_saturation": "MEDIUM",
    "competitive_advantage": "Brief description of TJ's potential advantage"
}}

market_saturation should be LOW, MEDIUM, or HIGH.
price_level should be $, $$, or $$$."""

    # Second, extract existing TJ stores for cannibalization analysis
    tj_prompt = f"""Based on the following search results about existing Trader Joe's stores, identify stores near {location}.

SEARCH RESULTS:
{tj_search_context}

Identify any existing Trader Joe's stores near this location and assess cannibalization risk.
Output ONLY valid JSON matching this structure:

{{
    "existing_tj_stores": [
        {{
            "address": "Full address of the existing TJ store",
            "distance_miles": 5.0,
            "estimated_annual_sales": 10000000
        }}
    ],
    "cannibalization_risk": "LOW"
}}

cannibalization_risk should be:
- HIGH: if there's an existing TJ within 3 miles
- MEDIUM: if there's an existing TJ within 5 miles
- LOW: if the nearest TJ is more than 5 miles away or none found"""

    try:
        # Run both prompts
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=2048),
        )
        data = extract_json_from_response(response.text)

        tj_response = client.models.generate_content(
            model=FAST_MODEL,
            contents=tj_prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=2048),
        )
        tj_data = extract_json_from_response(tj_response.text)

        # Parse competitors
        competitors = []
        for c in data.get("competitors", [])[:5]:
            dist = c.get("distance_miles")
            if dist is None:
                dist = 1.0
            competitors.append(Competitor(
                name=c.get("name", "Unknown"),
                address=c.get("address", "Unknown"),
                distance_miles=float(dist),
                rating=c.get("rating"),
                review_count=c.get("review_count"),
                price_level=c.get("price_level"),
            ))

        # Parse existing TJ stores
        existing_tj = []
        for tj in tj_data.get("existing_tj_stores", [])[:3]:
            dist = tj.get("distance_miles")
            if dist is None:
                dist = 10.0
            existing_tj.append(ExistingTJStore(
                address=tj.get("address", "Unknown"),
                distance_miles=float(dist),
                estimated_annual_sales=tj.get("estimated_annual_sales"),
                store_size_sqft=tj.get("store_size_sqft"),
            ))

        return CompetitorAnalysis(
            competitors=competitors,
            total_competitors=data.get("total_competitors", len(competitors)),
            market_saturation=data.get("market_saturation", "MEDIUM"),
            competitive_advantage=data.get("competitive_advantage", "Value positioning and unique products"),
            existing_tj_stores=existing_tj,
            cannibalization_risk=tj_data.get("cannibalization_risk", "UNKNOWN"),
        ), sources
    except Exception as e:
        print(f"Competitor research error: {e}")
        return CompetitorAnalysis(
            competitors=[],
            total_competitors=0,
            market_saturation="UNKNOWN",
            competitive_advantage="Unable to determine",
            existing_tj_stores=[],
            cannibalization_risk="UNKNOWN",
        ), sources


async def research_demand_signals(
    client: genai.Client,
    location: str,
    city: str,
    state: str,
) -> tuple[DemandSignals, List[ResearchSource]]:
    """Research community demand signals for Trader Joe's."""

    sources = []
    now = datetime.utcnow()

    # Search for demand signals
    query = f"Trader Joe's {city} {state} petition want need opening"
    results = google_search(query, 5)
    sources.append(ResearchSource(name="Demand Signals Search", query=query, fetched_at=now))

    search_context = format_search_results(results)

    prompt = f"""Based on the following search results, assess community demand for a Trader Joe's in {city}, {state}.

SEARCH RESULTS:
{search_context}

Look for petitions, social media campaigns, news articles, or community requests for Trader Joe's.
Output ONLY valid JSON matching this structure:

{{
    "petition_signatures": 5000,
    "petition_url": "https://example.com/petition" or null,
    "social_media_mentions": 500,
    "social_media_hashtag": "#TraderJoes{city}" or null,
    "local_press_articles": 2,
    "press_sentiment": "positive"
}}

press_sentiment should be: positive, negative, neutral, or very positive.
Use 0 or null if no evidence found."""

    try:
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=1024),
        )
        data = extract_json_from_response(response.text)

        return DemandSignals(
            petition_signatures=data.get("petition_signatures"),
            petition_url=data.get("petition_url"),
            social_media_mentions=data.get("social_media_mentions"),
            social_media_hashtag=data.get("social_media_hashtag"),
            local_press_articles=data.get("local_press_articles"),
            press_sentiment=data.get("press_sentiment"),
        ), sources
    except Exception as e:
        print(f"Demand signals research error: {e}")
        return DemandSignals(), sources


async def research_labor_market(
    client: genai.Client,
    city: str,
    state: str,
) -> tuple[LaborMarket, List[ResearchSource]]:
    """Research labor market conditions."""

    sources = []
    now = datetime.utcnow()

    query = f"{city} {state} unemployment rate retail wages labor market jobs"
    results = google_search(query, 5)
    sources.append(ResearchSource(name="Labor Market Search", query=query, fetched_at=now))

    search_context = format_search_results(results)

    prompt = f"""Based on the following search results, assess the labor market in {city}, {state}.

SEARCH RESULTS:
{search_context}

Output ONLY valid JSON matching this structure:

{{
    "unemployment_rate": 0.04,
    "retail_wage_avg": 17.50,
    "retail_wage_range": {{"min": 15, "max": 22}},
    "labor_pool_size": "Moderate",
    "university_nearby": true,
    "university_name": "Name of nearby university" or null,
    "seasonal_workforce": false
}}

labor_pool_size should be: Limited, Moderate, or Abundant."""

    try:
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=1024),
        )
        data = extract_json_from_response(response.text)

        wage_range = data.get("retail_wage_range")
        if isinstance(wage_range, dict):
            wage_range = {"min": wage_range.get("min", 15), "max": wage_range.get("max", 22)}
        else:
            wage_range = {"min": 15, "max": 22}

        # Ensure numeric values have defaults
        unemployment = data.get("unemployment_rate")
        if unemployment is None:
            unemployment = 0.04

        retail_wage = data.get("retail_wage_avg")
        if retail_wage is None:
            retail_wage = 17.0

        return LaborMarket(
            unemployment_rate=float(unemployment),
            retail_wage_avg=float(retail_wage),
            retail_wage_range=wage_range,
            labor_pool_size=data.get("labor_pool_size") or "Moderate",
            university_nearby=data.get("university_nearby", False),
            university_name=data.get("university_name"),
            seasonal_workforce=data.get("seasonal_workforce", False),
        ), sources
    except Exception as e:
        print(f"Labor market research error: {e}")
        return LaborMarket(
            unemployment_rate=0.04,
            retail_wage_avg=17.0,
            retail_wage_range={"min": 15, "max": 22},
            labor_pool_size="Moderate",
            university_nearby=False,
            seasonal_workforce=False,
        ), sources


async def research_supply_chain(
    client: genai.Client,
    city: str,
    state: str,
) -> tuple[SupplyChain, List[ResearchSource]]:
    """Research supply chain and distribution logistics."""

    sources = []
    now = datetime.utcnow()

    query = f"Trader Joe's distribution center near {state} warehouse logistics"
    results = google_search(query, 5)
    sources.append(ResearchSource(name="Supply Chain Search", query=query, fetched_at=now))

    search_context = format_search_results(results)

    prompt = f"""Based on the following search results and your knowledge, identify the nearest Trader Joe's distribution center to {city}, {state}.

SEARCH RESULTS:
{search_context}

Trader Joe's has distribution centers in various locations. Find the most likely nearest one.
Output ONLY valid JSON matching this structure:

{{
    "nearest_dc": {{
        "location": "City, State",
        "distance_miles": 50,
        "drive_time_minutes": 60
    }},
    "delivery_frequency": "3x weekly",
    "route_efficiency": "Can integrate with existing routes",
    "backup_dc": {{
        "location": "City, State",
        "distance_miles": 150,
        "drive_time_minutes": null
    }}
}}"""

    try:
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=1024),
        )
        data = extract_json_from_response(response.text)

        nearest = data.get("nearest_dc", {})
        backup = data.get("backup_dc")

        return SupplyChain(
            nearest_dc=DistributionCenter(
                location=nearest.get("location", "Regional DC"),
                distance_miles=nearest.get("distance_miles", 100),
                drive_time_minutes=nearest.get("drive_time_minutes"),
            ),
            delivery_frequency=data.get("delivery_frequency", "2-3x weekly"),
            route_efficiency=data.get("route_efficiency", "Standard routing"),
            backup_dc=DistributionCenter(
                location=backup.get("location", "Backup DC"),
                distance_miles=backup.get("distance_miles", 200),
                drive_time_minutes=backup.get("drive_time_minutes"),
            ) if backup else None,
        ), sources
    except Exception as e:
        print(f"Supply chain research error: {e}")
        return SupplyChain(
            nearest_dc=DistributionCenter(location="Regional DC", distance_miles=100),
            delivery_frequency="2-3x weekly",
            route_efficiency="Standard routing",
        ), sources


async def research_site_details(
    client: genai.Client,
    address: str,
    city: str,
    state: str,
) -> tuple[SiteResearchDetails, List[ResearchSource]]:
    """Research specific site details."""

    sources = []
    now = datetime.utcnow()

    query = f"{address} commercial property zoning retail"
    results = google_search(query, 3)
    sources.append(ResearchSource(name="Site Details Search", query=query, fetched_at=now))

    # Also search for liquor license info
    query2 = f"{city} {state} liquor license process timeline retail"
    results2 = google_search(query2, 3)
    sources.append(ResearchSource(name="Liquor License Search", query=query2, fetched_at=now))

    search_context = format_search_results(results + results2)

    prompt = f"""Based on the following search results, assess the site at {address}, {city}, {state}.

SEARCH RESULTS:
{search_context}

Estimate site details based on typical commercial properties in this area.
Output ONLY valid JSON matching this structure:

{{
    "building_age_years": 20,
    "zoning": "Commercial Retail",
    "liquor_license_status": "Available with X month process",
    "loading_dock": "Street access" or "Dedicated dock",
    "hvac_condition": "Good condition",
    "electrical_capacity": "Adequate for retail"
}}"""

    try:
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=1024),
        )
        data = extract_json_from_response(response.text)

        return SiteResearchDetails(
            building_age_years=data.get("building_age_years"),
            zoning=data.get("zoning", "Commercial"),
            liquor_license_status=data.get("liquor_license_status"),
            loading_dock=data.get("loading_dock"),
            hvac_condition=data.get("hvac_condition"),
            electrical_capacity=data.get("electrical_capacity"),
        ), sources
    except Exception as e:
        print(f"Site details research error: {e}")
        return SiteResearchDetails(
            zoning="Commercial",
            liquor_license_status="Standard process",
        ), sources


async def research_comparable_stores(
    client: genai.Client,
    city: str,
    state: str,
) -> tuple[List[ComparableStore], List[ResearchSource]]:
    """Research comparable Trader Joe's stores in the region."""

    sources = []
    now = datetime.utcnow()

    query = f"Trader Joe's locations near {city} {state} stores"
    results = google_search(query, 5)
    sources.append(ResearchSource(name="Comparable Stores Search", query=query, fetched_at=now))

    search_context = format_search_results(results)

    prompt = f"""Based on the following search results, identify existing Trader Joe's stores near {city}, {state}.

SEARCH RESULTS:
{search_context}

Find the nearest Trader Joe's locations that could serve as comparable stores.
Output ONLY valid JSON matching this structure:

{{
    "comparable_stores": [
        {{
            "location": "City, State",
            "address": "Full address",
            "distance_miles": 30,
            "annual_revenue": 14000000,
            "store_size_sqft": 12000,
            "years_open": 5,
            "demographics_similar": true
        }}
    ]
}}

Estimate revenue based on typical TJ's performance ($1,000-1,500 per sqft annually)."""

    try:
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=2048),
        )
        data = extract_json_from_response(response.text)

        stores = []
        for s in data.get("comparable_stores", [])[:3]:
            stores.append(ComparableStore(
                location=s.get("location", "Unknown"),
                address=s.get("address", "Unknown"),
                distance_miles=s.get("distance_miles", 50),
                annual_revenue=s.get("annual_revenue"),
                store_size_sqft=s.get("store_size_sqft"),
                years_open=s.get("years_open"),
                demographics_similar=s.get("demographics_similar", True),
            ))

        return stores, sources
    except Exception as e:
        print(f"Comparable stores research error: {e}")
        return [], sources


async def run_research(
    session_id: str,
    address: str,
    city: Optional[str] = None,
    state: Optional[str] = None,
    square_footage: Optional[int] = None,
    on_progress: Optional[callable] = None,
) -> ResearchData:
    """
    Run comprehensive research for a location using Google Search + Gemini.
    """

    # Use defaults if city/state not provided
    city = city or "Unknown City"
    state = state or "Unknown State"
    location = f"{address}, {city}, {state}"

    # Check if we have required API keys
    if not GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY not configured")

    if not GOOGLE_SEARCH_API_KEY or not GOOGLE_SEARCH_CX:
        raise ValueError("Google Search API not configured (need GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_CX)")

    # Initialize Gemini client
    client = genai.Client(api_key=GOOGLE_API_KEY)

    all_sources = []
    now = datetime.utcnow()

    # Run research tasks in parallel where possible
    if on_progress:
        await on_progress("Starting comprehensive market research...")

    # Phase 1: Demographics and Labor (parallel)
    if on_progress:
        await on_progress("Researching demographics and labor market...")

    demographics_task = research_demographics(client, location, city, state)
    labor_task = research_labor_market(client, city, state)

    (demographics, demo_sources), (labor_market, labor_sources) = await asyncio.gather(
        demographics_task, labor_task
    )
    all_sources.extend(demo_sources)
    all_sources.extend(labor_sources)

    # Phase 2: Competition and Demand (parallel)
    if on_progress:
        await on_progress("Analyzing competition and community demand...")

    competitors_task = research_competitors(client, location, city, state)
    demand_task = research_demand_signals(client, location, city, state)

    (competitor_analysis, comp_sources), (demand_signals, demand_sources) = await asyncio.gather(
        competitors_task, demand_task
    )
    all_sources.extend(comp_sources)
    all_sources.extend(demand_sources)

    # Phase 3: Supply chain and Comparable stores (parallel)
    if on_progress:
        await on_progress("Evaluating supply chain and comparable stores...")

    supply_task = research_supply_chain(client, city, state)
    comparable_task = research_comparable_stores(client, city, state)

    (supply_chain, supply_sources), (comparable_stores, comp_store_sources) = await asyncio.gather(
        supply_task, comparable_task
    )
    all_sources.extend(supply_sources)
    all_sources.extend(comp_store_sources)

    # Phase 4: Site details
    if on_progress:
        await on_progress("Gathering site-specific details...")

    site_details, site_sources = await research_site_details(client, address, city, state)
    all_sources.extend(site_sources)

    if on_progress:
        await on_progress("Research complete!")

    return ResearchData(
        session_id=session_id,
        demographics=demographics,
        demand_signals=demand_signals,
        competitor_analysis=competitor_analysis,
        comparable_stores=comparable_stores,
        labor_market=labor_market,
        supply_chain=supply_chain,
        site_details=site_details,
        sources=all_sources,
        fetched_at=now,
        cache_valid_until=now + timedelta(hours=24),
    )

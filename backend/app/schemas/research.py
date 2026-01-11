"""Pydantic schemas for research data."""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class Demographics(BaseModel):
    """Demographics data for a location."""
    population: int = Field(..., description="Total population in area")
    population_growth_5yr: float = Field(..., description="5-year population growth rate")
    median_income: int = Field(..., description="Median household income")
    median_age: float = Field(..., description="Median age of residents")
    education_bachelors_plus: float = Field(..., description="Percentage with bachelor's or higher")
    households: int = Field(..., description="Number of households")
    household_size_avg: float = Field(..., description="Average household size")


class DemandSignals(BaseModel):
    """Community demand signals."""
    petition_signatures: Optional[int] = None
    petition_url: Optional[str] = None
    social_media_mentions: Optional[int] = None
    social_media_hashtag: Optional[str] = None
    local_press_articles: Optional[int] = None
    press_sentiment: Optional[str] = None


class Competitor(BaseModel):
    """Competitor store information."""
    name: str
    address: str
    distance_miles: float
    rating: Optional[float] = None
    review_count: Optional[int] = None
    price_level: Optional[str] = None
    status: str = "active"


class ExistingTJStore(BaseModel):
    """Existing Trader Joe's store nearby (for cannibalization assessment)."""
    address: str
    distance_miles: float
    estimated_annual_sales: Optional[int] = None
    store_size_sqft: Optional[int] = None


class CompetitorAnalysis(BaseModel):
    """Competition analysis for the area."""
    competitors: List[Competitor] = Field(default_factory=list)
    total_competitors: int = 0
    market_saturation: str = Field(..., description="LOW, MEDIUM, or HIGH")
    competitive_advantage: Optional[str] = None
    existing_tj_stores: List[ExistingTJStore] = Field(default_factory=list)
    cannibalization_risk: Optional[str] = Field(None, description="LOW, MEDIUM, or HIGH")


class ComparableStore(BaseModel):
    """Comparable Trader Joe's store data."""
    location: str
    address: str
    distance_miles: float
    annual_revenue: Optional[int] = None
    store_size_sqft: Optional[int] = None
    years_open: Optional[int] = None
    demographics_similar: bool = False


class LaborMarket(BaseModel):
    """Local labor market data."""
    unemployment_rate: float
    retail_wage_avg: float
    retail_wage_range: Optional[dict] = None
    labor_pool_size: str = Field(..., description="Limited, Moderate, or Abundant")
    university_nearby: bool = False
    university_name: Optional[str] = None
    seasonal_workforce: bool = False


class DistributionCenter(BaseModel):
    """Distribution center info."""
    location: str
    distance_miles: float
    drive_time_minutes: Optional[int] = None


class SupplyChain(BaseModel):
    """Supply chain logistics."""
    nearest_dc: DistributionCenter
    delivery_frequency: Optional[str] = None
    route_efficiency: Optional[str] = None
    backup_dc: Optional[DistributionCenter] = None


class ResearchSource(BaseModel):
    """Source of research data."""
    name: str
    query: str
    fetched_at: datetime


class SiteResearchDetails(BaseModel):
    """Additional site details from research."""
    building_age_years: Optional[int] = None
    zoning: Optional[str] = None
    liquor_license_status: Optional[str] = None
    loading_dock: Optional[str] = None
    hvac_condition: Optional[str] = None
    electrical_capacity: Optional[str] = None


class ResearchData(BaseModel):
    """Complete research data for a session."""
    session_id: str
    demographics: Demographics
    demand_signals: DemandSignals
    competitor_analysis: CompetitorAnalysis
    comparable_stores: List[ComparableStore] = Field(default_factory=list)
    labor_market: LaborMarket
    supply_chain: SupplyChain
    site_details: Optional[SiteResearchDetails] = None
    sources: List[ResearchSource] = Field(default_factory=list)
    fetched_at: datetime
    cache_valid_until: Optional[datetime] = None


class ResearchResponse(BaseModel):
    """Response for research data API."""
    session_id: str
    status: str = Field(..., description="pending, in_progress, completed, or failed")
    research: Optional[ResearchData] = None
    error: Optional[str] = None

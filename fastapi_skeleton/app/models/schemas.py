"""Pydantic schemas for API request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional, List

class CustomerAnalysisRequest(BaseModel):
    website: str
    company_name: Optional[str] = None
    country: Optional[str] = None

class CustomerAnalysisResponse(BaseModel):
    industry: Optional[str] = None
    estimated_size: Optional[str] = None
    import_likelihood: int = 0
    recommendation: Optional[str] = None
    grade: str = "C"

class ScriptGenerationRequest(BaseModel):
    company_name: str
    country: str
    product: str
    customer_type: Optional[str] = None
    purpose: str = "develop"
    extra_info: Optional[str] = None

class ScriptGenerationResponse(BaseModel):
    email: str
    whatsapp: str
    linkedin: str
    followup_plan: List[dict] = []

class SeedDataRequest(BaseModel):
    count: int = 10

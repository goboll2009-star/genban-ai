"""Email/WhatsApp/LinkedIn script generation endpoints."""
from fastapi import APIRouter, HTTPException
from app.models.schemas import ScriptGenerationRequest, ScriptGenerationResponse
from app.agents.orchestrator import AgentOrchestrator

router = APIRouter()
orchestrator = AgentOrchestrator()

@router.post("/generate-email", response_model=ScriptGenerationResponse)
async def generate_email(request: ScriptGenerationRequest):
    """Generate outreach emails (Email + WhatsApp + LinkedIn) for a prospect."""
    try:
        # Generate via agent orchestrator
        result = await orchestrator.process_customer(
            company=request.company_name,
            website="",
            country=request.country
        )
        return ScriptGenerationResponse(
            email=result["scripts"].get("email", ""),
            whatsapp=result["scripts"].get("whatsapp", ""),
            linkedin=result["scripts"].get("linkedin", ""),
            followup_plan=result["followup"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

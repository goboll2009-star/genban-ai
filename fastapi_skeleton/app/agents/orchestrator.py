"""
AI Agent Orchestrator — coordinates multi-agent workflow.
"""
from typing import Dict, Any
from app.agents.customer_analysis_agent import CustomerAnalysisAgent
from app.agents.email_generation_agent import EmailGenerationAgent
from app.agents.followup_agent import FollowupAgent
from app.services.rag_service import RAGService

class AgentOrchestrator:
    def __init__(self):
        self.analysis_agent = CustomerAnalysisAgent()
        self.email_agent = EmailGenerationAgent()
        self.followup_agent = FollowupAgent()
        self.rag = RAGService()

    async def process_customer(self, company: str, website: str, country: str) -> Dict[str, Any]:
        # Step 1: Analyze customer
        analysis = await self.analysis_agent.analyze(website, company, country)

        # Step 2: Retrieve relevant knowledge
        similar_cases = await self.rag.search(f"similar cases {company} {country}", top_k=3)

        # Step 3: Generate outreach scripts
        scripts = await self.email_agent.generate(company, country, analysis)

        # Step 4: Generate follow-up plan
        followup = await self.followup_agent.generate_plan(company, country, "develop")

        return {
            "analysis": analysis,
            "scripts": scripts,
            "followup": followup,
            "similar_cases": similar_cases
        }

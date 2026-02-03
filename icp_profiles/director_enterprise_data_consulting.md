# ICP Profile: Director of Enterprise Data - Global Management Consulting Firm

## Overview
This profile represents a Director of Enterprise Data at a global management consulting firm (Big 4 or major strategy firm) managing Databricks as their primary analytics platform with Snowflake for internal reporting. They are responsible for enabling data access for consultants, analysts, and researchers across practice areas while maintaining strict client confidentiality, regulatory compliance for regulated industry clients, and information barriers ("ethical walls") between competing clients.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while maintaining absolute client confidentiality and preventing conflicts of interest.**

## Company Context

### Industry
- Global Management Consulting / Professional Services Firm
- $10-50B in annual revenue
- 50,000-300,000 employees globally
- Multiple practice areas: Strategy, Operations, Technology, M&A, Risk, Sustainability
- Clients across all industries including highly regulated sectors (financial services, healthcare, defense)
- Mix of project-based and managed services engagements

### Data Environment
- **Primary Platforms**: Databricks (primary for analytics, AI/ML) and Snowflake (internal reporting, financials)
- **Cloud Provider**: Multi-cloud (Azure primary for enterprise, AWS for specific practices, GCP for AI/ML)
- **Data Volume**: Petabyte-scale with highly varied client datasets
- **Sensitive Data Types**:
  - Client Confidential Data: Strategy documents, financial models, M&A targets
  - Client Industry Data: Healthcare PHI, financial PII, defense CUI (depending on client)
  - Competitive Intelligence: Market analysis, competitor assessments
  - Engagement Data: Proposals, work products, methodologies
  - Personnel Data: Consultant evaluations, staffing, compensation
  - Research Data: Proprietary benchmarks, industry databases
  - Training Data for AI/ML: Models trained on client-derived insights

### Compliance Requirements
- **Client Confidentiality Agreements**: Strict contractual obligations per engagement
- **Information Barriers**: Ethical walls between competing clients
- **Industry-Specific Client Compliance**: HIPAA for healthcare clients, PCI for retail clients, etc.
- **SEC Requirements**: Independence rules for audit clients (for Big 4)
- **GDPR**: For EU operations and EU client data
- **Professional Standards**: Institute of Management Consultants, relevant bar associations
- **SOC 2**: For managed services and data handling
- **AI/ML Ethics**: Responsible AI policies for client-facing AI solutions

## Current Pain Points

### 1. Client Confidentiality and Ethical Walls
**Primary Pain**: Can't systematically enforce client confidentiality and information barriers in analytics environment

**Current Situation**:
- Consultants work across multiple clients, often competitors
- Client A's data cannot be accessible to teams working on Client B (if competitors)
- Information barriers ("ethical walls" or "Chinese walls") are required
- Current enforcement is largely manual and policy-based, not technical
- Cross-practice collaboration creates accidental exposure risks
- Client data used for benchmarking creates aggregation and inference risks
- AI/ML models trained on one client's data can't be used for competitors

**The Problem - Combinatorial Explosion**:
- Started with ~40 AD groups for practice areas and functions
- Now have **280+ AD groups** and growing
- Every engagement, practice, region, and sensitivity level requires groups
- Examples of the proliferation:
  - `CONSULT_Strategy_Healthcare_ClientX_CoreTeam`
  - `CONSULT_Strategy_Healthcare_ClientY_CoreTeam`
  - `CONSULT_Operations_Retail_ClientZ_Extended`
  - `CONSULT_MnA_TargetA_DealTeam_Restricted`
  - `CONSULT_Tech_FSI_BenchmarkData_Anonymized`
  - `CONSULT_Research_IndustryDB_ProprietaryOnly`
  - `CONSULT_Risk_RegCompliance_MultiClient_Masked`
  - `CONSULT_AI_TrainingData_NonClientSpecific`
  - And hundreds more across engagements and practices...

**Why This Happens**:
- No way to dynamically filter data based on engagement assignment
- Can't say "show this consultant only data for their assigned engagements"
- Information barriers require separate groups for each client relationship
- M&A deal teams have especially strict access requirements
- Benchmark and research data has complex lineage from client sources
- Rotating staff across engagements creates constant access churn

**Business Impact**:
- Risk management spending **60+ hours/week** managing ethical wall compliance
- New engagement staffing delayed **2-3 weeks** for access provisioning
- Client proposals delayed by benchmark data access approvals
- Knowledge management initiatives blocked by confidentiality concerns
- **Client confidence risk** from inadequate confidentiality controls
- Regulatory risk from accidental information barrier breaches
- Lost competitive advantage from inability to leverage firm-wide insights
- AI/ML innovation stalled by training data governance concerns

### 2. M&A and Deal Team Data Isolation
**Primary Pain**: Mergers and acquisitions practice requires absolute data isolation that current tools can't guarantee

**Current State**:
- M&A deal teams handle extremely sensitive transaction data
- Target company information is highly confidential until announcement
- Multiple simultaneous deals may involve competitors or related parties
- Consultants may advise both buyer and seller in different deals
- No systematic enforcement of deal team isolation
- Accidental exposure can result in insider trading liability

**Business Impact**:
- Regulatory exposure for inadequate information barriers
- Client trust erosion from confidentiality concerns
- Deal team productivity reduced by manual controls
- Inability to leverage M&A expertise across deals
- Professional liability risk from information leakage

### 3. Multi-Industry Client Compliance
**Primary Pain**: Clients in regulated industries require their data be handled per their compliance requirements

**Current State**:
- Healthcare clients require HIPAA compliance for PHI
- Financial services clients require PCI, GLBA compliance
- Defense clients require ITAR/CUI handling
- Each engagement may have different compliance requirements
- Consultants aren't experts in every client's regulatory framework
- No automated enforcement of client-specific compliance requirements

**Business Impact**:
- Client audit findings on data handling
- Risk of client contract breach
- Difficulty staffing consultants across industries due to compliance complexity
- Manual compliance review delaying engagement work
- Potential regulatory exposure for client data mishandling

### 4. AI/ML Training Data Governance
**Primary Pain**: Can't safely leverage client-derived insights for AI/ML development

**Current State**:
- Firm is developing AI/ML solutions for client delivery
- Training data often derived from client engagement work
- Can't train models on one client's data and deploy for competitors
- No systematic tracking of data lineage for AI/ML models
- Risk of inadvertent client insights embedded in models
- Clients increasingly asking about AI training data sources

**Business Impact**:
- AI/ML innovation stalled by data governance concerns
- Competitive disadvantage in AI-powered consulting offerings
- Client concerns about their data used for AI training
- Inability to create firm-wide AI capabilities
- Risk of client insights leaking through AI models

### 5. Knowledge Management and Benchmarking Challenges
**Primary Pain**: Can't safely build and leverage firm knowledge base without client confidentiality risks

**Current State**:
- Firm has decades of engagement insights across industries
- Benchmark databases need to be sanitized from client-identifiable data
- Research teams need to create industry insights without exposing specific clients
- Knowledge management systems don't integrate with analytics access controls
- Consultants can't search firm knowledge safely without risk exposure
- Aggregation of "anonymized" data can still identify clients

**Business Impact**:
- Knowledge management investments underutilized
- Benchmark data access restricted to prevent inference
- Research teams can't leverage full firm data assets
- New consultants can't learn from firm history effectively
- Competitive disadvantage from inability to leverage institutional knowledge

## Technical Environment

### Current Data Stack
- **Cloud Provider**: Azure (primary), AWS for some practices, GCP for AI/ML
- **Data Lakehouse**: Databricks Premium/Enterprise
  - Unity Catalog adoption in progress
  - 500+ active consultants and analysts
  - Client analytics, industry benchmarks, AI/ML development
- **Data Warehouse**: Snowflake Enterprise Edition
  - 80+ databases
  - 500+ schemas
  - 25,000+ tables
  - 400+ active users
- **Collaboration**: Microsoft 365, SharePoint, Teams
- **Data Sources**: Client data, industry databases, proprietary research, public data
- **BI Tools**: Tableau, Power BI
- **Data Catalog**: Collibra (for data discovery and lineage)
- **Identity Provider**: Azure AD with engagement assignment attributes

### Current Access Control Architecture
```
[Engagement Staffing in Workday/Resource Management] 
    → [Risk Management Review]
    → [Information Barrier Check (manual)]
    → [IAM Team Creates AD Group (if new engagement)]
    → [AD Group syncs to Databricks]
    → [AD Group syncs to Snowflake]
    → [SharePoint permissions set separately]
    → [Manual tracking of ethical walls]
```

### Key Data Domains Requiring Protection
1. **Client Engagement Data**: Work products, analyses, recommendations
2. **M&A/Deal Data**: Targets, valuations, due diligence findings
3. **Benchmark Data**: Industry metrics, anonymized client data
4. **Research Data**: Proprietary studies, market analyses
5. **Proposal Data**: Competitive intelligence, pricing, strategies
6. **Personnel Data**: Evaluations, staffing, compensation
7. **AI/ML Training Data**: Curated datasets for model development

## Stakeholder Map

### Primary Buyer
- **Title**: Director of Enterprise Data, Chief Data Officer, or Chief Technology Officer
- **Reports to**: CIO, COO, or CEO (for smaller firms)
- **Budget**: $500K - $2M for data governance initiatives
- **Priorities**: Enable knowledge sharing, protect client confidentiality, enable AI/ML innovation

### Key Influencers
1. **Chief Risk Officer / General Counsel**
   - Cares about: Client confidentiality, ethical walls, regulatory compliance, professional liability
   - Must satisfy: Clients, regulators, professional standards bodies
   
2. **Practice Leaders (Strategy, Operations, etc.)**
   - Cares about: Consultant productivity, client delivery, knowledge leverage
   - Must satisfy: Client satisfaction, engagement profitability
   
3. **Chief Knowledge Officer / VP of Research**
   - Cares about: Knowledge management, benchmarking, firm-wide insights
   - Must satisfy: Knowledge utilization metrics, research quality
   
4. **Chief AI/Digital Officer**
   - Cares about: AI/ML innovation, responsible AI, competitive differentiation
   - Must satisfy: AI strategy delivery, client AI offerings

5. **Chief Information Security Officer (CISO)**
   - Cares about: Data protection, access controls, breach prevention
   - Must satisfy: SOC 2, client security requirements

### Decision Process
- **Timeline**: 4-6 months (professional services firms can move quickly when risk-aligned)
- **Approval Path**: Director → CTO/CIO → Risk/Legal → CFO (for larger investments) → Partnership approval for major initiatives
- **Key Milestones**: Risk assessment, practice leader buy-in, pilot, partnership approval
- **Special Considerations**: May require partnership vote for firm-wide initiatives

## Buying Triggers

### Immediate Triggers (Act Now)
1. **Client confidentiality incident** or near-miss breach
2. **Information barrier failure** discovered by risk management
3. **Client audit finding** on data handling practices
4. **SEC inquiry** (for Big 4) about independence or information barriers
5. **Major client loss** due to confidentiality concerns

### Near-Term Triggers (Next 6 Months)
1. **AI/ML initiative** blocked by training data governance concerns
2. **Knowledge management modernization** project
3. **New regulated industry practice** (healthcare, defense) with compliance needs
4. **M&A practice growth** requiring better deal team isolation
5. **Client request** for enhanced data protection commitments

### Strategic Triggers (12+ Months)
1. **Digital transformation** with firm-wide analytics ambitions
2. **Competitive pressure** from AI-enabled consulting offerings
3. **Merger with another firm** requiring data integration
4. **New geographic expansion** with different regulatory requirements
5. **ESG/sustainability practice** requiring new data capabilities

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a consultant is staffed on a new engagement and needs access to the client's data."
- "How do you currently enforce information barriers between competing clients?"
- "How do you handle it when a consultant needs to work on engagements for clients that are competitors?"
- "What's your approach to AI/ML training data when insights are derived from client work?"
- "How do you enable your research team to create benchmarks without revealing specific clients?"

### Mid Stage (Evaluation)
- Requests technical deep dive on engagement-based access control
- Asks about information barrier enforcement capabilities
- Wants to understand AI/ML training data governance features
- Introduces Risk Officer and General Counsel
- Asks about professional services references

### Late Stage (Decision)
- Proposes specific POC scope (e.g., one practice area or M&A deal teams)
- Discusses partnership approval process
- Asks for professional services firm references
- Wants executive briefing for leadership team
- Requests SOC 2 and security documentation

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): AD groups + SharePoint permissions + manual information barrier tracking
2. **Native platform features**: Unity Catalog, Snowflake RBAC
3. **Collibra**: Deployed for data cataloging; sometimes expected to enforce access
4. **Build in-house**: Custom policy engine on top of platforms
5. **Competitors**: Privacera, BigID

### Why Collibra Can't Solve This
- Collibra provides excellent data cataloging, lineage, and governance workflows
- **However**: Collibra does not directly provision or enforce access in Databricks or Snowflake
- Can document information barriers but can't technically enforce them
- No real-time policy enforcement at query time
- Can't dynamically filter client data based on engagement assignment
- Access request workflows exist but implementation is manual
- **Customer Confusion**: "Data governance" positioning suggests access enforcement; actual enforcement requires separate tooling

### Why Change Now?
- Information barrier near-miss creating risk management urgency
- AI/ML initiatives blocked by training data governance concerns
- Client increasingly asking about data protection commitments
- Collibra investment not delivering expected access enforcement
- Competitive pressure from AI-enabled consulting rivals

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Time-to-access**: < 4 hours for new engagement access (from 2-3 weeks)
- **Information barriers**: Automated enforcement with audit trail
- **Manual effort**: 70% reduction in ethical wall compliance work
- **Client confidence**: Demonstrable access controls for client audits
- **Coverage**: 100% of client data under fine-grained controls

### After 12 Months
- **Knowledge leverage**: Firm-wide insights accessible with appropriate anonymization
- **AI/ML enablement**: Training data governance enabling responsible AI development
- **Self-service**: 65% of access requests automated
- **Cross-platform consistency**: 100% policy sync between Databricks and Snowflake
- **Risk reduction**: Zero information barrier breaches
- **Competitive advantage**: AI/ML offerings enabled by governed training data

## Questions This Persona Asks

### Discovery Phase
- "Walk me through what happens when a consultant is staffed on a new engagement."
- "How do you enforce information barriers between competing clients today?"
- "What happens when a consultant rotates from one client engagement to a competitor's engagement?"
- "How do you enable your research team to create benchmarks without revealing clients?"
- "How do you govern AI/ML training data when insights come from client work?"
- "How do you handle multi-industry client compliance - HIPAA for healthcare clients, etc.?"

### Evaluation Phase
- "Who else in professional services is using this?"
- "How do you dynamically enforce engagement-based access?"
- "Can this integrate with our Collibra catalog?"
- "How do you handle the information barrier requirements for M&A deal teams?"
- "What does implementation look like for a global firm?"

### Decision Phase
- "Can we pilot with one practice area - maybe M&A or healthcare?"
- "What are the total costs including global implementation?"
- "How do you support multi-region deployment with different data residency?"
- "Can you provide 2-3 professional services references?"
- "What's your SOC 2 certification status?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding client confidentiality and information barrier challenges:
- "Tell me about how you handle data access for consultants across different client engagements today."
- "How many AD groups do you have? How has that grown as your analytics capabilities expanded?"
- "Walk me through how you enforce information barriers between competing clients."
- "How do you handle it when a consultant needs access to benchmark data that includes insights from competitor clients?"
- "What's your biggest challenge with AI/ML training data governance?"

**Key Discovery Goal**: Uncover the information barrier complexity and the AI/ML training data governance challenges.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar professional services firm] solved this with attribute-based access control..."
- "Let me show you what a policy looks like for engagement-based data filtering..."
- "Information barriers are enforced automatically based on engagement assignment..."
- "Benchmark data can be accessed with automatic anonymization of client-identifiable information..."
- "AI/ML training data governance enables responsible AI development while respecting client boundaries..."

### Close (Next Steps)
Move toward pilot or evaluation:
- "Would it make sense to do a 60-day POC with your M&A practice or a specific industry group?"
- "I'd like to bring our professional services specialist to talk with your risk management team."
- "Can I show this to your Chief Knowledge Officer to discuss benchmark data governance?"
- "What would a successful pilot look like for your AI/ML initiatives?"

## Key Talking Points (Product Positioning)

### Information Barrier Enforcement
- Automatic enforcement based on engagement assignment and client relationships
- Real-time policy evaluation prevents accidental access
- Complete audit trail for risk management and client assurance
- Consultant rotation handled automatically as staffing changes

### AI/ML Training Data Governance
- Track data lineage from client engagements through model training
- Enforce client-specific restrictions on model deployment
- Enable responsible AI development with proper governance
- Support client inquiries about AI training data sources

### Multi-Client Compliance
- Inherit client-specific compliance requirements (HIPAA, PCI, etc.)
- Healthcare client data handled per HIPAA requirements automatically
- Defense client CUI handled per appropriate standards
- Policies adapt to client industry without consultant expertise

### Professional Services Use Cases
- Consultants: See only their assigned engagement data
- M&A deal teams: Complete isolation from conflicting deals
- Research teams: Benchmark access with client anonymization
- AI/ML teams: Training data with client boundary enforcement
- Partners: Cross-engagement visibility with appropriate controls
- Knowledge management: Firm-wide search with confidentiality filters

## Red Flags (Deal Breakers)

1. **No information barrier requirements**: If single-client focus, complexity may not justify
2. **Very small firm**: <500 consultants may not have scale to justify investment
3. **Recently invested heavily in Collibra for "access governance"**: May need education on catalog vs. enforcement
4. **No AI/ML ambitions**: Missing a key value driver
5. **Partnership unwilling to invest**: Data governance may not be a partnership priority
6. **Major platform migration underway**: May need to wait for analytics platform stability

## Notes for AEs

- **Lead with client confidentiality risk** - Partners deeply fear client trust erosion
- **Address the Collibra gap** - Many consulting firms think their catalog handles access
- **Use information barrier/ethical wall terminology** - This resonates with risk management
- **Emphasize AI/ML enablement** - Competitive pressure from AI consulting is real
- **Use professional services language**: Engagement, staffing, practice, partner, utilization, ethical walls
- **Bring risk management expertise early** - General Counsel and Risk Officer involvement is critical
- **Provide professional services references** - Peer validation essential
- **Understand partnership dynamics** - Decision-making may involve partnership approval
- **M&A practice angle resonates** - Deal team isolation is universally painful

**Key Insight**: Professional services firms face unique pressure from the combination of client confidentiality obligations, information barrier requirements, and the desire to leverage firm-wide knowledge and AI capabilities. The AD group model that worked for practice-level access cannot scale to engagement-level confidentiality while enabling knowledge sharing.

## Sample Value Proposition

"We help global consulting firms eliminate the unsustainable proliferation of AD groups while ensuring client confidentiality and information barrier compliance across all engagements. Instead of managing 280+ AD groups that grow exponentially with every new engagement and client relationship, our platform provides attribute-based access control that works across Databricks and Snowflake. This means consultants automatically see only their assigned engagement data, information barriers are enforced technically rather than just by policy, and your research team can create benchmarks with automatic client anonymization. Firms like [Reference Customer] have reduced their ethical wall compliance burden by 70% while enabling AI/ML initiatives that were previously blocked by training data governance concerns."

**Alternative Short Version:**
"We solve the client confidentiality problem for consulting firms. Instead of 280+ AD groups across engagements and practices, you define attribute-based policies that automatically enforce information barriers and engagement-based access. Consultants see what they need, ethical walls are technically enforced, and your AI/ML initiatives can finally move forward with proper training data governance."

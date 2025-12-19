# ICP Profile: VP of Data Platform - FinTech Unicorn

## Overview
This profile represents a VP of Data Platform at a high-growth FinTech company (lending, payments, banking-as-a-service, or wealth management) managing primarily Databricks with Snowflake for BI workloads. They are responsible for enabling rapid data access for a fast-growing team of data scientists, engineers, and analysts while maintaining SOC 2 compliance and satisfying bank partnership requirements for customer financial data protection.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - without slowing down the pace of innovation.**

## Company Context

### Industry
- High-growth FinTech company (Series C-E or recently public)
- Product lines may include: consumer/SMB lending, payments, banking-as-a-service, robo-advisory, cryptocurrency
- 1-10 million customers with rapid growth trajectory
- 300-1500 employees, with data org growing 50%+ annually
- Bank partnerships or charter requiring regulatory compliance

### Data Environment
- **Primary Platforms**: Databricks (primary for ML and data engineering) and Snowflake (for BI and analytics)
- **Cloud Provider**: AWS or GCP (cloud-native architecture)
- **Data Volume**: Petabyte-scale with rapid growth; real-time streaming data
- **Sensitive Data Types**:
  - Customer PII: SSN, dates of birth, addresses, email, phone
  - Financial account data: bank account numbers, routing numbers, balances
  - Credit data: credit scores, credit reports, bureau data
  - Transaction data: payment history, spending patterns, income verification
  - Loan data: application details, underwriting decisions, loan terms
  - Authentication data: passwords (hashed), MFA tokens, device fingerprints
  - KYC/AML data: identity verification documents, sanctions screening results

### Compliance Requirements
- **SOC 2 Type II**: Annual certification required for enterprise customers and bank partners
- **PCI DSS**: If handling payment card data
- **GLBA**: If offering financial products
- **State Lending Regulations**: State-by-state compliance for lending products
- **CCPA/CPRA**: California consumer privacy rights
- **Bank Partner Requirements**: Often stricter than regulatory minimums
- **SEC Regulations**: If offering investment products
- **BSA/AML**: Anti-money laundering requirements

## Current Pain Points

### 1. Hypergrowth Creating Access Chaos
**Primary Pain**: Data team growth has outpaced governance capabilities

**Current Situation**:
- Data org grew from 30 to 200+ people in 2 years
- Started with informal access (everyone trusted, small team)
- Now have 150+ roles/groups that evolved organically
- No systematic approach to access provisioning
- "Just add them to the data science Slack channel and give them access"
- Founders' mentality of "move fast, we'll fix it later" hitting limits

**What This Creates**:
- **No Clear Access Model**: Mix of individual grants, service accounts, and broad roles
- **Over-Provisioning**: New hires get same access as senior engineers "to not slow them down"
- **No Offboarding Process**: Departed employees still have access weeks later
- **Audit Nightmares**: SOC 2 auditors find issues every year
- **Bank Partner Concerns**: Partner banks questioning data governance posture
- **Compliance Debt**: Known issues that "we'll fix next quarter" accumulating

**Business Impact**:
- SOC 2 audit findings requiring remediation and management responses
- Bank partnership renewals at risk due to compliance concerns
- Series D/E due diligence uncovering governance gaps
- IPO readiness concerns from finance and legal
- Data scientists spending time on access issues instead of models
- Engineering velocity slowed by ad-hoc access requests

### 2. Bank Partner and Regulatory Scrutiny
**Primary Pain**: Bank partners and regulators demanding enterprise-grade governance

**Current State**:
- Bank partners conduct annual security assessments
- Partner banks have specific data handling requirements
- OCC/FDIC oversight increasing for FinTech-bank partnerships
- Regulators asking "who has access to customer data and why?"
- Can't demonstrate least-privilege access to auditors
- Data residency requirements for certain customer segments

**Business Impact**:
- Risk of bank partner termination (existential threat)
- Regulatory enforcement actions
- Consent order risk affecting growth plans
- Higher compliance costs as remediation
- Leadership time consumed by regulatory responses

### 3. Lack of Fine-Grained Access Control
**Primary Pain**: Current access model is too coarse for regulatory requirements

**Current State**:
- Database/schema-level permissions don't meet bank partner requirements
- Can't dynamically filter data based on employee role or product line
- ML engineers can see all customer data, not just what models need
- No row-level security based on customer segment or geography
- Can't mask SSN/account numbers for analysts who don't need full data
- Production vs. development data access not properly segmented

**Business Impact**:
- Over-provisioning access to maintain engineering velocity
- Compliance findings in every audit
- Risk of insider threat or accidental data exposure
- Can't enable product teams to self-serve analytics safely
- Shadow data sets created with "sanitized" data

### 4. Multi-Product Line Complexity
**Primary Pain**: Different products have different data sensitivity and regulatory requirements

**Current State**:
- Lending product has different compliance requirements than payments
- Crypto product (if applicable) has entirely different regulatory framework
- No automated way to segment access by product line
- Engineers work across products but shouldn't have blanket access
- State-by-state lending data has different restrictions
- Investment product data has SEC requirements

**Business Impact**:
- Compliance complexity across product lines
- Difficulty onboarding engineers to specific products
- Risk of cross-product data leakage
- Audit scope creep as products multiply

### 5. Inadequate Audit and Monitoring
**Primary Pain**: Can't answer "who accessed what customer data and when?" quickly

**Current State**:
- Databricks and Snowflake have separate audit logs
- No unified view of data access across platforms
- Can't detect anomalous access patterns
- Incident response requires manual log correlation
- SOC 2 evidence collection takes weeks
- Bank partner questionnaires take days to complete

**Business Impact**:
- Slow incident response increasing breach impact
- Weeks of preparation for SOC 2 audits
- Bank partner questionnaires consuming engineering time
- Can't detect insider threats
- Compliance team overwhelmed with manual processes

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (most common) or GCP, cloud-native
- **Data Lakehouse**: Databricks Premium/Enterprise
  - Unity Catalog (possibly recently adopted or in progress)
  - 100+ active data scientists and engineers
  - Real-time ML models for underwriting, fraud, personalization
- **Data Warehouse**: Snowflake
  - 50+ databases
  - 200+ active analysts and product managers
  - BI and analytics workloads
- **Data Sources**: Core banking/lending platform, payment processors, credit bureaus, KYC providers, customer applications
- **BI Tools**: Looker, Mode, Metabase, or Tableau
- **Data Pipeline**: Airflow, dbt, Fivetran/Airbyte
- **Identity Provider**: Okta (most common) with SCIM

### Current Access Control Architecture
```
[Slack Request or JIRA Ticket] 
    → [Manager Approval (informal)]
    → [Data Platform Engineer grants access manually]
    → [Individual grants in Databricks]
    → [Separate grants in Snowflake]
    → [No systematic tracking or review]
```

### Key Data Domains Requiring Protection
1. **Customer Identity**: PII, KYC documents, identity verification
2. **Financial Accounts**: Bank accounts, balances, routing numbers
3. **Credit Data**: Credit scores, bureau reports, credit decisions
4. **Transaction Data**: Payment history, spending patterns
5. **Underwriting Data**: Loan applications, income verification, decisions
6. **ML Features**: Derived features for models (often sensitive)
7. **Product Analytics**: Usage patterns, conversion data

## Stakeholder Map

### Primary Buyer
- **Title**: VP of Data Platform, VP of Data Engineering, Head of Data, or Chief Data Officer
- **Reports to**: CTO, VP of Engineering, or CEO
- **Budget**: $200K - $800K for data governance initiatives
- **Priorities**: Enable data science velocity, pass SOC 2, satisfy bank partners, prepare for scale/IPO

### Key Influencers
1. **Chief Information Security Officer (CISO) / Head of Security**
   - Cares about: SOC 2 compliance, bank partner requirements, breach prevention
   - Must satisfy: Auditors, bank partners, board
   
2. **Chief Compliance Officer / Head of Compliance**
   - Cares about: Regulatory compliance, bank partner relationships, state licensing
   - Must satisfy: Regulators, bank partners, investors
   
3. **VP of Engineering / CTO**
   - Cares about: Engineering velocity, developer experience, platform reliability
   - Must satisfy: Product delivery, engineering satisfaction
   
4. **Head of Data Science**
   - Cares about: Model development speed, data access, experimentation
   - Must satisfy: Model performance, time-to-production

5. **CFO / Head of Finance**
   - Cares about: Audit efficiency, IPO readiness, compliance costs
   - Must satisfy: Auditors, board, investors

### Decision Process
- **Timeline**: 2-4 months (faster than traditional enterprise)
- **Approval Path**: VP Data → CTO/CISO alignment → CFO (budget) → Quick procurement
- **Key Milestones**: Technical evaluation, security review, pilot, contract
- **Culture**: Move fast, prove value quickly, iterate

## Buying Triggers

### Immediate Triggers (Act Now)
1. **SOC 2 audit finding** related to data access controls
2. **Bank partner audit finding** or remediation requirement
3. **Regulatory inquiry** about data governance practices
4. **Data breach or near-miss** incident
5. **IPO preparation** uncovering governance gaps

### Near-Term Triggers (Next 3 Months)
1. **New bank partnership** with stricter requirements
2. **Series funding round** with due diligence questions
3. **Rapid team growth** outpacing current governance
4. **New product launch** with different compliance requirements
5. **Unity Catalog adoption** creating governance window

### Strategic Triggers (6+ Months)
1. **IPO planning** requiring SOX readiness
2. **International expansion** with GDPR requirements
3. **Banking charter pursuit** requiring bank-grade governance
4. **Enterprise customer requirements** for data security
5. **M&A activity** requiring data governance integration

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a new data scientist joins and needs access to customer data."
- "How has your data access model evolved as you've grown from 30 to 200+ people?"
- "What did your last SOC 2 audit say about data access controls?"
- "How do your bank partners evaluate your data governance practices?"
- "What happens when someone leaves - how quickly is their access revoked?"

### Mid Stage (Evaluation)
- Requests technical deep dive on Databricks and Snowflake integration
- Asks about time-to-implement (speed matters)
- Wants to understand impact on developer experience
- Introduces CISO and compliance team
- Asks for FinTech references

### Late Stage (Decision)
- Proposes quick pilot scope (2-4 weeks)
- Discusses implementation timeline aligned with SOC 2 cycle
- Asks about pricing model and scaling
- Wants to see Unity Catalog integration
- Requests references from similar-stage FinTech companies

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Ad-hoc access grants, spreadsheets
2. **Native platform features**: Unity Catalog, Snowflake RBAC
3. **Build in-house**: "We'll build it ourselves" (common FinTech mentality)
4. **Competitors**: Privacera, BigID

### Why Change Now?
- SOC 2 findings creating urgency
- Bank partner relationship at risk
- Funding round due diligence questions
- Team growth exceeding governance capacity
- IPO readiness requirements

## Success Metrics (What Good Looks Like)

### After 3 Months
- **Time-to-access**: < 1 hour (from days of ad-hoc process)
- **Offboarding**: Access revoked within 1 hour of departure
- **SOC 2 readiness**: Clean evidence collection for next audit
- **Developer experience**: No increase in friction for legitimate access
- **Coverage**: 100% of customer PII under fine-grained controls

### After 6 Months
- **SOC 2 audit**: Zero data access findings
- **Bank partner audit**: Pass with no remediation required
- **Self-service**: 80% of access requests automated
- **Cross-platform consistency**: 100% policy sync between Databricks and Snowflake
- **Audit efficiency**: Evidence collection in hours instead of weeks
- **Compliance posture**: Ready for IPO-level scrutiny

## Questions This Persona Asks

### Discovery Phase
- "What happens when a new data scientist joins and needs access to start working?"
- "How has your access model changed as you've scaled?"
- "What did your last SOC 2 or bank partner audit say about data access?"
- "How quickly can you revoke access when someone leaves?"
- "How do you segment access across different product lines?"
- "What's your biggest governance headache right now?"

### Evaluation Phase
- "Who else in FinTech is using this? Similar stage companies?"
- "How does this integrate with Unity Catalog?"
- "What's the implementation timeline? We need this before our next SOC 2."
- "How does this impact developer experience and velocity?"
- "Can we do a quick pilot to prove value?"

### Decision Phase
- "Can we start with a 3-week pilot on our core data?"
- "What's the total cost and how does it scale?"
- "What does implementation require from my team?"
- "How do you handle our multi-cloud setup?"
- "Can you provide 3 FinTech references at similar scale?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding their growth journey and current pain:
- "Tell me about how your data access model has evolved as you've grown. What worked at 30 people that's breaking at 200?"
- "Walk me through what happens when a new data scientist joins today."
- "What did your last SOC 2 audit or bank partner review say about data access controls?"
- "How do you currently handle offboarding - how quickly does access get revoked?"

**Key Discovery Goal**: Uncover the chaos from hypergrowth and the pressure from bank partners/auditors.

### Middle (Solution Fit)
Connect pain to capabilities with speed emphasis:
- "Here's how [similar FinTech] solved this in 6 weeks..."
- "Let me show you what a policy looks like for your use case..."
- "Data scientists get the access they need without the security team being a bottleneck..."
- "Bank partners get the audit evidence they need automatically..."
- "Unity Catalog integration means you're not rebuilding your architecture..."

### Close (Next Steps)
Move toward fast pilot:
- "Would it make sense to do a 3-week pilot before your next SOC 2 cycle?"
- "I'd like to connect you with [similar FinTech] who just went through this."
- "What would success look like for a quick proof of value?"
- "Can I show this to your CISO to get security buy-in?"

## Key Talking Points (Product Positioning)

### Speed Without Sacrificing Security
- Implement in weeks, not months
- No impact on developer velocity
- Self-service access that satisfies compliance
- Works with existing Unity Catalog investment

### SOC 2 and Bank Partner Ready
- Automated evidence collection for audits
- Centralized audit log across all platforms
- Pre-built compliance reports
- Bank partner questionnaire responses automated

### Scale-Ready Governance
- Policy-as-code that scales with team growth
- Automated provisioning and deprovisioning
- Handles multi-product complexity
- Grows from Series C to IPO

### FinTech-Specific Use Cases
- ML engineers: Access to features without raw PII
- Analysts: Masked SSN/account numbers for reporting
- Product teams: Self-service analytics with guardrails
- Underwriting: Full data for credit decisions, restricted for reporting
- Cross-product: Segment access by product line automatically

## Red Flags (Deal Breakers)

1. **No compliance pressure**: Without SOC 2 findings or bank partner concerns, may not be urgent
2. **Very early stage**: Pre-Series B may not have budget or need
3. **"We'll build it ourselves"**: Strong NIH culture may block purchase
4. **No bank partnerships**: If self-funded or crypto-only, different compliance bar
5. **Recently implemented competitor**: May need to wait
6. **No data platform maturity**: Still on spreadsheets, not ready for governance

## Notes for AEs

- **Lead with speed** - FinTech culture values velocity; show fast time-to-value
- **Use SOC 2 and bank partner pressure** - These are existential concerns
- **Speak their language**: Databricks, Unity Catalog, dbt, Airflow, Okta
- **Emphasize developer experience** - They'll reject anything that slows engineers
- **Offer fast pilot** - 3-4 weeks, prove value quickly, expand
- **Connect to IPO readiness** - CFO cares about this
- **Reference similar-stage companies** - They want to see peers, not Fortune 500
- **Be prepared for technical depth** - These teams are highly technical
- **Short sales cycle** - 2-4 months is typical; move fast
- **Land and expand** - Start with core use case, grow over time

**Key Insight**: FinTech companies often have the compliance requirements of a bank but the culture of a startup. They need enterprise-grade governance that doesn't slow down their engineering velocity. The growth from startup access chaos to regulated institution is painful without the right tools.

## Sample Value Proposition

"We help high-growth FinTech companies implement bank-grade data governance without slowing down engineering velocity. Instead of manual access grants that create SOC 2 findings and bank partner concerns, our platform provides attribute-based access control that works across Databricks and Snowflake. This means data scientists get immediate access to what they need, offboarding happens automatically, and your bank partners get the audit evidence they require. Companies like [Reference FinTech] implemented in 6 weeks, passed their SOC 2 with zero data access findings, and satisfied their bank partner's annual security review."

**Alternative Short Version:**
"We solve the 'startup access chaos to regulated institution' problem. You define policies once, data scientists get automatic access, offboarding is instant, and SOC 2 auditors get clean evidence. Bank partners stop asking questions. All in weeks, not months, with no impact on developer velocity."

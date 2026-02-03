# ICP Profile: Head of Data Engineering - Mid-Market SaaS Company

## Overview
This profile represents a Head of Data Engineering at a mid-market B2B SaaS company ($100M-$500M ARR) managing Snowflake as their primary platform. They are responsible for enabling data access for product analytics, customer success, finance, and sales teams while maintaining SOC 2 compliance, supporting enterprise customer security requirements, and navigating the transition from startup data culture to enterprise-grade governance.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while maintaining the speed and agility that fueled the company's growth.**

## Company Context

### Industry
- B2B SaaS Company (vertical software, horizontal platform, or infrastructure)
- $100M-$500M ARR with 50-100% YoY growth
- 500-2,000 employees, rapidly growing
- 500-5,000 enterprise customers
- Series D/E or recently IPO'd
- Expanding from SMB/mid-market into enterprise segment

### Data Environment
- **Primary Platform**: Snowflake (primary and nearly exclusive analytics platform)
- **Cloud Provider**: AWS (most common) or GCP
- **Data Volume**: Terabyte to petabyte scale with rapid growth
- **Sensitive Data Types**:
  - Customer PII: User profiles, contact information, authentication data
  - Customer Data: Product usage, feature adoption, behavioral analytics
  - Financial Data: Billing, subscriptions, revenue recognition
  - Sales Data: Pipeline, deal information, account intelligence
  - Support Data: Tickets, conversations, customer health scores
  - Product Telemetry: Usage patterns, errors, performance metrics
  - Enterprise Customer Data: Multi-tenant customer data requiring isolation

### Compliance Requirements
- **SOC 2 Type II**: Required for enterprise sales; annual audit
- **GDPR**: For EU customers and operations
- **CCPA/CPRA**: For California customer data
- **HIPAA**: If serving healthcare customers (BAA requirements)
- **Enterprise Customer Security Requirements**: Often stricter than regulatory minimums
- **FedRAMP**: If pursuing federal government customers
- **ISO 27001**: Increasingly requested by enterprise customers

## Current Pain Points

### 1. Startup to Enterprise Governance Transition
**Primary Pain**: Outgrowing the informal access model that worked when the company was smaller

**Current Situation**:
- Data team grew from 5 to 50+ people in 3 years
- Originally everyone had broad access - "we're all in this together" mentality
- Engineering and data scientists had admin-level access for agility
- Security controls were minimal - trust-based culture
- Now enterprise customers are asking detailed security questions
- SOC 2 auditors finding issues with access controls
- Board and investors asking about data governance

**The Problem - Organic Chaos**:
- Started with **5-10 roles** for small team
- Now have **120+ roles and grants** with no clear logic
- Access was granted ad-hoc and never cleaned up
- No systematic provisioning or deprovisioning process
- Roles named inconsistently (some by person, some by function, some by project)
- Examples of the current mess:
  - `JOHN_ADMIN_ROLE` (John left 18 months ago)
  - `DATA_SCIENCE_PROD_ALL` (overly broad, no one knows why)
  - `TEMP_MARKETING_Q3_CAMPAIGN` (still exists from 2 years ago)
  - `CUSTOMER_SUCCESS_LIMITED` vs `CUSTOMER_SUCCESS_FULL` (unclear difference)
  - `PRODUCT_ANALYTICS` (has different permissions than expected)
  - Dozens of individual grants that bypass roles entirely

**Why This Happened**:
- Speed was prioritized over governance during growth phase
- No dedicated security or access management function until recently
- "We'll fix it later" became years of technical debt
- Each team lead granted access their own way
- No offboarding process - departing employees' access never revoked
- Service accounts created for integrations with overly broad permissions

**Business Impact**:
- SOC 2 audit findings requiring remediation
- Enterprise deals delayed by security questionnaire concerns
- **No one knows who has access to what** - institutional knowledge lost
- Departing employees retain access (discovered during audit)
- Service account credentials scattered across systems
- Product usage data accessible to anyone (customer privacy concern)
- Sales can see competitor deal information (potential legal issue)
- Estimated **$500K+** in at-risk enterprise deals due to security concerns

### 2. Multi-Tenant Customer Data Isolation
**Primary Pain**: Enterprise customers require their data be isolated from other customers and internal teams

**Current State**:
- SaaS product stores all customer data in shared Snowflake databases
- Enterprise customers asking "who at your company can see our data?"
- No technical enforcement of customer data boundaries
- Support staff can see all customer data (not just their accounts)
- Product analytics queries span all customers indiscriminately
- Some enterprise customers require dedicated environments (costly)

**Business Impact**:
- Enterprise deal friction from customer data security concerns
- Customer contract breaches if data isolation promises aren't kept
- Requests for dedicated instances increasing infrastructure costs
- GDPR/CCPA compliance concerns for customer data access
- Risk of accidental data exposure between customers

### 3. SOC 2 and Security Questionnaire Pain
**Primary Pain**: Can't efficiently demonstrate compliance to auditors and prospects

**Current State**:
- SOC 2 auditors find access control weaknesses every year
- Security questionnaires from enterprise prospects take days to complete
- Can't demonstrate least-privilege access model
- No centralized audit log of who accessed what customer data
- Access reviews are manual and never complete
- No automated provisioning or deprovisioning

**Business Impact**:
- SOC 2 findings requiring management responses and remediation plans
- Enterprise deals delayed by lengthy security review processes
- Lost deals from inadequate security posture
- Security team overwhelmed responding to questionnaires
- Increasing auditor scrutiny as company grows

### 4. Team Scaling and Access Velocity
**Primary Pain**: Access provisioning is a bottleneck to new hire productivity

**Current State**:
- New hires wait days or weeks for appropriate access
- No standard access patterns for roles (each onboarding is custom)
- Data engineers with admin access manually grant permissions
- No self-service access request process
- Cross-functional projects require extensive access coordination

**Business Impact**:
- New hire productivity delayed by access wait time
- Senior engineers spending time on access provisioning instead of building
- Frustration leading to over-provisioning ("just give them everything")
- No clear escalation path for urgent access needs
- Team leads don't understand what access to request

### 5. Limited Resources for Governance
**Primary Pain**: Small data team can't dedicate resources to access management

**Current State**:
- Data team of 8-15 people supporting entire company
- No dedicated data governance or security engineering resource
- Access management is "everyone's job" (meaning no one's job)
- Build vs. buy decision complicated by limited bandwidth
- Native Snowflake features require expertise team doesn't have

**Business Impact**:
- Access governance deprioritized for feature development
- Technical debt in access controls grows each quarter
- Band-aid fixes instead of systematic solutions
- Team burnout from handling access requests manually
- Inability to meet enterprise customer requirements

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (or GCP)
- **Data Warehouse**: Snowflake Enterprise Edition
  - 20-50 databases
  - 200+ schemas
  - 10,000+ tables
  - 150-300 active users
- **Data Pipeline**: dbt, Fivetran/Airbyte, Airflow or Dagster
- **BI Tools**: Looker, Mode, Metabase, or Sigma
- **Product Analytics**: Amplitude, Mixpanel, or Heap (often duplicated in Snowflake)
- **Reverse ETL**: Census, Hightouch
- **Identity Provider**: Okta (most common) with SCIM to Snowflake
- **Data Catalog**: None, or basic dbt docs

### Current Access Control Architecture
```
[Slack request or verbal ask]
    → [Data engineer manually grants access]
    → [Snowflake role or direct grant]
    → [No documentation or tracking]
    → [Access never reviewed or revoked]
```

### Key Data Domains Requiring Protection
1. **Customer Data**: Multi-tenant product usage data
2. **User PII**: Customer user profiles, authentication
3. **Financial Data**: Revenue, billing, subscriptions
4. **Sales Data**: Pipeline, deals, competitive intelligence
5. **Support Data**: Tickets, customer health, churn signals
6. **Employee Data**: HR records, compensation (if in Snowflake)
7. **Product Telemetry**: Usage metrics, errors, performance

## Stakeholder Map

### Primary Buyer
- **Title**: Head of Data Engineering, VP of Data, or Director of Analytics Engineering
- **Reports to**: CTO, VP of Engineering, or Chief Data Officer (if exists)
- **Budget**: $100K - $400K for data infrastructure (modest budget)
- **Priorities**: Support growth, pass SOC 2, enable enterprise sales, manage team workload

### Key Influencers
1. **Head of Security / CISO (if exists)**
   - Cares about: SOC 2 compliance, enterprise security requirements, risk reduction
   - Must satisfy: Auditors, enterprise customers, board
   
2. **VP of Sales / CRO**
   - Cares about: Enterprise deal velocity, security questionnaire efficiency
   - Must satisfy: Revenue targets, pipeline conversion
   
3. **VP of Customer Success**
   - Cares about: Customer data access for their team, customer trust
   - Must satisfy: Retention targets, NPS scores
   
4. **VP of Engineering / CTO**
   - Cares about: Engineering productivity, platform reliability, security
   - Must satisfy: Product velocity, SOC 2, customer requirements

5. **CFO**
   - Cares about: Audit efficiency, risk management, cost control
   - Must satisfy: Board, investors, auditors

### Decision Process
- **Timeline**: 2-4 months (mid-market moves faster than enterprise)
- **Approval Path**: Head of Data → CTO/VP Eng → CFO (for budget) → Quick procurement
- **Key Milestones**: Technical evaluation, security review, pilot, contract
- **Culture**: Practical, cost-conscious, need to see ROI quickly

## Buying Triggers

### Immediate Triggers (Act Now)
1. **SOC 2 audit finding** on data access controls
2. **Enterprise deal lost** or delayed due to security concerns
3. **Data breach scare** or unauthorized access discovered
4. **Key employee departure** with questions about their data access
5. **Customer complaint** about data handling

### Near-Term Triggers (Next 3 Months)
1. **Enterprise customer security assessment** scheduled
2. **SOC 2 audit coming up** with known access control gaps
3. **Rapid hiring** creating access provisioning backlog
4. **New compliance requirement** (HIPAA, FedRAMP, GDPR)
5. **Board or investor** asking about data governance

### Strategic Triggers (6+ Months)
1. **IPO preparation** requiring governance maturity
2. **Enterprise segment push** with higher security bar
3. **International expansion** with GDPR requirements
4. **Major customer contract** with specific security requirements
5. **M&A activity** (acquisition target or acquirer)

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a new data analyst joins and needs access to Snowflake."
- "How has your access model evolved as you've grown? What worked at 20 people that's breaking now?"
- "What did your last SOC 2 audit say about data access controls?"
- "How do you handle enterprise customer questions about who can see their data?"
- "How do you know who has access to what right now? Could you generate that report?"

### Mid Stage (Evaluation)
- Requests technical deep dive on Snowflake integration
- Asks about implementation timeline (they need quick wins)
- Wants to understand impact on engineering workflow
- Introduces Head of Security or CTO
- Asks about similar-stage SaaS company references

### Late Stage (Decision)
- Proposes quick pilot scope (4-6 weeks)
- Discusses ROI and total cost of ownership
- Asks about implementation support and timeline
- Wants to see specific SOC 2 compliance features
- Requests references from similar-sized companies

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Ad-hoc Snowflake grants, no governance
2. **Native Snowflake features**: Roles, row access policies, dynamic data masking
3. **Build in-house**: Custom scripts and automation
4. **Competitors**: Privacera (often seen as enterprise-focused), BigID

### Why Native Features Aren't Enough
- Snowflake provides powerful RBAC but requires expertise to implement correctly
- Dynamic data masking requires policy definition for each use case
- Row access policies need ongoing maintenance as requirements change
- No unified audit log for compliance reporting
- No automated provisioning/deprovisioning integration
- Small team doesn't have bandwidth to build and maintain policies
- **Key Insight**: "We know we *could* build this with native features, but we don't have the bandwidth"

### Why Change Now?
- SOC 2 findings requiring remediation
- Enterprise deal blocked by security concerns
- Team can't support current access request volume
- Recognized that DIY approach isn't sustainable
- Compliance requirements increasing with customer growth

## Success Metrics (What Good Looks Like)

### After 3 Months
- **Time-to-access**: < 1 hour (from days/weeks)
- **SOC 2 readiness**: Automated evidence generation for auditors
- **Access visibility**: Complete inventory of who has access to what
- **Offboarding**: Access revoked automatically when employees leave
- **Team time saved**: Data team reclaims 10+ hours/week from access tasks

### After 6 Months
- **SOC 2 audit**: Zero data access findings
- **Enterprise confidence**: Security questionnaires completed in hours
- **Multi-tenant isolation**: Customer data access demonstrably limited
- **Self-service**: 70% of access requests automated
- **GDPR/CCPA compliance**: Audit trail for customer data access
- **Revenue impact**: Faster enterprise deal closure

## Questions This Persona Asks

### Discovery Phase
- "What happens when a new analyst joins and needs access?"
- "How has your access model evolved as you've grown?"
- "What did your last SOC 2 audit say about access controls?"
- "How do you handle customer questions about data access?"
- "Who on your team manages access? How much time does it take?"
- "Do you know everyone who currently has access to customer data?"

### Evaluation Phase
- "Who else at our stage is using this? Can I talk to them?"
- "How quickly can we implement this? We need to show progress before our audit."
- "What does the Snowflake integration look like? How does it work with our Okta setup?"
- "What's the impact on our data team's workflow?"
- "Can this help us with enterprise security questionnaires?"

### Decision Phase
- "Can we start with a 30-day pilot on our core customer data?"
- "What's the total cost? How does pricing scale as we grow?"
- "What implementation support do you provide?"
- "How quickly can we show auditors improvement?"
- "Can you provide 3 references at similar company stage?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding their growth journey and current pain:
- "Tell me about how your data access model has evolved as you've grown. What worked early on that's becoming a challenge?"
- "Walk me through what happens when a new analyst joins today."
- "What did your last SOC 2 audit say about data access? Any findings you're working on?"
- "How do you handle enterprise customer questions about who can see their data?"
- "If I asked you to generate a report of who has access to customer data, how long would that take?"

**Key Discovery Goal**: Uncover the organic chaos from rapid growth and the SOC 2 / enterprise deal pressure.

### Middle (Solution Fit)
Connect pain to capabilities with emphasis on speed and simplicity:
- "Here's how [similar-stage SaaS company] solved this in 6 weeks..."
- "You define policies once, and they're enforced automatically - no manual grants..."
- "SOC 2 evidence is generated automatically - your auditors will love it..."
- "Enterprise customers can see exactly who has access to their data..."
- "Your team gets hours back every week from eliminated access requests..."

### Close (Next Steps)
Move toward quick pilot:
- "Would it make sense to do a 4-week pilot focused on your customer data before your SOC 2 cycle?"
- "I can connect you with [similar SaaS company] who was in exactly your situation."
- "What would success look like for a quick proof of value?"
- "Can I show this to your Head of Security to get their buy-in?"

## Key Talking Points (Product Positioning)

### Quick Time-to-Value
- Implement in weeks, not months
- Start with highest-risk data (customer data) and expand
- No need to rebuild your entire Snowflake access model
- Works with existing Okta/SCIM setup

### SOC 2 Made Easy
- Automated evidence generation for auditors
- Demonstrate least-privilege access model
- Complete audit trail of who accessed what
- Satisfy the access control findings you've been struggling with

### Enterprise Customer Confidence
- Answer "who can see our data?" with specifics
- Multi-tenant data isolation without separate instances
- Customer-specific access reports on demand
- Security questionnaires become easier

### Right-Sized for Mid-Market
- Not over-engineered for Fortune 500 complexity
- Pricing that works for your stage
- Implementation that doesn't require dedicated team
- Scales with you as you grow

## Red Flags (Deal Breakers)

1. **No SOC 2 or enterprise customer pressure**: May lack urgency
2. **Very early stage**: <$20M ARR may not have budget or need
3. **"We'll build it ourselves"**: Strong DIY culture may resist buying
4. **No Snowflake adoption**: If using different warehouse, different conversation
5. **Already implemented competitor**: May need to wait
6. **No security function**: May not have champion for governance

## Notes for AEs

- **Lead with SOC 2 and enterprise deal pain** - These are existential for growth-stage SaaS
- **Emphasize speed** - They don't have time for 6-month implementations
- **Respect their resource constraints** - Small team, limited budget
- **Use SaaS-native language**: ARR, enterprise deal, security questionnaire, SOC 2, multi-tenant
- **Reference similar-stage companies** - They don't want Fortune 500 references
- **Show quick ROI** - They need to justify spend to CFO
- **Understand their tech stack** - dbt, Snowflake, Okta are common
- **Position as enabler, not blocker** - They fear governance will slow them down
- **Short sales cycle** - 2-4 months is typical; move fast

**Key Insight**: Mid-market SaaS companies are in a painful transition from startup informality to enterprise accountability. They know their access model is broken but don't have the resources to fix it themselves. The combination of SOC 2 pressure and enterprise deal requirements creates compelling urgency, but the solution must be fast to implement and right-sized for their stage.

## Sample Value Proposition

"We help growth-stage SaaS companies implement enterprise-grade data access controls without the enterprise-grade complexity or cost. Instead of manually managing 120+ Snowflake roles that grew organically and no one fully understands, our platform provides automated access governance that satisfies SOC 2 auditors and enterprise customers. This means new hires get appropriate access in hours, customer data isolation is technically enforced, and your data team stops spending 10+ hours a week on access requests. Companies at your stage like [Reference Customer] implemented in 6 weeks, passed their SOC 2 with zero access control findings, and closed their first $500K enterprise deal with confidence."

**Alternative Short Version:**
"We help you graduate from startup data chaos to enterprise-ready governance. SOC 2 auditors get clean evidence, enterprise customers see exactly who can access their data, and your data team gets hours back every week. Implement in weeks, not months."

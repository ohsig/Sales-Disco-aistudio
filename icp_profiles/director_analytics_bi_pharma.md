# ICP Profile: Director of Analytics & Business Intelligence - F500 Pharma

## Overview
This profile represents a Director of Analytics & Business Intelligence at a Fortune 500 pharmaceutical company managing both Snowflake and Databricks platforms. They are responsible for enabling data access for hundreds of analysts, data scientists, and business users while maintaining strict HIPAA compliance for clinical trial data containing PII and PHI.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level.**

## Company Context

### Industry
- Fortune 500 Pharmaceutical Company
- Focus on clinical trials and drug development
- Multiple therapeutic areas and global operations
- Thousands of clinical trial participants across dozens of active studies

### Data Environment
- **Primary Platforms**: Snowflake (data warehouse) and Databricks (data lakehouse/ML)
- **Data Volume**: Petabyte-scale clinical and operational data
- **Sensitive Data Types**:
  - Protected Health Information (PHI): patient medical records, diagnoses, treatment outcomes
  - Personally Identifiable Information (PII): names, addresses, SSNs, contact information
  - Clinical trial data: adverse events, dosing information, biomarker data
  - Proprietary research data: drug formulations, trial protocols, competitive intelligence

### Compliance Requirements
- **HIPAA**: Strict regulations on PHI access and audit trails
- **FDA 21 CFR Part 11**: Electronic records and signatures
- **GDPR/CCPA**: For international and California-based trial participants
- **SOX**: Financial reporting controls
- **Internal Audit Requirements**: Quarterly access reviews and certification

## Current Pain Points

### 1. Combinatorial Explosion of AD Groups and Role Sprawl
**Primary Pain**: The AD group-based provisioning model creates unsustainable complexity and doesn't scale

**Current Process**:
- Users request access to an Active Directory (AD) group via ServiceNow ticket
- Once added to AD group, they automatically receive:
  - **In Snowflake**: A role that maps 1:1 to the AD group (via SCIM sync)
  - **In Databricks**: Added to a Unity Catalog group that mirrors the AD group 1:1
- Each unique combination of users requiring access to a specific set of data requires a NEW AD group
- Each new AD group requires:
  1. New AD group creation (IT Security)
  2. New Snowflake role creation and grant configuration
  3. New Databricks group creation and mirroring
  4. Documentation and maintenance of the mapping

**The Problem - Combinatorial Explosion**:
- Started with ~50 AD groups for broad functional roles (Finance, Clinical Ops, Data Science, etc.)
- Now have **350+ AD groups** and growing exponentially
- Every new project, therapeutic area, or data sensitivity level requires new groups
- Examples of the proliferation:
  - `PHARMA_Clinical_Oncology_ReadOnly`
  - `PHARMA_Clinical_Oncology_Cardiology_Sensitive`
  - `PHARMA_Clinical_Oncology_DataScience_PHI`
  - `PHARMA_Clinical_Trials_Study_XYZ_Site_123`
  - And hundreds more variations...

**Why This Happens**:
- No way to dynamically filter data based on user attributes
- Can't say "give this user access to their therapeutic area only"
- Must create a new group for each unique data access pattern
- Cross-functional teams need multiple groups, creating more permutations
- Temporary project access requires permanent groups

**What This Creates**:
- **Group Management Nightmare**: IT Security team managing 350+ groups across AD, Snowflake, and Databricks
- **Provisioning Delays**: Creating new group + role + grants takes 2-3 weeks
- **Maintenance Burden**: Every permission change requires updating 3 systems
- **Orphaned Groups**: Old groups never cleaned up, unclear who should have access
- **Access Creep**: Users accumulate groups over time, never removed
- **Documentation Hell**: Massive spreadsheets trying to track what each group grants access to
- **Audit Complexity**: Reviewers can't understand what access 350 groups actually provide

**Business Impact**:
- IT/Security team spending **40+ hours/week** just managing group requests
- New data scientists wait **2-3 weeks** for access to start work (onboarding bottleneck)
- New projects delayed while waiting for new groups to be provisioned
- Quarterly access reviews take **3-4 weeks** with 350+ groups to audit
- High risk of over-provisioning because "easier to give broad access than create another group"
- Lost productivity estimated at **$2M annually** from access delays
- **Unknown compliance risk** from inability to audit what 350 groups actually grant access to

### 2. Compliance Risk from Manual Processes
**Primary Pain**: Manual processes create unacceptable risk of exposing regulated clinical data
- High risk of human error in access provisioning
- Difficult to ensure least-privilege access
- No systematic way to verify access is appropriate
- Access reviews are manual, time-consuming, and incomplete
- Audit trail is fragmented across ticketing systems and spreadsheets

**Business Impact**:
- Potential HIPAA violations (fines up to $50K per violation)
- Risk of FDA audit findings that could delay drug approvals
- Reputational damage if patient data is exposed
- Legal liability from clinical trial participants
- Quarterly audit findings require executive explanations

### 3. Lack of Fine-Grained Access Control
**Primary Pain**: Current role-based access is too coarse-grained
- Schema-level permissions mean users see all or nothing
- Can't dynamically filter data based on user attributes
- No row-level security based on geography, therapeutic area, or study
- Can't mask or tokenize PII/PHI at the column level
- Different users need different views of the same data

**Business Impact**:
- Over-provisioning access to maintain productivity
- Users see data they shouldn't (compliance risk)
- Can't enable cross-functional collaboration safely
- Separate copies of data created for different access levels (data sprawl)

### 4. Inadequate Audit and Monitoring
**Primary Pain**: Can't answer "who accessed what data and when?"
- No centralized audit log across Snowflake and Databricks
- Can't detect anomalous access patterns
- Difficult to investigate potential data breaches
- Access review process takes months and is never complete
- Can't demonstrate compliance to auditors efficiently

**Business Impact**:
- Failed audit findings
- Weeks of manual work for quarterly access reviews
- Can't detect insider threats or accidental exposure
- Risk of undetected compliance violations

### 5. Complex Multi-Platform Management
**Primary Pain**: Managing access across Snowflake AND Databricks is a nightmare
- Different access control models and terminology
- Policies must be manually synchronized
- Users need consistent access across platforms
- No single source of truth for who should access what
- Changes in one platform don't propagate to the other

**Business Impact**:
- Inconsistent access across platforms
- Users frustrated by different access in different tools
- Double the work for every access change
- Higher risk of misconfigurations

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (primary), some Azure workloads
- **Data Warehouse**: Snowflake Enterprise Edition
  - 200+ databases
  - 1000+ schemas
  - 50,000+ tables
  - 500+ active users
- **Data Lakehouse**: Databricks Premium
  - Unity Catalog enabled (recently)
  - Multiple workspaces for different teams
  - ML and data science workloads
- **BI Tools**: Tableau, Power BI, custom applications
- **ETL/ELT**: Fivetran, dbt, custom Airflow pipelines
- **Identity Provider**: Okta (SSO)
- **Ticketing**: ServiceNow for access requests

### Current Access Control Approach
- **Identity Foundation**: Active Directory groups as single source of truth
  - SCIM sync from AD → Snowflake (groups become roles)
  - SCIM sync from AD → Databricks Unity Catalog (groups mirror 1:1)
  - 350+ AD groups (and growing) for data access permutations
  
- **Snowflake**: 
  - Each AD group maps to a Snowflake role (1:1)
  - Roles granted schema-level and table-level permissions
  - Custom role hierarchy for some functional areas
  - Grant management through SQL scripts maintained by data engineering team
  
- **Databricks**: 
  - Unity Catalog groups mirror AD groups (1:1)
  - Groups assigned workspace and catalog permissions
  - Some legacy workspace-local groups being migrated
  
- **Process**: 
  - User submits ServiceNow ticket requesting AD group membership
  - IT Security approves and adds to AD group
  - Automatic sync to Snowflake (role granted) and Databricks (group membership)
  - If needed group doesn't exist: 2-3 week process to create group + role + grants
  
- **Documentation**: 
  - Excel files mapping AD groups to data access (often outdated)
  - Confluence pages for "how to request access" (multiple versions)
  - SQL scripts with grant statements scattered across repos
  
- **Access Reviews**: 
  - Quarterly exports of AD group membership
  - Manual review of 350+ groups across 500+ users
  - Takes 3-4 weeks per quarter to complete
  - Often incomplete due to complexity

## Stakeholders & Decision Making

### Primary Stakeholder (This Persona)
**David Martinez - Director of Analytics & Business Intelligence**
- Reports to: VP of Data & Analytics
- Team Size: 25 (data engineers, analytics engineers, BI developers)
- Budget Authority: Up to $500K (anything larger needs VP approval)
- Pain: Personally responsible for compliance findings and access delays
- Success Metrics: Time-to-access, audit findings, user satisfaction

### Key Influencers
- **CISO / Security Team**: Must approve any changes to access control
- **Compliance Team**: Must certify solution meets HIPAA/FDA requirements
- **Data Governance Team**: Defines policies and data classification
- **Enterprise Architecture**: Must fit into broader tech stack
- **Clinical Operations**: Large user base, needs fast access

### Decision Process
1. **Initial Evaluation** (Director level): Fit for technical requirements
2. **Security Review**: Architecture and compliance review
3. **Pilot/POC**: 30-60 days with one therapeutic area
4. **Budget Approval**: VP level for >$500K
5. **Procurement**: 30-60 days
6. **Implementation**: 90-120 days

**Timeline**: Typically 6-9 months from initial conversation to production

## Key Decision Criteria

### Must-Haves
1. **Fine-grained access control**: Row, column, and cell-level security
2. **Multi-platform support**: Works with both Snowflake and Databricks
3. **Compliance features**: Audit logs, access reviews, policy enforcement
4. **Automation**: Dramatically reduces manual provisioning work
5. **Integration**: Works with Okta, ServiceNow, existing tools

### Important But Not Required
1. **Policy-as-code**: Version-controlled access policies
2. **Self-service**: Business users can request access via portal
3. **Data discovery**: Help users find the data they need
4. **AI/ML**: Anomaly detection, policy recommendations
5. **Quick implementation**: Proven deployment methodology

### Evaluation Criteria
1. **Security & Compliance** (35%): Does it reduce our risk?
2. **Time-to-Access** (25%): How much faster can we provision?
3. **Audit Readiness** (20%): Does it make audits easier?
4. **Total Cost of Ownership** (15%): Licensing, implementation, maintenance
5. **User Experience** (5%): Is it transparent to end users?

## Objections & Concerns

### "We just implemented Unity Catalog in Databricks. Doesn't that solve this?"
**Reality**: Unity Catalog is a step forward but doesn't solve cross-platform access, dynamic policies, or audit aggregation. It's also Databricks-only.

**How to Handle**:
- Acknowledge Unity Catalog as progress
- Discuss gaps: Snowflake integration, attribute-based policies, centralized audit
- Position as complementary, not replacement

### "This sounds expensive and we're in a budget freeze."
**Reality**: Budget pressures are real, but compliance risk and lost productivity have costs too.

**How to Handle**:
- Quantify current costs: manual labor, compliance risk, lost productivity
- Frame as risk mitigation investment
- Offer phased approach or pilot to demonstrate ROI
- Discuss cost of doing nothing (audit findings, breaches)

### "Our security team will never approve a third-party accessing our data."
**Reality**: Valid concern in regulated industries - security review is critical.

**How to Handle**:
- Clarify architecture: policy enforcement vs. data access
- Discuss security certifications (SOC 2, HIPAA, ISO)
- Offer security deep-dive with CISO
- Provide customer references in healthcare/pharma

### "We don't have time for a 12-month implementation project."
**Reality**: They're busy and implementations are disruptive.

**How to Handle**:
- Discuss phased approach: start with high-value use case
- Highlight fast time-to-value stories from similar customers
- Emphasize low-disruption implementation
- Offer implementation support and proven methodology

### "We've built some of this internally. Why buy when we can build?"
**Reality**: Common in companies with strong engineering teams.

**How to Handle**:
- Acknowledge their technical capabilities
- Discuss the AD group proliferation problem: "How would you solve the combinatorial explosion of 350+ groups?"
- Highlight that this isn't a one-time build - it's ongoing policy management, multi-platform sync, and compliance
- Ask: "What happens when you hit 500 or 1000 groups? How do you prevent that?"
- Discuss opportunity cost: core business (drug development) vs. access control infrastructure
- Highlight edge cases: dynamic attribute-based policies, cross-platform consistency, audit aggregation
- Ask about their experience with maintaining policy engines across platform upgrades
- Discuss compliance certification requirements (SOC 2 Type 2, HIPAA attestation)

## Buying Signals

### Early Stage
- Shares specific examples of access delays or audit findings
- Asks detailed questions about architecture and integration
- Requests technical deep-dive with data engineers
- Wants to see customer references in pharma

### Mid Stage
- Discusses pilot approach and success metrics
- Introduces security and compliance stakeholders
- Asks about implementation timeline and resources
- Requests pricing and contract terms discussion

### Late Stage
- Proposes specific POC scope and timeline
- Discusses budget approval process
- Asks for implementation plan and resource requirements
- Wants executive briefing for VP/C-level

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Excel + ServiceNow + tribal knowledge
2. **Native platform features**: Snowflake RBAC, Unity Catalog
3. **Build in-house**: Custom policy engine on top of platforms
4. **Competitors**: Immuta, Privacera, BigID (access control features)

### Why Change Now?
- Recent audit finding escalated to executive team
- Upcoming FDA inspection creating urgency
- New data science initiatives blocked by access delays
- Security team mandating access review improvements
- Growth in data volume and user base exceeding manual capacity

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Time-to-access**: < 1 hour (from 2-3 weeks)
- **Manual effort**: 80% reduction in access provisioning work
- **Audit findings**: Zero access-related findings in next quarterly audit
- **User satisfaction**: >4/5 rating on access request experience
- **Coverage**: 100% of high-risk PHI/PII data under fine-grained controls

### After 12 Months
- **Compliance posture**: Pass FDA inspection with no access-related findings
- **Scalability**: Support 2x users with same team size
- **Self-service**: 70% of access requests automated
- **Cross-platform consistency**: 100% policy sync between Snowflake and Databricks
- **Audit efficiency**: Quarterly reviews complete in days instead of months

## Questions This Persona Asks

### Discovery Phase
- "Walk me through what happens when a new data scientist joins your team and needs access."
- "How many Active Directory groups do you currently have for data access? How has that changed over the past 2 years?"
- "What happens when you have a new project that needs a unique combination of data access?"
- "Tell me about your process when you need to create a new AD group. How long does that take?"
- "How do you handle access reviews with 350+ groups? What does that process look like?"
- "Can you give me an example of a recent group you created and why it was needed?"
- "What happens to old AD groups when projects end? How do you clean those up?"
- "How do you document what each AD group actually grants access to across Snowflake and Databricks?"

### Evaluation Phase
- "Who else in pharma is using this for clinical trial data?"
- "What does the implementation timeline look like realistically?"
- "How much of my team's time will this require?"
- "What happens if we need to make policy changes after go-live?"
- "How do you handle our quarterly access review process?"

### Decision Phase
- "Can we start with a pilot on one therapeutic area?"
- "What are the total costs including implementation?"
- "What certifications do you have (HIPAA, SOC 2, etc.)?"
- "What does your support model look like post-implementation?"
- "Can you provide 3 pharma references I can call?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding the AD group architecture and pain:
- "Tell me about how you handle data access provisioning today. I understand you're using AD groups?"
- "How many AD groups do you currently have for data access? How has that grown over time?"
- "Walk me through what happens when someone needs access to a new combination of data."
- "What's the process like when you need to create a new AD group and sync it to Snowflake and Databricks?"
- "How do you handle your quarterly access reviews with all those groups?"
- "What's the biggest challenge you're facing with the current AD group approach?"

**Key Discovery Goal**: Uncover the combinatorial explosion problem and the 2-3 week delay for new group creation.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar pharma company] solved this with row-level security..."
- "Let me show you what a policy looks like for your use case..."
- "The audit log gives you complete visibility into who accessed what..."
- "We can typically reduce time-to-access from weeks to minutes..."

### Close (Next Steps)
Move toward pilot or evaluation:
- "Would it make sense to do a 30-day POC with one of your therapeutic areas?"
- "I'd like to bring our HIPAA compliance specialist to talk with your team."
- "Can I show this to your security team for their input?"
- "What would a successful pilot look like for you?"

## Key Talking Points (Product Positioning)

### Row, Column, and Cell-Level Security
- Dynamic policies based on user attributes (role, geography, therapeutic area)
- Automatic application without query rewriting or views
- Works consistently across Snowflake and Databricks

### Compliance & Audit Readiness
- Centralized audit log across all platforms
- Pre-built reports for HIPAA, FDA 21 CFR Part 11
- Automated access reviews with certification workflows
- Immutable audit trail for regulatory inspections

### Automation & Scale
- Policy-as-code eliminates manual provisioning
- Self-service access request portal
- Integration with Okta for attribute-based access
- Handles hundreds of users and thousands of tables

### Clinical Trial Use Cases
- Mask PII/PHI for non-clinical users
- Restrict access by study, site, or therapeutic area
- Enable cross-functional collaboration safely
- Support both analysis and ML use cases

## Red Flags (Deal Breakers)

1. **No immediate compliance driver**: Without audit pressure, may not be urgent
2. **Snowflake or Databricks only**: If only using one platform, may prefer native tools
3. **Very small scale**: <50 users may not justify investment
4. **Recently implemented competitor**: May need to wait 12-18 months
5. **No budget ownership**: Director can't sponsor if no budget authority

## Notes for AEs

- **Lead with the group proliferation problem** - "350+ AD groups and growing" is visceral and relatable
- **Quantify the growth trajectory** - Ask how many groups they had 2 years ago vs. today vs. projected
- **Use the "combinatorial explosion" phrase** - It resonates with technical buyers
- **Connect group sprawl to compliance risk** - More groups = more complexity = more audit risk
- **Emphasize the 2-3 week delay** - New groups blocking new projects is a measurable pain
- **Ask about "orphaned groups"** - Everyone has them and knows it's a problem
- **Use pharma-specific language**: PHI, clinical trials, HIPAA, FDA, therapeutic areas
- **Bring security expertise early** - CISO involvement is critical for AD/access changes
- **Provide pharma references** - Nothing beats peer validation in regulated industries
- **Be prepared for long sales cycle** - 6-9 months is normal for infrastructure changes
- **Pilot approach works well** - "Let's solve this for one therapeutic area first"
- **Quantify the IT burden** - 40 hours/week managing groups = $100K+/year in labor cost
- **Ask "What happens when you hit 500 groups? 1000?"** - Force them to think about unsustainability

**Key Insight**: The AD group model made sense at 50 groups. At 350+ groups, it's broken. The question isn't if they need a new approach, it's when and how they transition.

## Sample Value Proposition

"We help pharmaceutical companies eliminate the unsustainable proliferation of Active Directory groups while ensuring clinical trial data stays secure and compliant. Instead of managing 350+ AD groups that grow exponentially with every new project, our platform provides attribute-based access control that works across both Snowflake and Databricks. This means you can grant users access to exactly the data they need—filtered by therapeutic area, study, or sensitivity level—without creating new groups, roles, or a 2-3 week provisioning delay. Companies like [Reference Customer] have reduced their AD groups from 400+ down to under 50 core groups while actually improving their security posture and passing FDA inspections with zero findings."

**Alternative Short Version:**
"We solve the AD group explosion problem. Instead of 350+ groups growing exponentially, you define policies once that dynamically filter data based on user attributes across Snowflake and Databricks. No more 2-3 week waits for new groups, and your quarterly access reviews become manageable again."

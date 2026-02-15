# Immuta Product Configuration — Updated February 2026

## Document Purpose

This document serves as the **authoritative product knowledge base** for the role-play training agent. It provides the agent with accurate, current information about Immuta's platform, capabilities, positioning, and competitive differentiation. The agent should reference this configuration when:

1. Playing a prospect who asks pointed product questions
2. Acting as a sales coach correcting AE misstatements about product capabilities
3. Grounding scenario-specific pain points in actual platform features
4. Providing realistic objections that map to real competitive dynamics

---

## Company Identity & Positioning

### Brand Evolution (Critical for AEs to Understand)

Immuta has deliberately evolved its market positioning over 2024–2025:

| Timeframe | Market Identity | Key Framing |
|-----------|----------------|-------------|
| Pre-2024 | Data Security Company | "Protect sensitive data across cloud platforms" |
| Early 2025 | Data Security Experts | "Discover, secure, and monitor data at scale" |
| Mid 2025 | Data Access & Provisioning Leader | "Get the right data to the right people, with the right policies" |
| Late 2025 | The Data Provisioning Company | "Orchestrate every aspect of data provisioning — from policies to provisioning to continuous monitoring — automatically and safely" |

**Why this matters for AEs**: The shift from "data security" to "data provisioning" reflects a strategic expansion. Immuta still does security and governance — those are foundational. But the go-to-market message now leads with the business outcome: getting governed data into the hands of people and AI agents fast enough to drive decisions. AEs should frame Immuta as solving a **speed-to-data problem** with built-in security, not just a security product.

### Core Value Proposition

> "We built Immuta, a platform that orchestrates every aspect of data provisioning — from policies to provisioning to continuous monitoring — automatically and safely."
> — Immuta.com, 2025

**One-liner**: Immuta gets governed data to humans and AI agents in minutes instead of weeks, without compromising security or compliance.

### Founded
2015 by Matt Carroll (CEO, former U.S. Army intelligence officer), Steve Touw (CTO), and Mike Schiller. Headquartered in Boston, MA with offices in College Park, MD; Columbus, OH; and London, England.

### Target Market
Fortune 500 companies and government agencies. Immuta is designed for enterprise-scale complexity: multi-platform environments, thousands of users, regulated industries, and now — organizations adopting AI/ML and agentic workflows at scale.

---

## Platform Architecture

### The Three Pillars

Immuta's platform is organized around three integrated capabilities:

#### 1. DISCOVER — Sensitive Data Discovery & Classification
- **Automatic data discovery**: Connects to data platforms, scans schemas, identifies sensitive data
- **Sensitive Data Discovery (SDD)**: Identifies PII, PHI, financial data, and other sensitive categories
- **Custom classification**: Organizations can define their own sensitive data categories and dictionaries
- **Tag propagation**: Tags flow through data lineage automatically (e.g., Snowflake lineage tag propagation)
- **External catalog integration**: Ingests tags and metadata from Alation, Collibra, and other catalogs
- **Regulatory framework mapping**: Categorizes data according to HIPAA, GDPR, PCI DSS, CCPA, and other frameworks

#### 2. SECURE — Policy Authoring & Access Control
- **Attribute-Based Access Control (ABAC)**: Policies based on user attributes, data tags, and environmental context — not just roles
- **Role-Based Access Control (RBAC)**: Traditional role-based policies also supported
- **Purpose-Based Access Control**: Policies tied to the stated purpose of data use
- **Plain language policy authoring**: Write policies in natural language; Immuta translates to enforcement logic
- **Policy-as-code**: Author once, enforce everywhere across all connected platforms
- **Fine-grained enforcement**:
  - **Table-level**: Grant/deny access to entire tables
  - **Column-level masking**: Dynamic masking (hash, redact, randomize, null) applied at query time
  - **Row-level filtering**: Users only see rows they're authorized to view based on attributes
  - **Cell-level**: Combine row and column policies for cell-level precision
- **Dynamic enforcement**: Policies evaluate at query time, not at data write time — no data copies needed
- **Guardrail Policies** *(GA, October 2025)*: Non-negotiable eligibility filters that determine who can even be considered for access. Combine using AND logic. Prevent approval mistakes before they happen.
- **Prevention Policies**: Permanent global guardrails that cannot be overridden by downstream marketplace approvals

#### 3. DETECT — Monitoring, Audit & Compliance
- **Centralized audit logging**: Unified view of who accessed what data, when, and under which policies — across all connected platforms
- **Data activity monitoring**: Track queries, access patterns, and anomalies
- **Audit log export**: Export to Amazon S3 for integration with Splunk and other SIEM tools
- **Access recertification**: Continuous, automated access reviews
- **Compliance reporting**: Pre-built reports for HIPAA, SOX, GDPR, PCI DSS, and other frameworks
- **Posture management (Immuta Detect)**: Identify security posture gaps and misconfigurations

### Data Marketplace *(GA, October 2025)*

A governed, self-service hub for data product discovery and provisioning:

- **Data Product Publishing**: Data producers create curated, business-ready data products organized into domains
- **Self-service discovery**: Data consumers search, filter, and browse available data products
- **Request-and-approve workflows**: Structured access request flows with configurable approval chains
- **Multi-Approver Workflows** *(GA, October 2025)*: Support complex approval chains — data owners, governance teams, security — without slowing decisions
- **Policy Exception Workflows** *(Public Preview, October 2025)*: End users can request governed exceptions (e.g., temporarily unmask data) through structured workflows instead of ad-hoc emails or tickets. Approvals can be time-bound or promoted into reusable policies.
- **Timebound approvals**: Automatic expiration dates for data access. Access de-provisions automatically when time expires.
- **Dynamic data domain assignment**: Automatically connects data sources to domains via metadata
- **Customizable request forms**: Data product owners define approvers and justification questions
- **Birthright access**: Define policies that automatically grant access based on user attributes — no request needed
- **Alation Integration** *(GA, September 2025)*: Users discover data products in Alation's Data Product Marketplace and request access through Immuta's provisioning workflows in a unified experience

### Immuta AI Layer *(Launched March 2025, Enhanced June 2025)*

AI-powered capabilities that infuse intelligence across the platform:

- **Immuta Copilot** *(March 2025)*: AI-powered policy creation and automation tool
  - Natural language policy authoring
  - End-to-end support from global policy creation to access request approvals
  - First company to provide a copilot supporting the full data governor role

- **Review Assist** *(June 2025)*: AI-driven risk analysis for access request decisions
  - Analyzes access requests against existing policies, historical decisions, and organizational context
  - Provides recommendations to approvers for faster, more consistent decisions
  - Flags outlier access decisions as a safeguard

- **Semantic Discovery**: AI-powered search that analyzes metadata, schemas, and user profiles to deliver contextually relevant data product search results

- **Policy Recommendation**: AI-driven policy suggestions based on historical decision data and existing policies

- **Access Recertification AI**: Uses platform metadata and context to augment and automate recertification processes

- **MCP Support for Third-Party Agents** *(June 2025)*: Integration with AI agents and assistants via Model Context Protocol (MCP), enabling agents to request and manage data product access using Review Assist risk analysis results. Enables real-time agentic data provisioning.

- **Conversational AI** *(Roadmap)*: Conversational interfaces to enable humans and agents to interact naturally and manage data access

- **Agentic Data Governor** *(Roadmap)*: Intelligent, customer-specific governance agents that automate secure data provisioning

---

## Platform Integrations

### Supported Data Platforms (2025.1)

| Platform | Table-Level | Column Masking | Row Filtering | Audit | Notes |
|----------|:-----------:|:--------------:|:-------------:|:-----:|-------|
| **Snowflake** | ✅ | ✅ | ✅ | ✅ | Deepest integration. Table grants, lineage tag propagation, data sharing support. 2x Snowflake Data Security Partner of the Year. |
| **Databricks** | ✅ | ✅ | ✅ | ✅ | Native Unity Catalog integration. ABAC orchestrated as native UC controls. Spark integration for clusters. AWS & Azure. |
| **Google BigQuery** | ✅ | ✅ | ✅ | ✅ | Native integration, non-invasive. |
| **Amazon Redshift** | ✅ | ✅ | ✅ | ✅ | |
| **Amazon S3** | ✅ | — | — | ✅ | Object-level access control |
| **Azure Synapse Analytics** | ✅ | ✅ | ✅ | ✅ | |
| **Starburst (Trino)** | ✅ | ✅ | ✅ | ✅ | |
| **AWS Lake Formation** | ✅ | ✅ | ✅ | ✅ | Announced December 2024 |
| **PostgreSQL (RDS/Aurora)** | ✅ | ✅ | ✅ | ✅ | Public preview, May 2025 |
| **Teradata** | ✅ | ✅ | ✅ | ✅ | Integration announced February 2026. Supports enterprise vector store for RAG. |

### Key Integration Characteristics
- **Non-invasive**: Immuta works in the background; downstream consumers don't need to change their queries or tools
- **Author once, enforce everywhere**: A single policy applies across all connected platforms
- **No data movement**: Policies enforce at query time in the native platform — no data copies
- **Native controls**: For Snowflake and Databricks, Immuta orchestrates enforcement through native platform mechanisms (Snowflake row access policies/column masking policies, Unity Catalog grants/RLS/column masking)

### External Catalog & Identity Integrations
- **Data Catalogs**: Alation (deepened September 2025), Collibra, native Immuta catalog
- **Identity Providers**: Okta, Azure AD/Entra ID (SCIM provisioning), LDAP
- **Deployment**: Kubernetes-based. SaaS (Immuta Managed Cloud) or self-hosted. Available on AWS Marketplace and AWS Marketplace for U.S. Intelligence Community (ICMP, April 2025).

---

## How Immuta Solves the AD Group Explosion Problem

This is the **#1 pain point** across almost every ICP. AEs must understand this deeply.

### The Problem

Organizations manage data access through Active Directory (AD) or Entra ID groups. Each unique combination of business dimensions requires a separate group:

```
Groups = Job Functions × Business Units × Geographies × Data Sensitivity Levels × Platforms
```

**Example**: An insurance company with 10 job functions × 5 lines of business × 50 states × 3 sensitivity levels × 2 platforms = **15,000 potential combinations**

In practice, organizations start with ~50–100 groups and grow to 300–600+ before the model breaks.

### Why This Happens

Traditional RBAC (Role-Based Access Control) is **static and coarse-grained**:
- Each group maps 1:1 to a Snowflake role and/or Databricks Unity Catalog group
- Creating a new access pattern requires creating a new group + syncing to both platforms + documenting for compliance
- Cross-functional access (claims + legal + SIU) creates additional permutations
- Temporary access (project teams, catastrophe response) requires permanent groups
- Groups accumulate but are rarely cleaned up (access creep, orphaned groups)

### How Immuta Solves It

**Attribute-Based Access Control (ABAC)** replaces the combinatorial explosion with a **small set of dynamic policies**:

1. **User attributes** (from Okta/Azure AD): department, job function, licensed states, clearance level, training status, program assignment
2. **Data attributes** (from Immuta SDD or external catalogs): sensitivity classification, data domain, regulatory framework, geographic scope
3. **Environmental context**: purpose of access, time constraints, access duration

**Instead of**:
```
AD Group: INS_Claims_Auto_Adjusters_CA → Snowflake Role → Grants on CA auto claims tables
AD Group: INS_Claims_Auto_Adjusters_TX → Snowflake Role → Grants on TX auto claims tables
AD Group: INS_Claims_Auto_Adjusters_FL → Snowflake Role → Grants on FL auto claims tables
... (×50 states × multiple lines × sensitivity levels)
```

**With Immuta**:
```
Policy: "Claims adjusters can access claims data in states where they hold an active license"
  → Evaluates user attribute 'licensed_states' against data attribute 'state'
  → Enforced dynamically at query time across Snowflake and Databricks
  → No groups to create, no grants to manage
```

**Result**: Organizations reduce from 300–600+ AD groups to 50–75 core groups plus a handful of Immuta policies. Time-to-access drops from 2–3 weeks to hours or minutes.

---

## Privacy-Enhancing Technologies (PETs)

Immuta provides advanced data protection techniques beyond simple masking:

- **Dynamic data masking**: Hash, redact, randomize, null — applied at query time based on who's querying
- **K-anonymization**: Ensure individuals can't be re-identified from query results
- **Differential privacy**: Add mathematical noise to query results to prevent inference attacks
- **Conditional masking**: Mask based on combined conditions (e.g., unmask SSN only for fraud investigators on active cases)
- **Format-preserving masking**: Masked data retains format for testing and development (e.g., SSN remains XXX-XX-XXXX format)

---

## Competitive Landscape

### Primary Competitors

| Competitor | Positioning | Immuta Differentiation |
|-----------|-------------|----------------------|
| **Privacera** | Data security and governance across platforms | Immuta's deeper native integrations with Snowflake/Databricks; Data Marketplace and provisioning workflows; Immuta AI layer |
| **BigID** | Data discovery, privacy, and security | BigID is stronger in data discovery/classification; Immuta is stronger in dynamic policy enforcement and provisioning. Often complementary — BigID discovers, Immuta enforces. |
| **OneTrust** | Privacy management platform | OneTrust focuses on consent/privacy management; Immuta focuses on data access control at the platform level. Different problems. |
| **Native platform tools** | Snowflake RBAC, Databricks Unity Catalog | Native tools work for single-platform, simple use cases. Fail at multi-platform consistency, ABAC complexity, audit unification, and marketplace workflows. |
| **DIY / Build in-house** | Custom policy engines | High engineering cost, no ongoing innovation, technical debt, doesn't scale with organizational complexity |

### The "Catalog Gap" Opportunity

**Critical for AEs**: Many prospects have Alation, Collibra, or another data catalog. These catalogs provide:
- ✅ Data discovery and search
- ✅ Metadata management
- ✅ Data lineage
- ✅ Governance workflows and documentation

But catalogs **do NOT**:
- ❌ Enforce access policies at the data platform level
- ❌ Dynamically mask or filter data at query time
- ❌ Provision actual access in Snowflake/Databricks
- ❌ Provide unified audit of actual data access across platforms

**Immuta fills the enforcement and provisioning gap**. The Alation integration (September 2025) makes this explicit: discover in Alation, provision and enforce through Immuta. They are complementary, not competitive.

### vs. "We'll Just Use Native Tools"

Common objection: "Snowflake has RBAC and Unity Catalog has governance — why do we need Immuta?"

**Response framework**:
1. **Multi-platform**: If you use ONLY Snowflake OR ONLY Databricks, native tools can work for simple cases. If you use both (most enterprise customers do), you need unified policy across both.
2. **ABAC vs. RBAC**: Native tools are role-based. Immuta adds attribute-based policies — dynamic, context-aware access that evaluates at query time.
3. **Scale**: At 100 users with simple access patterns, native tools suffice. At 500+ users with multi-dimensional access requirements, the AD group explosion makes native RBAC unsustainable.
4. **Audit unification**: Native tools log access per-platform. Immuta provides a single audit trail across all platforms.
5. **Provisioning workflows**: Native tools don't provide request-and-approve workflows, guardrails, or self-service data marketplaces.

---

## Key Metrics & Proof Points

### Industry Statistics (from Immuta's 2025 State of Data Security Report)
- **60%** of organizations are failing to keep pace with data changes
- **64%** of data leaders say data access challenges have significantly impacted ROI of platform investments
- **64%** cite significant challenges in providing timely and secure access to data
- Over **90%** of enterprise data access requests are delayed, abandoned, or never fulfilled (Gartner/Forrester)
- Average manual data access provisioning takes **3–4 weeks**

### Customer Success Patterns
- Time-to-access reduction: **2–3 weeks → hours** (or minutes with birthright access)
- AD group reduction: **300–600+ → 50–75 core groups**
- Manual provisioning effort: **70–80% reduction**
- Quarterly access review time: **weeks → days**
- Compliance findings related to data access: **zero post-implementation** (target)

### Notable Customers & References
- Roche (pharmaceutical)
- Booz Allen Hamilton (defense/consulting)
- GRAIL (healthcare/genomics — referenced in Alation integration)
- Available on AWS Marketplace for U.S. Intelligence Community
- 2x Snowflake Data Cloud Product Data Security Partner of the Year

---

## The Data Provisioning Narrative

### The Big Shift AEs Must Understand

The world has changed. It's no longer just analysts and data scientists requesting access. Now:

1. **Every employee** can interact with data through AI-powered tools (no SQL required)
2. **Non-human identities** (AI agents, automation pipelines) request data at machine speed
3. **Agentic AI** will autonomously request, process, and act on data

This means the volume of data access requests is growing exponentially. Legacy governance approaches (ServiceNow tickets → manager approval → IAM team creates AD group → grants applied manually) simply cannot keep pace.

**Immuta's thesis**: Data provisioning — the automated, policy-driven delivery of governed data to humans and AI agents — is the critical capability for the AI era. It's not enough to secure data; you must also deliver it, safely and fast.

### How to Frame This for Prospects

**Don't lead with**: "We're a data security platform."

**Lead with**: "How long does it take for someone in your organization to get access to the data they need? How does that timeline change when AI agents need access too?"

Then connect their answer (usually "weeks" or "it depends on who you know") to the provisioning workflow: discover → request → approve → provision → monitor — all automated, all auditable, all governed by policy.

---

## Deployment & Pricing Notes

### Deployment Models
- **SaaS (Immuta Managed Cloud)**: Fully managed, available on AWS Marketplace
- **Self-hosted**: Kubernetes-based deployment in customer's environment
- **AWS Marketplace for ICMP**: Available for U.S. Intelligence Community

### Pricing Structure
- Enterprise pricing based on data platform connections and data volume
- Not publicly listed — requires sales engagement for quotes
- 8x5 support at Essential tier; higher tiers available

### Typical Sales Cycle
- **Enterprise**: 6–9 months from first contact to closed deal
- **Key milestones**: Technical evaluation → security review → compliance review → pilot (typically 60 days) → contract negotiation
- **Pilot approach**: Start with one line of business, one platform, or one use case → expand
- **Budget range**: $300K–$2M for data governance initiatives (varies by company size and scope)

---

## Revision History

| Date | Version | Changes |
|------|---------|---------|
| 2026-02-15 | 2.0 | Complete rewrite reflecting 2025 product evolution: Data Marketplace GA, Guardrail Policies, Immuta AI layer (Copilot, Review Assist, MCP), Alation integration, PostgreSQL/Teradata support, data provisioning positioning |
| 2025-06-01 | 1.0 | Initial product configuration (basic ABAC, Snowflake/Databricks, 3 scenarios) |

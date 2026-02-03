# ICP Profile: Director of Data Governance - Large National Retail Chain

## Overview
This profile represents a Director of Data Governance at a large national retail chain (top 25 by revenue) managing Snowflake as their primary analytics platform with Databricks for ML/AI workloads. They are responsible for enabling data access for merchandising, supply chain, marketing, store operations, and e-commerce teams while maintaining PCI DSS compliance, consumer privacy (CCPA/state laws), and managing complex franchise/licensee data separation requirements.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while enabling omnichannel analytics at retail speed.**

## Company Context

### Industry
- Large National Retail Chain (specialty, department store, grocery, or big-box)
- $10-50B in annual revenue
- 1,000-5,000 retail locations across US (and potentially international)
- Mix of corporate-owned stores, franchises, and licensees
- 100,000-300,000 employees (including seasonal workforce)
- 50-100 million loyalty program members

### Data Environment
- **Primary Platforms**: Snowflake (primary for analytics) and Databricks (ML for demand forecasting, personalization)
- **Cloud Provider**: AWS or GCP (sometimes Azure)
- **Data Volume**: Petabyte-scale transaction, customer, and supply chain data
- **Sensitive Data Types**:
  - Customer PII: Names, addresses, email, phone, loyalty profiles
  - Payment Card Data: Credit/debit transactions (PCI scope)
  - Loyalty Data: Purchase history, preferences, segment memberships
  - Employee Data: HR records, scheduling, payroll (for massive workforce)
  - Franchise/Licensee Data: Separate business entities with data separation requirements
  - Vendor/Supplier Data: Costs, terms, margins (highly confidential)
  - Store Performance: Sales, inventory, labor by location

### Compliance Requirements
- **PCI DSS**: Payment card data protection (Level 1 merchant)
- **CCPA/CPRA**: California consumer privacy rights
- **State Privacy Laws**: Virginia, Colorado, Connecticut, and emerging state laws
- **GDPR**: If operating internationally or serving EU customers
- **Franchise Disclosure Requirements**: FTC franchise rule data obligations
- **SOX**: Financial reporting controls for public retailers
- **BIPA**: Biometric data (if using facial recognition or fingerprinting)

## Current Pain Points

### 1. Multi-Banner and Franchise Data Separation
**Primary Pain**: Can't systematically enforce data separation between corporate stores, franchises, and licensees

**Current Situation**:
- Retail company operates multiple banners/brands under one corporate umbrella
- Mix of corporate-owned stores and franchise/licensee locations
- Franchisees can only see their own locations' data, not competitors or corporate
- Some data (aggregate trends) can be shared; other data (specific performance) cannot
- Vendor/supplier negotiations require strict cost data separation
- Competitive concerns between franchise groups

**The Problem - Combinatorial Explosion**:
- Started with ~60 AD groups for functional departments
- Now have **340+ AD groups** and growing with each new franchise agreement
- Every combination of banner, region, ownership type, and data sensitivity requires groups
- Examples of the proliferation:
  - `RETAIL_Merch_BannerA_AllStores_FullCost`
  - `RETAIL_Merch_BannerB_Corporate_VendorData`
  - `RETAIL_Franchise_GroupX_TheirStoresOnly`
  - `RETAIL_Franchise_GroupY_Aggregated_NoMargin`
  - `RETAIL_Ecomm_BannerA_CustomerData_Masked`
  - `RETAIL_Stores_RegionNortheast_Performance`
  - `RETAIL_SupplyChain_AllBanners_Inventory`
  - `RETAIL_Marketing_Loyalty_AllCustomers_NoPII`
  - And hundreds more across banners and ownership types...

**Why This Happens**:
- No way to dynamically filter data based on franchise ownership
- Can't say "show this franchisee only data from stores they own"
- Vendor cost data must be hidden from franchise operators
- Corporate strategic data can't be visible to licensees
- Multi-banner operation multiplies access patterns
- Seasonal and temporary workers need appropriate limited access

**Business Impact**:
- IT team spending **45+ hours/week** on access provisioning
- Franchise onboarding delayed **3-4 weeks** for data access
- Franchise relationships strained by data access disputes
- Vendor negotiations compromised by potential cost data leakage
- **Franchise agreement violations** risk from inadequate data separation
- Competitive intelligence concerns between franchise groups
- Lost merchandising agility from slow data access

### 2. Seasonal Workforce Data Access
**Primary Pain**: Can't efficiently provision and deprovision access for massive seasonal workforce

**Current State**:
- Holiday season brings 50,000-150,000 temporary workers
- Seasonal workers need quick access to store systems and reporting
- Access must be limited to their location and role
- Termination/end-of-season requires mass access revocation
- Rehired seasonal workers return each year
- No efficient process for large-scale provisioning/deprovisioning

**Business Impact**:
- Massive IT effort before and after peak seasons
- Security risk from delayed access revocation
- Over-provisioning to meet timeline pressures
- Seasonal workers with inappropriate data access
- Audit findings on access management for temporary workers

### 3. Consumer Privacy Compliance Complexity
**Primary Pain**: Multiple state privacy laws create complex consent and access requirements

**Current State**:
- CCPA/CPRA requires California consumer data access controls
- Virginia, Colorado, Connecticut, and other states have different requirements
- Opt-out preferences must be enforced across all data uses
- Right-to-delete requires knowing who accessed consumer data
- Marketing segmentation must respect consent preferences
- No automated enforcement of state-specific privacy requirements

**Business Impact**:
- Privacy team overwhelmed with compliance complexity
- Risk of state attorney general enforcement actions
- Consumer complaints about data handling
- Marketing effectiveness limited by compliance concerns
- Difficulty implementing consistent privacy controls across states

### 4. Vendor/Supplier Cost Data Protection
**Primary Pain**: Merchandising cost data is highly confidential and difficult to protect

**Current State**:
- Vendor negotiations depend on cost confidentiality
- Margin data reveals strategic pricing decisions
- Different buyers shouldn't see each other's vendor terms
- Franchise operators cannot see corporate vendor costs
- No systematic protection of merchandising confidential data
- Risk of competitive intelligence leakage through over-broad access

**Business Impact**:
- Vendor negotiation leverage at risk
- Competitive intelligence exposure to franchisees or competitors
- Difficulty enabling merchandising analytics without exposing costs
- Buyers can see more than they should across categories
- Strategic pricing decisions vulnerable to leakage

### 5. Omnichannel Customer Data Unification Challenges
**Primary Pain**: Can't safely unify customer data across channels while maintaining appropriate access controls

**Current State**:
- Customer data spread across e-commerce, stores, loyalty, mobile app
- Need unified customer view for personalization
- Different teams need different views of customer data
- PCI data must be separated from marketing analytics
- Customer service needs full history; marketing needs aggregated profiles
- No consistent access control across omnichannel data

**Business Impact**:
- Personalization initiatives blocked by data access complexity
- Customer experience inconsistent across channels
- Marketing segmentation limited by data access restrictions
- Customer service lacking full customer context
- Analytics teams creating siloed customer views

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS or GCP (sometimes multi-cloud)
- **Data Warehouse**: Snowflake Enterprise Edition
  - 80+ databases
  - 600+ schemas
  - 30,000+ tables
  - 500+ active users
- **Data Lakehouse**: Databricks Premium
  - Unity Catalog enabled
  - 150+ data scientists and analysts
  - Demand forecasting, personalization, fraud detection
- **Retail Systems**: POS, WMS, OMS, loyalty platforms, e-commerce platform
- **Data Sources**: Store systems, e-commerce, supply chain, loyalty, marketing platforms
- **BI Tools**: Tableau, Power BI, Looker
- **Data Catalog**: Atlan (deployed for data discovery and lineage)
- **Identity Provider**: Okta with SCIM provisioning

### Current Access Control Architecture
```
[ServiceNow or Email Request]
    → [Manager Approval]
    → [Franchise/Banner Verification (if applicable)]
    → [PCI Scope Check (if payment data)]
    → [IAM Team Creates AD Group (if new pattern)]
    → [AD Group syncs to Snowflake Role]
    → [AD Group syncs to Databricks Group]
    → [Separate process for seasonal workers]
    → [Manual tracking for franchise data separation]
```

### Key Data Domains Requiring Protection
1. **Customer Data**: PII, loyalty profiles, purchase history, preferences
2. **Transaction Data**: Sales, payments, returns (PCI scope for card data)
3. **Merchandising Data**: Vendor costs, margins, assortment plans
4. **Store Performance**: Sales, inventory, labor, shrink by location
5. **Supply Chain Data**: Inventory, logistics, vendor performance
6. **Employee Data**: HR, scheduling, payroll for massive workforce
7. **Franchise Data**: Operator-specific performance and financial data

## Stakeholder Map

### Primary Buyer
- **Title**: Director of Data Governance, VP of Enterprise Data, or Chief Data Officer
- **Reports to**: CIO, Chief Digital Officer, or CFO
- **Budget**: $400K - $1.2M for data governance initiatives
- **Priorities**: Enable omnichannel analytics, ensure compliance, protect competitive data

### Key Influencers
1. **Chief Privacy Officer / VP of Legal**
   - Cares about: CCPA/state privacy compliance, consumer rights, litigation risk
   - Must satisfy: State attorneys general, consumers, regulators
   
2. **Chief Merchandising Officer / VP of Merchandising**
   - Cares about: Vendor negotiations, category analytics, margin protection
   - Must satisfy: Revenue and margin targets, vendor relationships
   
3. **VP of Store Operations**
   - Cares about: Store performance analytics, labor scheduling, inventory
   - Must satisfy: Store managers, operational efficiency
   
4. **VP of Franchise Development / Franchise Relations**
   - Cares about: Franchise satisfaction, data access commitments, compliance
   - Must satisfy: Franchise operators, franchise agreements

5. **VP of Marketing / CMO**
   - Cares about: Customer analytics, personalization, campaign effectiveness
   - Must satisfy: Customer acquisition and retention targets

### Decision Process
- **Timeline**: 4-6 months (retail moves faster than some industries but has complex stakeholder alignment)
- **Approval Path**: Director → VP → CIO/CDO → CFO (for larger investments) → Procurement
- **Key Milestones**: Technical evaluation, stakeholder alignment, pilot, contract
- **Special Considerations**: Avoid peak season implementations (holiday, back-to-school)

## Buying Triggers

### Immediate Triggers (Act Now)
1. **Privacy enforcement action** or significant consumer complaint
2. **Franchise dispute** over data access or data sharing concerns
3. **PCI DSS audit finding** related to cardholder data access
4. **Data breach** involving customer or employee data
5. **Vendor cost leak** creating negotiation problems

### Near-Term Triggers (Next 6 Months)
1. **New franchise agreement** with specific data governance requirements
2. **State privacy law compliance** deadline approaching
3. **Omnichannel initiative** blocked by data access complexity
4. **Seasonal hiring ramp** exposing access provisioning gaps
5. **New banner acquisition** requiring data integration

### Strategic Triggers (12+ Months)
1. **Digital transformation** with unified commerce ambitions
2. **Personalization at scale** initiative requiring customer data governance
3. **M&A activity** with banner/brand acquisition
4. **Loyalty program modernization** with data sharing considerations
5. **International expansion** with GDPR requirements

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a new franchisee comes on board and needs access to their store data."
- "How do you ensure franchise operators can only see their own stores, not competitors'?"
- "How do you handle data access for your seasonal workforce - the holiday hiring wave?"
- "How do you protect vendor cost and margin data from being too broadly accessible?"
- "What's your approach to consumer privacy compliance across different state laws?"

### Mid Stage (Evaluation)
- Requests technical deep dive on Snowflake integration
- Asks about franchise data isolation capabilities
- Wants to understand seasonal workforce provisioning automation
- Introduces Franchise Relations and Merchandising stakeholders
- Asks about retail industry references

### Late Stage (Decision)
- Proposes specific POC scope (e.g., one banner or franchise group)
- Discusses implementation timing (avoiding peak seasons)
- Asks for retail references (ideally similar structure)
- Wants executive briefing for CIO/CDO
- Requests PCI DSS and privacy compliance documentation

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): AD groups + manual franchise verification
2. **Native platform features**: Snowflake RBAC, row access policies
3. **Atlan**: Deployed for data catalog; sometimes expected to handle access governance
4. **Build in-house**: Custom policy engine on top of platforms
5. **Competitors**: Privacera, BigID

### Why Atlan Can't Solve This
- Atlan provides excellent data discovery, cataloging, and collaboration
- **However**: Atlan does not directly provision or enforce access in Snowflake or Databricks
- Can document franchise data boundaries but can't enforce them at query time
- No real-time policy enforcement based on franchise ownership
- Can't dynamically mask vendor cost data based on user role
- Access request workflows exist but enforcement is manual
- **Customer Confusion**: Modern "data catalog" positioning suggests comprehensive governance; actual access enforcement requires separate tooling

### Why Change Now?
- Franchise dispute creating urgency around data separation
- State privacy law compliance deadline approaching
- Seasonal workforce access becoming unmanageable
- Atlan investment not delivering expected access enforcement
- Omnichannel analytics initiative blocked by data access complexity

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Franchise access**: Automated enforcement of franchise data boundaries
- **Seasonal provisioning**: Holiday workforce access in hours, not weeks
- **Privacy compliance**: Automated consumer preference enforcement
- **Manual effort**: 65% reduction in access provisioning work
- **Coverage**: 100% of customer PII under fine-grained controls

### After 12 Months
- **Franchise confidence**: Zero data separation disputes
- **Seasonal efficiency**: 90% reduction in peak season access provisioning time
- **Privacy readiness**: State attorney general inquiries handled efficiently
- **Self-service**: 60% of access requests automated
- **Cross-platform consistency**: 100% policy sync between Snowflake and Databricks
- **Merchandising protection**: Vendor cost data demonstrably protected

## Questions This Persona Asks

### Discovery Phase
- "Walk me through what happens when a new franchisee needs access to their store data."
- "How do you ensure franchise operators only see their own stores?"
- "How do you handle the holiday hiring wave - provisioning access for 50,000+ seasonal workers?"
- "How do you protect vendor cost and margin data?"
- "What's your approach to multi-state privacy compliance?"
- "How do you manage access across multiple banners or brands?"

### Evaluation Phase
- "Who else in retail is using this?"
- "How do you automatically enforce franchise data boundaries?"
- "Can this handle our seasonal workforce scale?"
- "How does this integrate with our existing Atlan deployment?"
- "What does implementation look like - and can we avoid holiday season?"

### Decision Phase
- "Can we pilot with one franchise group or banner?"
- "What are the total costs including implementation?"
- "What PCI DSS and privacy compliance documentation can you provide?"
- "Can you provide 2-3 retail references?"
- "How do you handle the access provisioning/deprovisioning at seasonal scale?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding franchise/banner complexity and seasonal challenges:
- "Tell me about how you handle data access today, particularly for franchise operators and different banners."
- "How many AD groups do you have? How has that grown as you've added franchises and banners?"
- "Walk me through how you ensure franchisees only see their own store data."
- "How do you handle the holiday hiring wave - what does seasonal access provisioning look like?"
- "How do you protect vendor cost data from being visible to franchise operators?"

**Key Discovery Goal**: Uncover the franchise data separation complexity and seasonal workforce challenges.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar retailer] solved this with attribute-based access control..."
- "Let me show you what a policy looks like for franchise data boundaries..."
- "Seasonal workers get appropriate access automatically based on store and role..."
- "Vendor costs are masked from franchise operators by policy, not separate databases..."
- "Consumer privacy preferences are enforced automatically across all analytics..."

### Close (Next Steps)
Move toward pilot or evaluation:
- "Would it make sense to do a 60-day POC with one franchise group or banner?"
- "I'd like to bring our retail specialist to talk with your franchise relations team."
- "Can I show this to your VP of Merchandising to discuss cost data protection?"
- "What would success look like before your next holiday season?"

## Key Talking Points (Product Positioning)

### Franchise Data Governance
- Automatic filtering based on franchise ownership
- Franchisees see only their stores, never competitors
- Corporate data protected from franchise visibility
- Aggregate benchmarks shareable, detailed performance protected
- Franchise data agreements technically enforced

### Seasonal Workforce Scale
- Bulk provisioning for tens of thousands of seasonal workers
- Role-based access with location restrictions
- Automatic deprovisioning at end of season
- Rehired seasonal workers restored efficiently
- Audit trail for temporary workforce access

### Consumer Privacy Compliance
- State-specific privacy preferences enforced automatically
- CCPA/CPRA opt-out respected across all data uses
- Right-to-access evidence generation
- Marketing respects consent preferences by policy
- Multi-state compliance without separate data copies

### Retail-Specific Use Cases
- Franchise operators: Their stores only, no competitor or corporate data
- Merchandising: Vendor costs masked from non-buyer roles
- Marketing: Customer data with privacy preferences enforced
- Store operations: Location-specific performance data
- Seasonal workers: Limited access scoped to their store and role
- E-commerce: Online customer data with appropriate PII controls

## Red Flags (Deal Breakers)

1. **No franchise/licensee complexity**: Pure corporate-owned may have less urgency
2. **Small store count**: <200 stores may not have scale to justify
3. **Recently invested in Atlan for "access governance"**: May need education
4. **No Snowflake/Databricks adoption**: Different conversation needed
5. **Peak season timing**: Won't implement during holiday or back-to-school
6. **Very small seasonal workforce**: May not have seasonal provisioning pain

## Notes for AEs

- **Lead with franchise data separation** - This is uniquely painful for franchised retailers
- **Emphasize seasonal workforce scale** - Holiday hiring is annual crisis
- **Address the Atlan gap** - Modern catalogs don't enforce access
- **Use merchandising confidentiality** - Vendor cost protection resonates
- **Use retail-specific language**: Franchise, banner, comp sales, shrink, assortment, SKU
- **Bring franchise relations expertise** - This stakeholder often underserved
- **Provide retail references** - Peer validation essential
- **Understand their calendar** - Avoid holiday season implementations
- **Multi-banner complexity** - Many large retailers have acquired multiple brands

**Key Insight**: Large retailers face unique pressure from the combination of franchise/licensee data separation requirements, massive seasonal workforce, multi-banner operations, and evolving state privacy laws. The AD group model that worked for corporate departmental access cannot scale to franchise-level governance and seasonal workforce management.

## Sample Value Proposition

"We help national retailers eliminate the unsustainable proliferation of AD groups while ensuring franchise data separation, seasonal workforce governance, and consumer privacy compliance. Instead of managing 340+ AD groups that grow exponentially with every new franchise agreement and banner, our platform provides attribute-based access control that works across Snowflake and Databricks. This means franchise operators automatically see only their stores' data, seasonal workers are provisioned in hours instead of weeks, and vendor cost data stays protected from unauthorized access. Retailers like [Reference Customer] have reduced their seasonal workforce provisioning time by 90% while eliminating franchise data disputes and passing state privacy audits with confidence."

**Alternative Short Version:**
"We solve the franchise data governance problem for retailers. Instead of 340+ AD groups across banners and franchises, you define attribute-based policies that automatically enforce franchise boundaries and vendor cost confidentiality. Franchise operators see what they should, seasonal workers are provisioned at scale, and your privacy compliance becomes demonstrable."

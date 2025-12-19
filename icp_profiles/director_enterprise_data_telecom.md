# ICP Profile: Director of Enterprise Data - Telecommunications Company

## Overview
This profile represents a Director of Enterprise Data at a major telecommunications company (wireless, wireline, cable, or converged) managing both Snowflake and Databricks platforms. They are responsible for enabling data access for over a thousand analysts across marketing, network operations, fraud, and customer care while maintaining strict CPNI (Customer Proprietary Network Information) compliance and various privacy regulations.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level.**

## Company Context

### Industry
- Major Telecommunications Provider (Top 10 in market)
- Services: Wireless, broadband, cable/satellite TV, enterprise services
- 20-80 million subscribers across multiple brands
- Thousands of retail locations and call centers
- Critical infrastructure provider with national security considerations

### Data Environment
- **Primary Platforms**: Snowflake (enterprise data warehouse) and Databricks (data lakehouse/ML for network optimization and customer analytics)
- **Data Volume**: Multi-petabyte scale with real-time streaming from network elements
- **Sensitive Data Types**:
  - Customer Proprietary Network Information (CPNI): Call detail records, services purchased, usage patterns
  - Location data: Cell tower connections, GPS data from devices
  - Personally Identifiable Information (PII): SSN, credit data, payment information
  - Billing data: Account balances, payment history, credit scores
  - Network data: Usage patterns, device information, SIM data
  - Content data: Browsing history (for ISP services), viewing history (for TV)
  - Employee data: HR records, dealer/agent information

### Compliance Requirements
- **CPNI (47 CFR Part 64)**: FCC regulations on customer network information
- **CCPA/CPRA**: California consumer privacy rights
- **State Privacy Laws**: Compliance with 15+ state privacy regulations
- **PCI DSS**: For payment processing and billing
- **SOX**: Financial reporting controls
- **CALEA**: Law enforcement access requirements
- **FCC Regulations**: Various telecommunications-specific rules
- **Internal Audit Requirements**: Quarterly access reviews and annual assessments

## Current Pain Points

### 1. Combinatorial Explosion of AD Groups and Role Sprawl
**Primary Pain**: The AD group-based provisioning model creates unsustainable complexity across brands, regions, functions, and data sensitivity levels

**Current Process**:
- Users request access via ServiceNow ticket
- IT Operations provisions access through identity management:
  1. Manager approval + data owner approval
  2. User added to an Active Directory or Entra ID group
  3. Once added to AD group, they automatically receive:
     - **In Snowflake**: A role that maps 1:1 to the AD group (via SCIM sync)
     - **In Databricks**: Added to a Unity Catalog group that mirrors the AD group
- Each unique combination of brand, function, region, and data type requires a NEW AD group

**The Problem - Combinatorial Explosion**:
- Started with ~100 AD groups for broad functional roles (Marketing, Network, Care, etc.)
- Now have **450+ AD groups** and growing exponentially
- Every combination of brand, function, region, and data sensitivity demands new groups
- Examples of the proliferation:
  - `TELCO_Marketing_WirelessBrand_CPNI_Approved`
  - `TELCO_Marketing_WirelessBrand_NonCPNI_Only`
  - `TELCO_Marketing_CableBrand_Northeast_Region`
  - `TELCO_NetworkOps_Engineers_LocationData`
  - `TELCO_NetworkOps_Engineers_NonLocation`
  - `TELCO_Fraud_Investigators_FullCDR`
  - `TELCO_Fraud_Analysts_AggregatedOnly`
  - `TELCO_Care_CallCenter_CustomerAccounts`
  - `TELCO_Care_Retail_LimitedView`
  - `TELCO_Enterprise_Sales_B2B_Accounts_Only`
  - And hundreds more variations across brands, regions, and sensitivity levels...

**Why This Happens**:
- No way to dynamically filter data based on user attributes (brand, region, CPNI authorization)
- Can't say "give this analyst access to only their brand's non-CPNI data"
- Must create a new group for each unique data access pattern
- Cross-functional teams need multiple groups, creating exponential permutations
- Contractors and vendors need restricted access patterns
- Multi-brand companies multiply complexity (wireless brand × cable brand × each function)
- CPNI vs. non-CPNI access creates separate group trees

**What This Creates**:
- **Group Management Nightmare**: IAM team managing 450+ groups across AD, Snowflake, and Databricks
- **Provisioning Delays**: Creating new group + role + grants takes 3-4 weeks
- **Contractor Chaos**: Third-party vendors and contractors need frequent access changes
- **Orphaned Groups**: Groups from completed projects, retired products, or reorganizations never cleaned up
- **Access Creep**: Employees accumulate groups across job changes and projects
- **CPNI Compliance Risk**: Can't prove CPNI access is properly restricted
- **Audit Complexity**: FCC and internal auditors struggle to understand access model

**Business Impact**:
- IT team spending **55+ hours/week** managing group and access requests
- New analysts wait **3-4 weeks** for access to start productive work
- Marketing campaigns delayed waiting for customer data access
- Network optimization projects stalled by data access bottlenecks
- Lost productivity estimated at **$4M annually** from access delays
- **Critical CPNI compliance risk** from inability to demonstrate proper access controls
- FCC enforcement risk from inadequate CPNI protections
- Privacy complaints and regulatory inquiries

### 2. CPNI Compliance Risk
**Primary Pain**: FCC regulations require strict controls on Customer Proprietary Network Information

**Current State**:
- CPNI includes: call detail records, services subscribed, usage patterns
- CPNI can only be used for specific purposes (service provision, marketing opt-in)
- Marketing teams need analytics but may not be CPNI-authorized
- No automated enforcement of CPNI access restrictions
- Audit trail for CPNI access is fragmented
- Can't prove to FCC that CPNI access is properly controlled

**Business Impact**:
- FCC enforcement actions and fines (up to $100K+ per violation)
- Consent decree risk affecting business operations
- Reputational damage from regulatory actions
- Customer trust erosion from privacy concerns
- Legal liability from improper data use

### 3. Location Data Sensitivity
**Primary Pain**: Cell tower and GPS location data requires special protection

**Current State**:
- Location data is highly sensitive (reveals customer movements)
- Some use cases need location (network planning, fraud detection)
- Marketing should not have access to precise location
- Law enforcement requests require special handling (CALEA)
- No automated filtering based on location data sensitivity
- Recent incidents of location data misuse industry-wide

**Business Impact**:
- Privacy advocacy scrutiny
- Congressional and regulatory attention
- Customer churn from privacy concerns
- Risk of class action lawsuits
- Reputational damage from location data stories

### 4. Multi-Brand and Multi-Market Complexity
**Primary Pain**: Managing access across multiple brands and regional markets

**Current State**:
- Different wireless and wireline brands under one corporate umbrella
- Regional operations with local regulatory variations
- Employees may work across brands or markets
- Mergers and acquisitions create integration challenges
- No unified access model across brands
- Competitive data (between brands) needs separation

**Business Impact**:
- Compliance complexity across brands
- Difficulty realizing synergies from acquisitions
- Duplicate data governance efforts
- Inconsistent customer experience
- Audit scope creep across brands

### 5. Inadequate Audit and Monitoring
**Primary Pain**: Can't answer "who accessed what CPNI data and when?" quickly

**Current State**:
- No centralized audit log across platforms
- Can't detect anomalous access patterns (employee snooping)
- Difficult to investigate potential privacy violations
- Access review process takes months
- FCC investigations require extensive manual work
- Law enforcement requests (CALEA) need precise access tracking

**Business Impact**:
- FCC investigation responses consume weeks of effort
- Quarterly access reviews never complete
- Can't detect insider threats
- Privacy incident investigations delayed
- Legal discovery costs from poor audit trails

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (primary), some Azure workloads
- **Data Warehouse**: Snowflake Enterprise Edition
  - 150+ databases
  - 700+ schemas
  - 40,000+ tables
  - 1000+ active users
- **Data Lakehouse**: Databricks Premium
  - Unity Catalog enabled
  - 200+ active data scientists and engineers
  - Network optimization, churn prediction, fraud detection models
- **Data Sources**: Billing systems, network elements, CRM, retail systems, call center platforms
- **BI Tools**: Tableau, Power BI, MicroStrategy
- **Streaming**: Kafka, real-time network data feeds
- **Identity Provider**: Okta or Azure AD with SCIM

### Current Access Control Architecture
```
[ServiceNow Request] 
    → [Manager Approval] 
    → [CPNI Owner Approval (if CPNI)]
    → [Data Owner Approval]
    → [IAM Team Creates AD Group (if new pattern)]
    → [AD Group syncs to Snowflake Role via SCIM]
    → [AD Group syncs to Databricks Group via SCIM]
    → [Grants applied manually in each platform]
```

### Key Data Domains Requiring Protection
1. **Customer Master**: PII, account information, service addresses
2. **Call Detail Records (CPNI)**: Call/text history, usage patterns
3. **Location Data**: Cell tower connections, GPS data
4. **Billing Data**: Payment history, balances, credit information
5. **Network Data**: Device information, SIM data, tower data
6. **Content Data**: Browsing history (ISP), viewing history (TV)
7. **Service Subscriptions (CPNI)**: Products purchased, features enabled

## Stakeholder Map

### Primary Buyer
- **Title**: Director of Enterprise Data, VP of Data & Analytics, or Chief Data Officer
- **Reports to**: CIO, CTO, or Chief Digital Officer
- **Budget**: $500K - $2M for data governance initiatives
- **Priorities**: Enable analytics at scale, reduce compliance risk, support digital transformation

### Key Influencers
1. **Chief Privacy Officer / VP of Privacy**
   - Cares about: CPNI compliance, privacy regulations, customer trust
   - Must satisfy: FCC, state regulators, privacy advocates
   
2. **Chief Information Security Officer (CISO)**
   - Cares about: Data protection, access controls, threat detection
   - Must satisfy: Security auditors, board risk committee
   
3. **VP of Marketing / Chief Marketing Officer**
   - Cares about: Customer analytics, campaign effectiveness, personalization
   - Must satisfy: Revenue targets, customer experience
   
4. **VP of Network Operations**
   - Cares about: Network optimization, capacity planning, service quality
   - Must satisfy: Network performance SLAs, cost efficiency

5. **VP of Customer Care**
   - Cares about: Agent productivity, customer satisfaction, call center efficiency
   - Must satisfy: Customer satisfaction scores, handle time metrics

6. **General Counsel / Chief Legal Officer**
   - Cares about: Regulatory compliance, litigation risk, law enforcement requests
   - Must satisfy: FCC, DOJ, state attorneys general

### Decision Process
- **Timeline**: 6-12 months typical for enterprise telecom deals
- **Approval Path**: Director → VP → CIO/CDO → CFO (for budget) → Procurement
- **Key Milestones**: Technical evaluation, privacy/legal review, security review, pilot, contract
- **Procurement**: Extensive vendor management and procurement process

## Buying Triggers

### Immediate Triggers (Act Now)
1. **FCC inquiry or enforcement action** related to CPNI or privacy
2. **Data breach or privacy incident** involving customer data
3. **Location data controversy** or media attention
4. **Merger or acquisition** requiring data governance integration
5. **Major regulatory change** (new state privacy law, FCC rule)

### Near-Term Triggers (Next 6 Months)
1. **5G and IoT expansion** creating new data access needs
2. **Digital transformation initiative** requiring analytics enablement
3. **Customer 360 project** needing cross-functional data access
4. **Network modernization** with new data governance requirements
5. **Competitive pressure** requiring faster analytics capabilities

### Strategic Triggers (12+ Months)
1. **Multi-brand consolidation** requiring unified data governance
2. **New market entry** with different regulatory requirements
3. **AI/ML initiatives** for network automation and customer experience
4. **Fixed-mobile convergence** creating new data integration needs
5. **Enterprise/B2B expansion** with different compliance requirements

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a new marketing analyst needs access to customer data."
- "How many AD groups do you currently have for data access? How has that grown?"
- "How do you ensure CPNI data is only accessed by authorized personnel?"
- "How do you handle location data access - who can see precise location vs. aggregated?"
- "What does your access model look like across your different brands?"

### Mid Stage (Evaluation)
- Requests technical deep dive on Snowflake and Databricks integration
- Asks about CPNI-specific access controls
- Wants to understand location data filtering capabilities
- Introduces Privacy Officer and Legal
- Asks about implementation timeline and change management

### Late Stage (Decision)
- Proposes specific POC scope (e.g., marketing analytics for one brand)
- Discusses budget approval process
- Asks for telecom industry references
- Wants executive briefing for CIO/CDO
- Requests CPNI compliance documentation

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Excel + ServiceNow + tribal knowledge
2. **Native platform features**: Snowflake RBAC, Unity Catalog
3. **Build in-house**: Custom policy engine on top of platforms
4. **Competitors**: Privacera, BigID

### Why Change Now?
- FCC scrutiny increasing on CPNI and privacy
- Location data incidents creating urgency
- Digital transformation initiatives blocked by governance
- Multi-brand complexity exceeding manual capacity
- Competitive pressure requiring faster analytics

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Time-to-access**: < 4 hours (from 3-4 weeks)
- **Manual effort**: 70% reduction in access provisioning work
- **CPNI compliance**: Demonstrable access controls for FCC
- **Location data**: Automated filtering based on authorization
- **Coverage**: 100% of CPNI and location data under fine-grained controls

### After 12 Months
- **Regulatory posture**: Zero FCC inquiries related to data access
- **Scalability**: Support 2x users with same team size
- **Self-service**: 65% of access requests automated
- **Cross-platform consistency**: 100% policy sync between Snowflake and Databricks
- **Audit efficiency**: Access reviews complete in days instead of months
- **Multi-brand**: Unified governance across all brands

## Questions This Persona Asks

### Discovery Phase
- "Walk me through what happens when a new analyst needs access to customer data."
- "How many AD groups do you have today? How has that grown?"
- "How do you enforce CPNI access restrictions today?"
- "Who has access to location data, and how do you control that?"
- "How do you handle access across your different brands?"
- "What did your last privacy or compliance audit find?"

### Evaluation Phase
- "Who else in telecom is using this?"
- "How do you handle CPNI-specific policies?"
- "What does location data filtering look like?"
- "How much of my team's time will implementation require?"
- "Can this work across our multi-brand environment?"

### Decision Phase
- "Can we start with a pilot on one brand's marketing team?"
- "What are the total costs including implementation?"
- "How do you handle our scale (1000+ users)?"
- "What does your support model look like?"
- "Can you provide 3 telecom references?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding the AD group architecture and CPNI complexity:
- "Tell me about how you handle data access provisioning today. Managing across brands and CPNI requirements must be complex."
- "How many AD groups do you currently have? How has that grown?"
- "Walk me through how you ensure only CPNI-authorized users access call detail records."
- "How do you handle location data access - who can see what level of granularity?"
- "What's your biggest governance headache across your brands?"

**Key Discovery Goal**: Uncover the combinatorial explosion problem and CPNI compliance concerns.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar telecom] solved this with attribute-based access control..."
- "Let me show you what a policy looks like for CPNI data..."
- "Location data is automatically filtered based on user authorization level..."
- "Marketing gets customer insights without touching CPNI..."
- "All access is logged for FCC audit readiness..."

### Close (Next Steps)
Move toward pilot or evaluation:
- "Would it make sense to do a 60-day POC with your wireless marketing team?"
- "I'd like to bring our CPNI compliance specialist to talk with your privacy team."
- "Can I show this to your legal team for their input?"
- "What would a successful pilot look like for you?"

## Key Talking Points (Product Positioning)

### CPNI Compliance Automation
- Automatic enforcement of CPNI access restrictions
- Policies based on CPNI authorization status
- Complete audit trail for FCC inquiries
- Marketing access to insights without CPNI exposure

### Location Data Protection
- Dynamic filtering based on authorization level
- Precise location for authorized use cases only
- Aggregated location for analytics
- Audit trail for all location data access

### Multi-Brand Governance
- Unified policy model across all brands
- Brand-specific data segregation
- Cross-brand analytics with proper controls
- Simplified governance after M&A

### Telecom-Specific Use Cases
- Marketing: Customer analytics without CPNI
- Network: Location and usage data for optimization
- Fraud: Full access for investigations only
- Care: Customer data for service delivery
- Enterprise: B2B data segregated from consumer

## Red Flags (Deal Breakers)

1. **No regulatory pressure**: Without FCC concerns or privacy incidents, may not be urgent
2. **Single brand, single product**: Complexity may not justify investment
3. **Snowflake or Databricks only**: May prefer native tools
4. **Very small scale**: <200 users may not justify investment
5. **Recently implemented competitor**: May need to wait 12-18 months
6. **No CDO or data leadership**: May lack governance maturity
7. **Major merger in progress**: May need to wait for integration stability

## Notes for AEs

- **Lead with CPNI compliance** - FCC enforcement risk is top of mind
- **Ask about location data incidents** - Industry has had high-profile issues
- **Quantify the group explosion** - "450+ AD groups across brands"
- **Use telecom-specific language**: CPNI, CDR, CALEA, tower data, churn
- **Bring privacy/legal expertise early** - CPO and Legal involvement is critical
- **Provide telecom references** - Peer validation essential
- **Be prepared for long sales cycle** - 6-12 months is normal
- **Enterprise procurement process** - Plan for extensive vendor management
- **Pilot with marketing** - Often fastest path to value
- **Connect to digital transformation** - Analytics enablement is strategic priority

**Key Insight**: Telecom companies face unique pressure from CPNI regulations that don't apply to other industries. The combination of FCC enforcement risk, location data sensitivity, and multi-brand complexity creates a compelling case for attribute-based access control.

## Sample Value Proposition

"We help telecommunications companies eliminate the unsustainable proliferation of AD groups while ensuring customer data stays secure and CPNI-compliant across all brands and platforms. Instead of managing 450+ AD groups that grow exponentially with every new brand, region, or campaign, our platform provides attribute-based access control that works across Snowflake and Databricks. This means marketing gets customer insights without touching CPNI data, location data is automatically filtered by authorization level, and your FCC audit preparation becomes dramatically simpler. Companies like [Reference Customer] have reduced their AD groups by 60% while demonstrating full CPNI compliance and enabling faster time-to-insight for analytics teams."

**Alternative Short Version:**
"We solve the AD group explosion problem for telecom. Instead of 450+ groups growing across brands and data types, you define attribute-based policies that automatically enforce CPNI restrictions and location data protections. Marketing gets analytics without CPNI exposure, and your FCC compliance becomes demonstrable."

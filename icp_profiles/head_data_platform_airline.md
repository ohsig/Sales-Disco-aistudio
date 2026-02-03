# ICP Profile: Head of Data Platform - Major US Airline

## Overview
This profile represents a Head of Data Platform at a major US airline (top 10 by revenue passenger miles) managing Snowflake as their primary analytics platform with Databricks for ML/AI workloads. They are responsible for enabling data access for revenue management, operations, customer experience, loyalty, and safety teams while maintaining DOT regulatory compliance, PCI DSS for payment data, and strict passenger data privacy across a global route network.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while enabling real-time operational analytics across a 24/7 global operation.**

## Company Context

### Industry
- Major US Airline (Top 10 carrier)
- Hub-and-spoke network with 3-5 major hubs
- 150-200 million passengers annually
- 50,000-100,000 employees across operations, flight crew, maintenance, and corporate
- Global route network spanning 4+ continents
- Frequent flyer program with 50+ million members

### Data Environment
- **Primary Platforms**: Snowflake (enterprise analytics) and Databricks (ML for pricing, operations, customer experience)
- **Cloud Provider**: AWS (primary) with some Azure workloads
- **Data Volume**: Petabyte-scale with real-time operational feeds (flight ops, crew scheduling)
- **Sensitive Data Types**:
  - Passenger Name Records (PNR): Itineraries, contact info, special requests
  - Payment Card Data: Credit cards, loyalty points transactions (PCI scope)
  - Frequent Flyer Data: Travel history, preferences, tier status, partner data
  - Employee Data: Flight crew records, certifications, duty time
  - Safety Data: Incident reports, maintenance records, pilot reports (protected)
  - Operational Data: Flight schedules, crew assignments, aircraft positions
  - Government Data: TSA manifests, CBP data, no-fly list interactions

### Compliance Requirements
- **DOT Regulations**: Department of Transportation reporting and privacy requirements
- **TSA Security Directives**: Passenger data handling for security purposes
- **PCI DSS**: Payment card data protection
- **GDPR**: For EU passengers and operations
- **CCPA/CPRA**: California passenger privacy
- **FAA Regulations**: Safety data protection and reporting
- **Airline Deregulation Act**: Consumer protection requirements
- **EU261/DOT Compensation**: Customer claims data handling
- **APIS/PNR Requirements**: Government data sharing regulations

## Current Pain Points

### 1. Passenger Data Access Complexity
**Primary Pain**: Managing access to passenger data across numerous use cases with different sensitivity requirements

**Current Situation**:
- Passenger data (PNR) contains sensitive travel patterns and personal information
- Different teams need different views: marketing needs trends, customer service needs details
- Loyalty program data includes partner airline shared passengers
- Government manifests require special handling and audit trails
- GDPR rights requests require knowing who accessed what passenger data
- Revenue management needs pricing-relevant data without full passenger details

**The Problem - Combinatorial Explosion**:
- Started with ~70 AD groups for functional roles
- Now have **350+ AD groups** and growing
- Every combination of department, data sensitivity, geography, and use case requires groups
- Examples of the proliferation:
  - `AIRLINE_RevMgmt_Pricing_DomesticRoutes_Aggregated`
  - `AIRLINE_RevMgmt_Pricing_IntlRoutes_FullPNR`
  - `AIRLINE_CustomerSvc_Agents_ActivePNR_NoPayment`
  - `AIRLINE_CustomerSvc_Supervisors_FullPNR_RefundAuth`
  - `AIRLINE_Loyalty_Analytics_MemberData_Anonymized`
  - `AIRLINE_Loyalty_Partners_SharedMembers_Masked`
  - `AIRLINE_Safety_Investigators_FullAccess_Protected`
  - `AIRLINE_Ops_FlightOps_CrewScheduling_NoPassenger`
  - `AIRLINE_Marketing_Campaigns_EU_GDPRConsent`
  - And hundreds more across departments and regions...

**Why This Happens**:
- No way to dynamically filter data based on user role and use case
- Can't say "show customer service the PNR details for their assigned flights only"
- Must create separate groups for domestic vs. international data
- GDPR consent requirements require separate EU data access paths
- Partner airline data sharing requires special groups
- Safety data has legal protections requiring strict segregation

**Business Impact**:
- IT team spending **50+ hours/week** managing access requests
- Customer service delayed waiting for appropriate PNR access
- Revenue management analysts wait **2-3 weeks** for new route data
- Marketing campaigns delayed by customer data access approvals
- GDPR compliance risk from inability to track passenger data access
- DOT audit concerns about data handling practices
- **$3M+ annually** in productivity loss from access friction

### 2. DOT and Regulatory Compliance
**Primary Pain**: Can't efficiently demonstrate compliance with airline-specific regulations

**Current State**:
- DOT requires detailed passenger complaint data handling
- Consumer protection rules require audit trails
- APIS/PNR data sharing with government agencies requires segregation
- Safety data is legally protected and must be carefully controlled
- EU261 compensation claims require specific data access patterns
- No automated enforcement of regulatory data boundaries

**Business Impact**:
- DOT audit findings and consent decree risk
- FAA safety data protection concerns
- GDPR enforcement risk for EU passengers
- Manual compliance documentation consuming team resources
- Difficulty responding to regulatory inquiries quickly

### 3. Loyalty Program Data Complexity
**Primary Pain**: Frequent flyer data spans multiple partners with different access requirements

**Current State**:
- Loyalty program has 50+ million members
- Partnership agreements with 15+ airlines for reciprocal earning/redemption
- Co-brand credit card partner (bank) requires data access
- Hotel and car partners share customer data
- Each partner relationship has different data sharing terms
- No automated enforcement of partner data boundaries

**Business Impact**:
- Partner audit findings on data handling
- Risk of partner agreement breach
- Difficulty enabling new partnerships due to data governance concerns
- Customer complaints about data sharing
- Competitive intelligence concerns with alliance partners

### 4. Safety Data Protection
**Primary Pain**: Safety reporting data requires enhanced protection to encourage reporting

**Current State**:
- Aviation Safety Action Program (ASAP) reports are legally protected
- Flight Operational Quality Assurance (FOQA) data has special handling
- Incident reports must be protected from litigation discovery
- Safety culture depends on confidential reporting
- No systematic enforcement of safety data protection
- Risk of inadvertent disclosure affecting safety reporting culture

**Business Impact**:
- FAA concerns about safety data protection
- Legal exposure if safety data improperly accessed
- Chilling effect on safety reporting if protections inadequate
- Union grievances over safety data handling
- Potential impact on safety culture

### 5. 24/7 Operations Data Access
**Primary Pain**: Global operations require real-time data access with appropriate controls

**Current State**:
- Operations run 24/7 across multiple time zones
- Flight operations, crew scheduling, maintenance need real-time data
- Irregular operations (IROPS) require rapid data access during disruptions
- Station operations need local data access
- No streamlined process for operational emergency access
- Hurricane/weather events require mass access changes quickly

**Business Impact**:
- Operational delays from data access bottlenecks
- IROPS response slowed by access provisioning
- Station employees wait days for needed access
- Seasonal operations changes create access backlogs
- Network operation center frustrated by data access limitations

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (primary), some Azure for specific workloads
- **Data Warehouse**: Snowflake Enterprise Edition
  - 100+ databases
  - 700+ schemas
  - 35,000+ tables
  - 600+ active users
- **Data Lakehouse**: Databricks Premium
  - Unity Catalog enabled
  - 150+ data scientists and ML engineers
  - Revenue optimization, customer propensity, operational ML models
- **Operational Systems**: Sabre/Amadeus, Crew management, Maintenance systems
- **Data Sources**: Reservation systems, DCS, crew scheduling, maintenance, loyalty platform
- **BI Tools**: Tableau, Power BI
- **Data Catalog**: Informatica (for data quality and cataloging)
- **Identity Provider**: Okta with SCIM provisioning

### Current Access Control Architecture
```
[ServiceNow Request] 
    → [Manager Approval] 
    → [Data Owner Approval (for sensitive data)]
    → [Privacy Review (for passenger data)]
    → [IAM Team Creates AD Group (if new pattern)]
    → [AD Group syncs to Snowflake Role]
    → [AD Group syncs to Databricks Group]
    → [Manual tracking for compliance]
```

### Key Data Domains Requiring Protection
1. **Passenger Data (PNR)**: Itineraries, contact info, special service requests
2. **Payment Data**: Credit cards, refunds, ancillary purchases (PCI scope)
3. **Loyalty Data**: Member profiles, activity, partner data
4. **Operational Data**: Flights, crew, aircraft, maintenance
5. **Safety Data**: ASAP reports, FOQA data, incident reports
6. **Employee Data**: Crew records, certifications, scheduling
7. **Revenue Data**: Pricing, inventory, competitive intelligence

## Stakeholder Map

### Primary Buyer
- **Title**: Head of Data Platform, VP of Enterprise Data, or Chief Data Officer
- **Reports to**: CIO, Chief Digital Officer, or Chief Commercial Officer
- **Budget**: $400K - $1.5M for data governance initiatives
- **Priorities**: Enable analytics at scale, ensure regulatory compliance, improve operational efficiency

### Key Influencers
1. **Chief Privacy Officer / VP of Legal**
   - Cares about: Passenger privacy, DOT compliance, GDPR
   - Must satisfy: Regulators, customer expectations, legal requirements
   
2. **VP of Revenue Management**
   - Cares about: Pricing analytics, competitive intelligence, yield optimization
   - Must satisfy: Revenue targets, analyst productivity
   
3. **VP of Customer Experience**
   - Cares about: Customer insights, service recovery, loyalty engagement
   - Must satisfy: NPS scores, customer satisfaction metrics
   
4. **VP of Flight Operations**
   - Cares about: Operational data access, safety, crew scheduling
   - Must satisfy: On-time performance, safety metrics

5. **VP of Loyalty Programs**
   - Cares about: Member analytics, partner data sharing, program profitability
   - Must satisfy: Revenue targets, partner requirements

### Decision Process
- **Timeline**: 4-6 months (airlines move faster than some regulated industries)
- **Approval Path**: VP → SVP → CIO/CDO → CFO (for larger investments)
- **Key Milestones**: Technical evaluation, security review, pilot, procurement
- **Special Considerations**: May involve union considerations for employee data access

## Buying Triggers

### Immediate Triggers (Act Now)
1. **DOT audit finding** or consent decree related to data handling
2. **GDPR enforcement action** or significant DSR volume
3. **Data breach** or significant security incident
4. **Partner audit finding** on loyalty data handling
5. **Major operational disruption** exposing data access gaps

### Near-Term Triggers (Next 6 Months)
1. **Customer experience transformation** requiring unified customer view
2. **Revenue management modernization** needing better data access
3. **New partner relationship** with strict data requirements
4. **Loyalty program enhancement** requiring member data governance
5. **Safety data modernization** initiative

### Strategic Triggers (12+ Months)
1. **Digital transformation** with self-service analytics goals
2. **Merger or acquisition** requiring data integration
3. **New distribution capabilities (NDC)** requiring data governance
4. **Sustainability reporting** requiring operational data access
5. **AI/ML center of excellence** for customer and operational analytics

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a revenue management analyst needs access to a new route's passenger data."
- "How do you manage different levels of PNR access - full details for customer service vs. aggregated for marketing?"
- "How do you handle GDPR for your EU passengers while enabling analytics?"
- "What's your process for providing data access during irregular operations?"
- "How do you protect safety data while enabling safety analytics?"

### Mid Stage (Evaluation)
- Requests technical deep dive on Snowflake and Databricks integration
- Asks about PII masking and anonymization for analytics
- Wants to understand partner data segregation capabilities
- Introduces Legal/Privacy and Revenue Management stakeholders
- Asks about airline industry references

### Late Stage (Decision)
- Proposes specific POC scope (e.g., customer analytics or revenue management)
- Discusses implementation timeline aligned with peak travel seasons
- Asks for airline references (ideally similar size carrier)
- Wants executive briefing for C-suite
- Requests DOT/GDPR compliance documentation

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): AD groups + ServiceNow + manual compliance tracking
2. **Native platform features**: Snowflake RBAC, dynamic data masking
3. **Informatica**: Already deployed for data quality; sometimes expected to handle access governance
4. **Build in-house**: Custom policy engine on top of platforms
5. **Competitors**: Privacera, BigID

### Why Informatica Can't Solve This
- Informatica provides excellent data quality, integration, and cataloging
- **However**: Informatica does not directly provision or enforce access in Snowflake or Databricks
- Data quality policies don't translate to access control policies
- No real-time policy enforcement at query time
- Can't dynamically mask passenger data based on user role
- Catalog metadata doesn't equal access enforcement
- **Customer Confusion**: "Data governance" marketed broadly but access enforcement requires separate tooling

### Why Change Now?
- DOT or GDPR compliance pressure increasing
- Customer experience transformation blocked by data access complexity
- Partner relationships at risk from audit findings
- Informatica investment not delivering expected access control capabilities
- Operational analytics initiatives stalled by access friction

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Time-to-access**: < 4 hours for standard requests (from 2-3 weeks)
- **Compliance readiness**: Automated GDPR and DOT evidence generation
- **Manual effort**: 70% reduction in access provisioning work
- **Passenger data protection**: Dynamic masking based on role and use case
- **Coverage**: 100% of passenger PII under fine-grained controls

### After 12 Months
- **Regulatory compliance**: Pass DOT and GDPR audits with zero findings
- **Partner confidence**: Pass all partner audits on data handling
- **Self-service**: 65% of access requests automated
- **Operational agility**: IROPS data access in minutes, not hours
- **Cross-platform consistency**: 100% policy sync between Snowflake and Databricks
- **Safety data protection**: Demonstrable controls for legally protected data

## Questions This Persona Asks

### Discovery Phase
- "Walk me through what happens when a revenue analyst needs access to international route data."
- "How do you manage different levels of passenger data access across departments?"
- "How do you handle GDPR right-to-erasure requests when data is spread across systems?"
- "What's your process for enabling data access during irregular operations or weather events?"
- "How do you protect safety data while still enabling safety analytics?"
- "How do you handle partner airline data with different access requirements?"

### Evaluation Phase
- "Who else in the airline industry is using this?"
- "How do you handle dynamic data masking for different use cases of the same data?"
- "Can this integrate with our existing Informatica environment?"
- "What does the implementation timeline look like? We can't disrupt peak travel seasons."
- "How do you handle EU data residency requirements for GDPR?"

### Decision Phase
- "Can we pilot with customer analytics before expanding to operations?"
- "What are the total costs including implementation?"
- "What DOT and GDPR compliance documentation can you provide?"
- "Can you provide 2-3 airline references?"
- "How do you handle the different access needs during IROPS situations?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding passenger data complexity and operational needs:
- "Tell me about how you handle data access provisioning today, particularly for passenger data."
- "How many AD groups do you have? How has that grown with analytics initiatives?"
- "Walk me through how you manage different levels of PNR access - full details vs. aggregated."
- "How do you handle GDPR for EU passengers while enabling marketing analytics?"
- "What's your biggest challenge when it comes to data access during irregular operations?"

**Key Discovery Goal**: Uncover the passenger data complexity and the operational agility challenges.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar airline] solved this with attribute-based access control..."
- "Let me show you what dynamic data masking looks like for passenger data..."
- "Revenue management gets pricing-relevant data without full PII automatically..."
- "GDPR compliance becomes demonstrable with complete access audit trails..."
- "IROPS data access can be provisioned in minutes with pre-defined policies..."

### Close (Next Steps)
Move toward pilot or evaluation:
- "Would it make sense to do a 60-day POC with your customer analytics team?"
- "I'd like to bring our GDPR compliance specialist to talk with your privacy team."
- "Can I show this to your revenue management leadership?"
- "What would a successful pilot look like ahead of your peak travel season?"

## Key Talking Points (Product Positioning)

### Passenger Data Protection
- Dynamic masking based on role and use case
- Full PII for customer service; aggregated for analytics
- GDPR-compliant access controls with consent enforcement
- Partner data segregation automated by policy

### Regulatory Compliance
- Automated audit trail for DOT and GDPR
- Privacy impact assessment evidence generation
- Right-to-access and right-to-erasure response support
- Complete visibility into passenger data access

### Operational Agility
- Pre-defined policies for IROPS scenarios
- Rapid access provisioning during disruptions
- Station operations get local data access automatically
- Seasonal operations changes handled efficiently

### Airline-Specific Use Cases
- Revenue management: Pricing data without passenger PII
- Customer service: Full PNR for assigned interactions only
- Marketing: Consent-based customer data for EU passengers
- Loyalty: Member data with partner segregation
- Safety: Protected data with demonstrable access controls
- Operations: Real-time operational data with appropriate boundaries

## Red Flags (Deal Breakers)

1. **No regulatory pressure**: Without DOT/GDPR findings, may lack urgency
2. **Very small carrier**: Regional carriers may not have complexity to justify investment
3. **Recently invested in Informatica for "governance"**: May need education on catalog vs. enforcement
4. **Major reservation system migration**: May need to wait for stability
5. **No cloud analytics adoption**: If all data is in legacy systems, may not be ready
6. **Union complications**: Employee data access changes may require labor negotiations

## Notes for AEs

- **Lead with passenger data complexity** - "350+ AD groups across departments and regions"
- **Address the Informatica gap** - Many airlines think their catalog handles access enforcement
- **Use GDPR pressure** - EU regulators are increasingly active on airline data
- **Emphasize operational agility** - IROPS scenarios resonate strongly
- **Use airline-specific language**: PNR, IROPS, DCS, GDS, yield management, APIS, ASAP
- **Bring privacy expertise early** - Legal/Privacy involvement is critical
- **Provide airline references** - Peer validation essential in this industry
- **Understand their peak seasons** - Don't implement during summer or holidays
- **Revenue management angle** - This team has significant data access pain

**Key Insight**: Airlines face unique pressure from the combination of DOT regulations, GDPR requirements, operational 24/7 needs, and partner data complexity. The AD group model that worked for departmental access can't scale to the dynamic needs of modern airline analytics.

## Sample Value Proposition

"We help major airlines eliminate the unsustainable proliferation of AD groups while ensuring passenger data stays secure and compliant with DOT and GDPR requirements. Instead of managing 350+ AD groups that grow exponentially with every new route, partner, or use case, our platform provides attribute-based access control that works across Snowflake and Databricks. This means revenue management gets pricing-relevant data without full passenger PII, customer service sees only their assigned interactions, and your GDPR compliance becomes demonstrable with complete audit trails. Airlines like [Reference Customer] have reduced their access provisioning time from weeks to hours while enabling customer analytics initiatives that were previously blocked by data access complexity."

**Alternative Short Version:**
"We solve the passenger data access problem for airlines. Instead of 350+ AD groups across departments and partners, you define attribute-based policies that dynamically filter and mask passenger data based on role and use case. Revenue analysts get what they need without PII, GDPR compliance is automatic, and irregular operations don't create data access bottlenecks."

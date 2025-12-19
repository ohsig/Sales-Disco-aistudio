# ICP Profile: VP of Enterprise Data - Automotive OEM

## Overview
This profile represents a VP of Enterprise Data at a major automotive OEM (Original Equipment Manufacturer) managing Databricks for IoT/ML workloads and Snowflake for enterprise BI. They are responsible for enabling data access for engineers, data scientists, and business analysts working with connected vehicle data, manufacturing data, and customer information while maintaining compliance with global privacy regulations (GDPR, CCPA, China PIPL) and protecting sensitive vehicle telemetry and intellectual property.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while enabling innovation in connected vehicles and manufacturing analytics.**

## Company Context

### Industry
- Global Automotive OEM (Top 20 worldwide)
- Revenue: $50B - $200B+
- Vehicles in market: 5-50 million connected vehicles
- Global operations: Manufacturing, R&D, and sales across North America, Europe, and Asia
- Transitioning to software-defined vehicles and mobility services

### Data Environment
- **Primary Platforms**: Databricks (IoT/ML for connected vehicles) and Snowflake (enterprise BI and analytics)
- **Cloud Provider**: Multi-cloud (AWS, Azure, GCP) with regional deployments
- **Data Volume**: Exabyte-scale vehicle telemetry; petabyte-scale enterprise data
- **Sensitive Data Types**:
  - Connected Vehicle Data: GPS location, driving behavior, vehicle diagnostics, trip history
  - Customer PII: Names, addresses, payment information, driver profiles
  - Manufacturing Data: Quality data, supplier information, process IP
  - R&D Data: Design files, test data, autonomous driving algorithms
  - Dealer Data: Sales, service records, customer interactions
  - Financial Data: Pricing, margins, incentive programs
  - Employee Data: HR records, engineering talent information

### Compliance Requirements
- **GDPR**: For European customers and operations
- **CCPA/CPRA**: California consumer privacy rights
- **China PIPL**: Personal Information Protection Law for Chinese market
- **Other Regional Privacy**: Brazil LGPD, various Asian regulations
- **Vehicle Safety Regulations**: NHTSA, EU vehicle safety standards
- **SOX**: Financial reporting controls
- **Supplier Data Protection**: Contractual obligations with suppliers
- **Internal IP Protection**: Trade secrets and competitive intelligence

## Current Pain Points

### 1. Connected Vehicle Data Privacy and Regional Compliance
**Primary Pain**: Vehicle data is highly sensitive and subject to different regulations in each market

**Current Situation**:
- Connected vehicles generate terabytes of data daily per vehicle
- Data includes precise location, driving behavior, and vehicle health
- EU, US, and China have different privacy requirements for vehicle data
- No automated way to enforce regional data boundaries
- US engineers accessing EU customer vehicle data without proper controls
- China requires data localization that complicates global analytics

**The Problem - Regional Data Complexity**:
- Started with ~60 AD groups for broad functional access
- Now have **350+ AD groups** across regions, functions, and data types
- Every combination of region, function, and data sensitivity requires new groups
- Examples of the proliferation:
  - `AUTO_Engineering_ConnectedVehicle_US_Location`
  - `AUTO_Engineering_ConnectedVehicle_EU_GDPR_NoLocation`
  - `AUTO_Engineering_ConnectedVehicle_China_LocalOnly`
  - `AUTO_DataScience_DrivingBehavior_Anonymized`
  - `AUTO_DataScience_DrivingBehavior_FullPII_Research`
  - `AUTO_Manufacturing_Quality_PlantLevel`
  - `AUTO_Manufacturing_Supplier_Confidential`
  - `AUTO_Dealer_CustomerData_Regional`
  - And hundreds more variations...

**Why This Happens**:
- No way to dynamically filter data based on user region and data residency
- Can't say "show this engineer only vehicle data from markets they support"
- Must create new group for each region × function × sensitivity combination
- Regional data localization (especially China) requires separate infrastructure
- Customer consent varies by region and affects data usability
- Connected vehicle data has unique sensitivity (location = surveillance potential)

**Business Impact**:
- Data platform team spending **50+ hours/week** managing regional access
- Global analytics initiatives blocked by regional data complexity
- GDPR violation risk from improper cross-border data access
- China data localization creating parallel infrastructure
- Connected vehicle features delayed by data governance uncertainty
- Privacy advocates and regulators scrutinizing vehicle data practices

### 2. Vehicle Location and Behavior Data Sensitivity
**Primary Pain**: Connected vehicle location data creates unique privacy and safety concerns

**Current State**:
- Location data reveals where customers live, work, travel
- Driving behavior data can affect insurance, employment, legal matters
- Some use cases need location (navigation, emergency services)
- Other use cases (product development) shouldn't see location
- Aggregated location patterns can still identify individuals
- Data breach of location data would be catastrophic reputationally

**Business Impact**:
- Privacy advocacy scrutiny of vehicle tracking
- Regulatory attention on vehicle data practices
- Customer trust erosion affecting vehicle sales
- Risk of class action lawsuits
- Difficulty enabling legitimate analytics use cases
- Insurance and third-party data sharing concerns

### 3. Multi-Regional Privacy Compliance
**Primary Pain**: GDPR, CCPA, China PIPL, and other regulations create complex access requirements

**Current State**:
- EU customers have GDPR rights (consent, erasure, portability)
- California customers have CCPA rights
- China requires data localization and specific consent
- Each region has different rules for vehicle data specifically
- No automated enforcement of regional data boundaries
- Cross-regional analytics difficult to enable compliantly

**Business Impact**:
- GDPR violation risk (up to 4% of global revenue)
- China market access risk from PIPL non-compliance
- Legal blocking cross-regional data analysis
- Difficulty launching global connected vehicle features
- Compliance complexity slowing product development

### 4. Supplier and Partner Data Protection
**Primary Pain**: Supply chain data sharing requires protection of supplier IP and pricing

**Current State**:
- Suppliers share confidential pricing, capacity, and quality data
- Supplier data must not leak to competitors or other suppliers
- Joint development projects require controlled data sharing
- Dealer data needs protection from other dealers and OEM misuse
- No automated enforcement of partner data boundaries
- NDAs and contracts difficult to enforce technically

**Business Impact**:
- Supplier relationship risk from data mishandling
- Competitive intelligence leakage concerns
- Joint development projects delayed by governance concerns
- Dealer trust erosion from data concerns
- Contractual liability from data protection failures

### 5. Inadequate Audit and Monitoring
**Primary Pain**: Can't answer "who accessed what vehicle data and when?" across global operations

**Current State**:
- No centralized audit log across Databricks and Snowflake
- Regional deployments have separate audit capabilities
- Can't detect anomalous access patterns (employee snooping on vehicle location)
- Difficult to respond to privacy subject access requests
- Privacy investigations require manual log correlation
- Can't demonstrate compliance to regional regulators

**Business Impact**:
- Privacy request response times exceed regulatory deadlines
- Can't prove GDPR compliance to EU DPAs
- Vehicle data breach investigations would be severely hampered
- Regulatory fines from inability to demonstrate compliance
- Customer trust damage from data handling concerns

## Technical Environment

### Current Data Stack
- **Cloud Provider**: Multi-cloud (AWS, Azure, GCP) with regional deployments
  - North America: AWS (primary)
  - Europe: Azure (for GDPR compliance)
  - China: Local cloud provider (Alibaba, Tencent) or on-premises
- **Data Lakehouse**: Databricks Premium/Enterprise
  - Unity Catalog enabled (or in progress)
  - 300+ active data scientists and engineers
  - Connected vehicle analytics, autonomous driving development, manufacturing optimization
  - Real-time streaming from millions of vehicles
- **Data Warehouse**: Snowflake
  - 100+ databases
  - 500+ schemas
  - 250+ active analysts and business users
  - Enterprise BI, dealer analytics, finance reporting
- **Data Sources**: Vehicle telematics, manufacturing systems, CRM, dealer systems, supplier portals
- **Streaming**: Kafka, Kinesis for vehicle data ingestion
- **Identity Provider**: Azure AD or Okta (global), regional identity systems

### Current Access Control Architecture
```
[Regional Request Process] 
    → [Manager Approval]
    → [Privacy/Legal Review (for sensitive data)]
    → [Regional IT Creates Access]
    → [Separate grants in regional Databricks/Snowflake]
    → [No unified view across regions]
    → [Manual compliance verification]
```

### Key Data Domains Requiring Protection
1. **Connected Vehicle Telemetry**: Location, speed, driving behavior, diagnostics
2. **Customer Master**: PII, contact information, preferences, purchase history
3. **Manufacturing Data**: Quality, process, supplier, plant operations
4. **R&D Data**: Design, test, autonomous driving, competitive intelligence
5. **Dealer Data**: Sales, service, customer interactions
6. **Financial Data**: Pricing, margins, incentives, warranty costs
7. **Supplier Data**: Pricing, capacity, quality metrics, confidential terms

## Stakeholder Map

### Primary Buyer
- **Title**: VP of Enterprise Data, Chief Data Officer, VP of Connected Services, or VP of Digital
- **Reports to**: CIO, CTO, or Chief Digital Officer
- **Budget**: $1M - $5M for data governance initiatives
- **Priorities**: Enable connected vehicle innovation, ensure global privacy compliance, protect IP

### Key Influencers
1. **Chief Privacy Officer / VP of Privacy**
   - Cares about: GDPR, CCPA, China PIPL compliance, customer trust
   - Must satisfy: Regional regulators, privacy advocates
   
2. **VP of Connected Services / Chief Digital Officer**
   - Cares about: Connected vehicle features, customer experience, new revenue streams
   - Must satisfy: Product timelines, customer satisfaction
   
3. **VP of Manufacturing / Chief Operating Officer**
   - Cares about: Manufacturing analytics, quality, supplier management
   - Must satisfy: Production targets, quality metrics
   
4. **CISO / VP of Information Security**
   - Cares about: Data protection, breach prevention, IP security
   - Must satisfy: Security auditors, board

5. **VP of R&D / Chief Technology Officer**
   - Cares about: Engineering productivity, autonomous driving development, innovation speed
   - Must satisfy: Technology roadmap, competitive position

6. **Regional Leaders (Europe, China, Americas)**
   - Cares about: Regional compliance, local business needs
   - Must satisfy: Regional regulators, local customers

### Decision Process
- **Timeline**: 6-12 months (global automotive deals are complex)
- **Approval Path**: VP → CIO/CDO → Regional sign-off → CFO (budget) → Procurement
- **Key Milestones**: Technical evaluation, privacy/legal review, regional approvals, pilot, contract
- **Complexity**: Must satisfy multiple regional stakeholders

## Buying Triggers

### Immediate Triggers (Act Now)
1. **GDPR enforcement action** or complaint from EU DPA
2. **China PIPL investigation** or compliance deadline
3. **Data breach** involving vehicle or customer data
4. **Privacy advocacy campaign** targeting vehicle tracking
5. **Regulatory inquiry** about connected vehicle data practices

### Near-Term Triggers (Next 6 Months)
1. **New connected vehicle feature launch** requiring data governance
2. **China market expansion** with PIPL compliance needs
3. **Software-defined vehicle platform** deployment
4. **Over-the-air update** infrastructure requiring data controls
5. **Insurance/third-party data partnership** requiring governance

### Strategic Triggers (12+ Months)
1. **Autonomous driving development** requiring massive data access
2. **Mobility-as-a-service** business model requiring new data handling
3. **Vehicle subscription model** with different data requirements
4. **Global data platform consolidation** initiative
5. **Sustainability/ESG reporting** requiring new data access patterns

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through how an engineer in the US gets access to connected vehicle data from European customers."
- "How do you handle vehicle location data - who can see it and under what conditions?"
- "What's your approach to China data localization for connected vehicle data?"
- "How do you ensure supplier confidential data doesn't leak across your organization?"
- "What did your last privacy audit find about vehicle data access controls?"

### Mid Stage (Evaluation)
- Requests technical deep dive on multi-cloud and regional deployment
- Asks about dynamic data masking for location data
- Wants to understand China PIPL-specific capabilities
- Introduces regional privacy and legal teams
- Asks about automotive industry references

### Late Stage (Decision)
- Proposes specific pilot scope (e.g., connected vehicle analytics in one region)
- Discusses multi-regional rollout approach
- Asks for automotive OEM references
- Wants privacy team sign-off on approach
- Requests compliance mapping documentation

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Regional access management, legal reviews
2. **Native platform features**: Unity Catalog, Snowflake RBAC
3. **Build in-house**: Custom data governance layer (common in auto)
4. **Competitors**: Privacera, BigID, specialty automotive solutions

### Why Change Now?
- Connected vehicle data volume exceeding governance capacity
- China PIPL creating compliance urgency
- Privacy advocates increasing scrutiny of vehicle tracking
- Software-defined vehicle initiatives requiring data enablement
- Global analytics blocked by regional compliance concerns

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Regional compliance**: GDPR and CCPA violations eliminated
- **Location data protection**: Automated masking/filtering based on use case
- **Time-to-access**: < 1 day for appropriate regional data (from weeks)
- **Audit capability**: Complete access logs for privacy requests
- **Coverage**: 100% of connected vehicle data under fine-grained controls

### After 12 Months
- **Global reach**: Privacy-compliant analytics across all major regions
- **China compliance**: PIPL requirements satisfied with local deployment
- **Innovation velocity**: Connected vehicle features launch 40% faster
- **Self-service**: 60% of access requests automated
- **Supplier trust**: Zero supplier data incidents
- **Customer trust**: Privacy as competitive differentiator

## Questions This Persona Asks

### Discovery Phase
- "How do US engineers get access to EU connected vehicle data today?"
- "How do you handle vehicle location data access?"
- "What's your approach to China data localization?"
- "How do you protect supplier confidential data?"
- "What did your last privacy audit find?"

### Evaluation Phase
- "Who else in automotive is using this?"
- "How do you handle multi-cloud and regional deployments?"
- "Can you show me location data masking in action?"
- "How does this work with China PIPL requirements?"
- "What's the integration with Databricks Unity Catalog?"

### Decision Phase
- "Can we pilot with connected vehicle analytics in Europe?"
- "What's the implementation approach for multi-regional rollout?"
- "How do you handle our China deployment requirements?"
- "What automotive references can you provide?"
- "How does pricing work across regions?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding their connected vehicle data challenge:
- "Tell me about how you manage access to connected vehicle data across regions. How does a US engineer get access to EU vehicle data?"
- "How do you handle vehicle location data - it's uniquely sensitive. Who can see it and under what conditions?"
- "What's your approach to China? PIPL requirements and data localization must be challenging."
- "How do you protect supplier data from being accessed inappropriately?"

**Key Discovery Goal**: Uncover the multi-regional complexity and connected vehicle data sensitivity.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar automotive company] solved this with attribute-based access..."
- "Vehicle location automatically masked unless specific use case requires it..."
- "Regional data boundaries enforced automatically based on user location and purpose..."
- "China deployment satisfies PIPL with local policy enforcement..."
- "Supplier data automatically restricted to authorized programs..."

### Close (Next Steps)
Move toward pilot:
- "Would it make sense to pilot with your EU connected vehicle analytics team?"
- "I'd like to bring our automotive privacy specialist to discuss regional requirements."
- "What's your timeline for China PIPL compliance?"
- "Can I show this to your regional privacy teams for their input?"

## Key Talking Points (Product Positioning)

### Connected Vehicle Data Protection
- Location data masked by default, revealed only for authorized use cases
- Driving behavior data aggregated for analytics, detailed for safety investigations
- Customer consent status integrated into access decisions
- Audit trail for all vehicle data access

### Global Privacy Compliance
- GDPR, CCPA, PIPL enforced automatically based on data origin
- Regional data boundaries enforced by policy
- Cross-regional analytics enabled with appropriate controls
- Privacy request fulfillment supported by complete audit trail

### Supplier and Partner Protection
- Supplier confidential data restricted to authorized programs
- Dealer data protected from other dealers and inappropriate OEM access
- Joint development data sharing with appropriate boundaries
- Contractual obligations enforced technically

### Automotive-Specific Use Cases
- Engineering: Vehicle diagnostics without customer location
- Data Science: Anonymized driving patterns for product development
- Manufacturing: Supplier data restricted to relevant programs
- Dealers: Customer data only for assigned dealer
- Safety: Full access for recall and safety investigations only

## Red Flags (Deal Breakers)

1. **No connected vehicle program**: Traditional OEM without data needs
2. **Single region only**: If only operating in one market, complexity lower
3. **Databricks or Snowflake only**: May prefer native tools
4. **No privacy pressure**: If not feeling regulatory heat, may not be urgent
5. **Recently implemented competitor**: May need to wait
6. **Extreme conservatism**: Some OEMs very slow to adopt new technology

## Notes for AEs

- **Lead with connected vehicle data** - This is their strategic priority
- **Vehicle location is uniquely sensitive** - Everyone understands this
- **China PIPL creates urgency** - New law with significant penalties
- **Reference other automotive** - OEMs look to peers
- **Speak their language**: Telematics, OTA, V2X, ADAS, software-defined vehicle
- **Multi-regional complexity** - They need unified governance across regions
- **Supplier relationships matter** - Data governance affects supply chain trust
- **Long sales cycles** - 6-12 months is normal for global automotive
- **Multiple stakeholders** - Need regional privacy, legal, and technical buy-in
- **Pilot in one region first** - Don't try to boil the ocean

**Key Insight**: Automotive OEMs are sitting on massive amounts of sensitive vehicle data that they're afraid to use. The combination of location data sensitivity, multi-regional privacy laws, and connected vehicle growth creates compelling urgency for governance that enables innovation while ensuring compliance.

## Sample Value Proposition

"We help automotive OEMs unlock the value of connected vehicle data while ensuring compliance with GDPR, CCPA, China PIPL, and other regional privacy regulations. Instead of managing 350+ AD groups across regions and functions, our platform provides attribute-based access control that automatically enforces regional data boundaries, masks location data based on use case, and protects supplier confidential information. This means your engineers can access vehicle data for product development without privacy risk, global analytics becomes possible with appropriate controls, and China PIPL compliance is built into your data platform. OEMs like [Reference Customer] have launched connected vehicle features 40% faster while achieving full GDPR compliance and eliminating cross-regional data incidents."

**Alternative Short Version:**
"We solve the connected vehicle data governance problem for automotive OEMs. Instead of regional silos and manual privacy reviews, you define attribute-based policies that automatically enforce GDPR, CCPA, and PIPL requirements. Engineers get access to vehicle data without seeing customer locations, global analytics becomes possible, and your connected vehicle roadmap accelerates instead of stalling on privacy concerns."

# ICP Profile: VP of Data Science - Media & Streaming Company

## Overview
This profile represents a VP of Data Science at a major media and streaming company managing primarily Databricks with Snowflake for BI workloads. They are responsible for enabling data access for data scientists, ML engineers, and analysts building personalization, recommendation, and content analytics systems while maintaining compliance with COPPA (children's data), GDPR, CCPA, and content licensing restrictions.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while enabling rapid experimentation and model development.**

## Company Context

### Industry
- Major Media & Entertainment / Streaming Company
- Services: Streaming video, music, gaming, or digital content
- 50-200+ million subscribers globally
- Multiple content libraries with different licensing agreements
- Direct-to-consumer and/or ad-supported business models

### Data Environment
- **Primary Platforms**: Databricks (primary for ML/recommendations) and Snowflake (for BI and analytics)
- **Cloud Provider**: AWS, GCP, or Azure (often multi-cloud)
- **Data Volume**: Petabyte to exabyte scale; billions of events daily
- **Sensitive Data Types**:
  - Subscriber PII: Names, emails, addresses, payment information
  - Children's data: Profiles for kids' content (COPPA-protected)
  - Viewing/listening behavior: Content consumption history, preferences
  - Location data: IP-derived or device-based location
  - Device data: Device IDs, app usage, household composition
  - Payment data: Billing information, payment methods
  - Content metadata: Rights windows, territorial restrictions
  - Ad targeting data: Interest profiles, demographic inferences

### Compliance Requirements
- **COPPA**: Children's Online Privacy Protection Act for kids' profiles
- **GDPR**: For European subscribers
- **CCPA/CPRA**: California consumer privacy rights
- **Content Licensing Agreements**: Geographic and temporal restrictions on data use
- **Ad Privacy Regulations**: GDPR consent, state privacy laws for ad targeting
- **SOX**: If publicly traded
- **PCI DSS**: For payment processing

## Current Pain Points

### 1. Combinatorial Explosion of Access Groups for ML/Analytics
**Primary Pain**: The group-based access model can't keep up with the pace of data science experimentation

**Current Situation**:
- Data scientists need rapid access to experiment with different data
- Current model requires new groups for each combination of data type and use case
- ML feature engineering requires broad data access for exploration
- Production models need restricted access for specific features
- Different teams (recommendations, search, ads, content) have different needs
- A/B testing and experimentation creates constant access pattern changes

**The Problem - Combinatorial Explosion**:
- Started with ~40 AD groups for broad roles (Data Science, Analytics, Engineering, etc.)
- Now have **250+ AD groups** and growing
- Every combination of team, data type, and geographic restriction requires new groups
- Examples of the proliferation:
  - `MEDIA_DataScience_Recommendations_UserBehavior`
  - `MEDIA_DataScience_Recommendations_ChildrenData_COPPA`
  - `MEDIA_DataScience_Search_ContentMetadata_Global`
  - `MEDIA_DataScience_Ads_UserProfiles_NonGDPR`
  - `MEDIA_DataScience_Ads_UserProfiles_GDPR_Consent`
  - `MEDIA_Analytics_ContentPerformance_US_Only`
  - `MEDIA_Analytics_ContentPerformance_LATAM_Rights`
  - `MEDIA_MLEngineering_Features_Anonymized`
  - And hundreds more variations...

**Why This Happens**:
- No way to dynamically filter data based on user context (team, project, geography)
- Can't say "give this data scientist access to user behavior but mask PII"
- Must create new group for each unique access pattern
- Children's data requires complete separation (COPPA)
- Content licensing restricts data by territory
- GDPR requires consent-based filtering for EU users
- Ad targeting data has different rules than content recommendations

**Business Impact**:
- Data scientists wait **1-2 weeks** for access to new data sets
- Model development timelines extended by access delays
- Data scientists create local copies to avoid access bureaucracy
- COPPA violations risk FTC enforcement
- Content licensing compliance uncertain
- Lost competitive advantage from slower innovation

### 2. Children's Data (COPPA) Compliance Risk
**Primary Pain**: COPPA requires strict separation of children's data that current model can't guarantee

**Current State**:
- Kids' profiles must be completely separate from adult data
- Can't use children's data for advertising or profiling
- Parental consent requirements for data collection
- No automated enforcement of children's data restrictions
- Risk of commingling children's data with adult analytics
- FTC actively enforcing COPPA with significant penalties

**Business Impact**:
- FTC enforcement risk (fines up to $50K+ per violation)
- Reputational damage from children's privacy violations
- Parent trust erosion affecting family subscription retention
- Difficulty launching kids' features due to compliance concerns
- Legal team blocks initiatives involving children's data

### 3. Content Licensing and Geographic Restrictions
**Primary Pain**: Content deals create complex data access requirements by territory

**Current State**:
- Content licensing varies by geography (US rights ≠ global rights)
- Some content data can only be analyzed in specific territories
- Viewership data may have restrictions on cross-territorial analysis
- Competitive content intelligence has contractual restrictions
- No automated enforcement of content-related data restrictions
- Risk of violating studio/label agreements

**Business Impact**:
- Content partner relationship risk from data misuse
- Difficulty doing global content analytics
- Legal review required for each cross-territorial analysis
- Delays in content acquisition negotiations
- Uncertainty about what analysis is permitted

### 4. GDPR and Global Privacy Compliance
**Primary Pain**: Different privacy rules for EU vs. US vs. other regions create access complexity

**Current State**:
- EU subscribers have GDPR rights (consent, erasure, portability)
- California subscribers have CCPA rights
- Consent status determines what data can be used for personalization
- No automated enforcement of consent-based access
- US data scientists may access EU data without proper controls
- Ad targeting data has strictest consent requirements

**Business Impact**:
- GDPR violation risk (up to 4% of global revenue)
- Privacy complaints from EU data protection authorities
- Difficulty enabling global analytics teams
- Consent management complexity
- Legal blocking cross-regional data analysis

### 5. Inadequate Audit and Monitoring
**Primary Pain**: Can't answer "who used what subscriber data for what purpose?"

**Current State**:
- No centralized audit log across Databricks and Snowflake
- Can't track which models used which subscriber data
- Difficult to respond to privacy subject access requests
- ML model lineage unclear for compliance purposes
- Can't detect inappropriate access to children's data
- Access reviews are manual and incomplete

**Business Impact**:
- Privacy request response times exceed regulatory deadlines
- Can't demonstrate COPPA compliance to FTC
- Model audit for bias and compliance is manual
- Data science teams can't prove data governance
- Regulatory investigations are resource-intensive

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (common), GCP, or Azure; often multi-cloud
- **Data Lakehouse**: Databricks Premium/Enterprise
  - Unity Catalog enabled
  - 300+ active data scientists and ML engineers
  - Recommendation systems, search, personalization, content analytics
  - Real-time and batch ML pipelines
- **Data Warehouse**: Snowflake
  - 80+ databases
  - 400+ schemas
  - 200+ active analysts and business users
  - BI dashboards, content performance, finance reporting
- **Data Sources**: Streaming apps, web, CDN logs, content systems, billing, ad servers
- **ML Infrastructure**: MLflow, Kubeflow, or internal ML platform
- **Feature Store**: Feast, Tecton, or Databricks Feature Store
- **Identity Provider**: Okta or Azure AD

### Current Access Control Architecture
```
[JIRA/ServiceNow Request] 
    → [Manager Approval]
    → [Privacy/Legal Review (for sensitive data)]
    → [Data Platform Team Creates Group (if new pattern)]
    → [Group syncs to Databricks Unity Catalog]
    → [Separate grants in Snowflake]
    → [Feature Store access managed separately]
```

### Key Data Domains Requiring Protection
1. **Subscriber Master**: PII, account information, household data
2. **Children's Profiles**: Kids' accounts and behavior (COPPA)
3. **Viewing/Listening Behavior**: Content consumption, preferences
4. **ML Features**: Derived features and embeddings
5. **Content Metadata**: Rights, licensing, territorial restrictions
6. **Ad Targeting**: Interest profiles, segments, consent status
7. **Payment Data**: Billing, payment methods, revenue

## Stakeholder Map

### Primary Buyer
- **Title**: VP of Data Science, VP of Data Engineering, Chief Data Officer, or Head of ML Platform
- **Reports to**: CTO, Chief Product Officer, or CEO
- **Budget**: $500K - $2M for data governance initiatives
- **Priorities**: Accelerate ML innovation, reduce compliance risk, enable global teams

### Key Influencers
1. **Chief Privacy Officer / General Counsel**
   - Cares about: COPPA, GDPR, content licensing compliance
   - Must satisfy: FTC, EU DPAs, content partners
   
2. **VP of Product (Recommendations/Personalization)**
   - Cares about: Model performance, time-to-production, experimentation velocity
   - Must satisfy: Engagement metrics, subscriber retention
   
3. **VP of Content / Chief Content Officer**
   - Cares about: Content performance analytics, licensing compliance
   - Must satisfy: Studio/label partners, content acquisition ROI
   
4. **VP of Advertising** (if ad-supported)
   - Cares about: Ad targeting effectiveness, consent compliance
   - Must satisfy: Advertisers, privacy regulations

5. **CISO / VP of Security**
   - Cares about: Data protection, access controls, breach prevention
   - Must satisfy: Security auditors, board

### Decision Process
- **Timeline**: 3-6 months (faster than traditional enterprise)
- **Approval Path**: VP Data Science → CTO/CPO → Legal/Privacy sign-off → Procurement
- **Key Milestones**: Technical evaluation, privacy review, pilot, contract
- **Culture**: Move fast, prove value quickly, iterate

## Buying Triggers

### Immediate Triggers (Act Now)
1. **FTC inquiry or COPPA enforcement action**
2. **GDPR complaint or investigation** from EU DPA
3. **Content partner audit** finding data misuse
4. **Data breach** involving subscriber data
5. **Privacy advocacy pressure** or media attention

### Near-Term Triggers (Next 3 Months)
1. **New kids' feature launch** requiring COPPA compliance
2. **International expansion** into new privacy jurisdictions
3. **Ad-supported tier launch** with consent requirements
4. **Major content deal** with data restrictions
5. **ML platform modernization** creating governance opportunity

### Strategic Triggers (6+ Months)
1. **Global data science organization** requiring unified governance
2. **AI/ML governance initiative** for responsible AI
3. **Privacy regulation changes** requiring proactive compliance
4. **Competitive pressure** requiring faster ML innovation
5. **IPO preparation** requiring compliance maturity

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a data scientist needs access to user behavior data for a new recommendation experiment."
- "How do you currently handle children's data - keeping it separate from adult analytics?"
- "How do you enforce content licensing restrictions on data access?"
- "What's your process for ensuring EU data scientists only access GDPR-consented data?"
- "How long does it take for a new data scientist to get productive access?"

### Mid Stage (Evaluation)
- Requests technical deep dive on Databricks Unity Catalog integration
- Asks about dynamic data masking for PII
- Wants to understand COPPA-specific policy capabilities
- Introduces Privacy/Legal team
- Asks about ML model lineage and feature governance

### Late Stage (Decision)
- Proposes quick pilot scope (e.g., recommendations team)
- Discusses implementation timeline
- Asks for media/streaming references
- Wants to understand pricing model
- Requests privacy compliance documentation

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Ad-hoc access, spreadsheet tracking
2. **Native platform features**: Unity Catalog, Snowflake RBAC
3. **Build in-house**: Custom governance layer (common in media/tech)
4. **Competitors**: Privacera, specialty data governance tools

### Why Change Now?
- COPPA enforcement increasing
- GDPR complaints from EU regulators
- Content partner concerns about data handling
- ML team growth outpacing governance capacity
- Ad-supported model creating new consent requirements

## Success Metrics (What Good Looks Like)

### After 3 Months
- **Time-to-access**: < 4 hours (from 1-2 weeks)
- **COPPA compliance**: Complete separation of children's data
- **Data scientist productivity**: 30% reduction in time waiting for access
- **Coverage**: 100% of subscriber PII under fine-grained controls

### After 6 Months
- **Privacy compliance**: Zero findings from privacy audits
- **Content licensing**: Automated enforcement of territorial restrictions
- **Self-service**: 70% of access requests automated
- **Cross-platform**: 100% policy sync between Databricks and Snowflake
- **Experimentation velocity**: 40% increase in ML experiments launched
- **Global teams**: EU and US teams working with appropriate data controls

## Questions This Persona Asks

### Discovery Phase
- "How long does it take for a new data scientist to get access to user behavior data?"
- "How do you keep children's data completely separate from adult analytics?"
- "How do you enforce content licensing restrictions on data?"
- "How do you handle GDPR consent - ensuring only consented data is used for personalization?"
- "What's your biggest data governance headache?"

### Evaluation Phase
- "Who else in media/streaming is using this?"
- "How does this integrate with Unity Catalog?"
- "Can you show me what COPPA enforcement looks like?"
- "How does this impact data scientist productivity?"
- "How do you handle feature store governance?"

### Decision Phase
- "Can we do a 4-week pilot with our recommendations team?"
- "What's the implementation timeline?"
- "How does pricing work as we scale data volume?"
- "What documentation do you have for privacy compliance?"
- "Can you provide 3 media/streaming references?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding their ML/data science workflow and compliance pain:
- "Tell me about how data scientists get access to subscriber data today for new experiments."
- "How do you keep children's data completely separate from adult analytics? What happens if someone accidentally queries across both?"
- "How do you handle content licensing restrictions - ensuring data scientists only analyze content they're allowed to?"
- "What's your process for GDPR consent enforcement in analytics?"

**Key Discovery Goal**: Uncover the tension between ML experimentation velocity and compliance requirements.

### Middle (Solution Fit)
Connect pain to capabilities with speed emphasis:
- "Here's how [similar streaming company] solved this with attribute-based access..."
- "Children's data is automatically filtered - data scientists literally can't see it unless explicitly authorized..."
- "Content licensing restrictions enforced dynamically based on territory..."
- "EU user data automatically filtered to consent-approved uses..."
- "Data scientists get faster access because policies handle the compliance..."

### Close (Next Steps)
Move toward fast pilot:
- "Would it make sense to do a 4-week pilot with your recommendations team?"
- "I'd like to connect you with [similar company] who just went through this."
- "Can I show this to your Privacy team to get their buy-in?"
- "What would success look like for a quick proof of value?"

## Key Talking Points (Product Positioning)

### COPPA Compliance Automation
- Complete separation of children's data enforced by policy
- Data scientists can't accidentally access kids' profiles
- Audit trail proving COPPA compliance for FTC
- Enable kids' features without compliance fear

### Content Licensing Enforcement
- Territorial restrictions enforced automatically
- Content-specific data access based on rights windows
- Audit trail for content partner compliance
- Enable global content analytics safely

### ML Experimentation Velocity
- Self-service access with built-in compliance
- PII masking that doesn't slow down data science
- Feature-level governance in feature stores
- Faster time-to-production for models

### Media-Specific Use Cases
- Recommendations: User behavior without PII exposure
- Kids' content: Complete COPPA isolation
- Content analytics: Rights-compliant viewership analysis
- Ad targeting: Consent-based audience access
- Global teams: Regional data with appropriate controls

## Red Flags (Deal Breakers)

1. **No COPPA exposure**: If no kids' content, different compliance profile
2. **Databricks or Snowflake only**: May prefer native tools
3. **Very early stage**: <50 data team members may not need
4. **Strong NIH culture**: "We'll build it ourselves"
5. **Recently implemented competitor**: May need to wait
6. **No privacy function**: May lack governance maturity

## Notes for AEs

- **Lead with ML velocity** - Data scientists hate waiting for access
- **Use COPPA enforcement** - FTC fines get executive attention
- **Speak their language**: Recommendations, feature engineering, experimentation, A/B testing
- **Emphasize developer experience** - They'll reject anything that slows data science
- **Reference similar companies** - Peer validation essential
- **Fast pilot** - 4 weeks, prove value quickly
- **Connect to competitive advantage** - Faster ML = better product
- **Privacy is enabler, not blocker** - Position as accelerating compliant innovation
- **Understand their ML stack** - Unity Catalog, MLflow, feature stores

**Key Insight**: Media/streaming companies face the tension between moving fast on ML/personalization and strict requirements around children's data, content licensing, and global privacy. Traditional governance slows them down; they need governance that enables speed.

## Sample Value Proposition

"We help media and streaming companies accelerate ML experimentation while ensuring children's data stays protected, content licensing is respected, and global privacy requirements are met. Instead of data scientists waiting weeks for access while legal reviews each request, our platform provides attribute-based access control that automatically enforces COPPA, content rights, and GDPR consent requirements. This means your recommendations team can experiment faster, children's data is completely isolated, and content partners have confidence in your data handling. Companies like [Reference Customer] have reduced data scientist time-to-access by 80% while achieving complete COPPA compliance and enabling global analytics teams to work within their regional data boundaries."

**Alternative Short Version:**
"We solve the 'compliance slows down data science' problem. Children's data is automatically isolated for COPPA, content licensing restrictions are enforced by policy, and GDPR consent flows through to data access automatically. Your data scientists get faster access because the compliance is built into the platform, not bolted on through manual reviews."

# ICP Profile: CISO - Defense Contractor

## Overview
This profile represents a Chief Information Security Officer (CISO) at a defense contractor managing Snowflake and/or Databricks platforms for unclassified but controlled data analytics. They are responsible for enabling data access for engineers, analysts, and program managers while maintaining strict compliance with CMMC (Cybersecurity Maturity Model Certification), ITAR/EAR export controls, NIST 800-171, and customer (DoD) data handling requirements.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while meeting the stringent "need to know" requirements of defense contracting.**

## Company Context

### Industry
- Defense Contractor (Prime or Major Subcontractor)
- Contract types: DoD, Intelligence Community, federal civilian
- Revenue: $500M - $50B in defense contracts
- Multiple classified and unclassified programs
- Extensive supply chain with subcontractors requiring data sharing

### Data Environment
- **Primary Platforms**: Snowflake (for unclassified analytics) and/or Databricks (for engineering analytics)
- **Cloud Provider**: AWS GovCloud, Azure Government (FedRAMP High environments)
- **Data Volume**: Terabyte to petabyte scale across programs
- **Sensitive Data Types**:
  - Controlled Unclassified Information (CUI): Technical data, program information
  - ITAR-Controlled Data: Defense articles technical data, munitions list items
  - EAR-Controlled Data: Dual-use technology data
  - Federal Contract Information (FCI): Non-public contract data
  - Proprietary/Trade Secret: Competitive technical information
  - Customer Program Data: DoD/IC program-specific data
  - Supply Chain Data: Subcontractor pricing, performance, technical data
  - Employee Data: Clearance status, citizenship, HR records

### Compliance Requirements
- **CMMC 2.0**: Cybersecurity Maturity Model Certification (Levels 1-3)
- **NIST 800-171**: Protecting CUI in Nonfederal Systems
- **DFARS 252.204-7012**: Safeguarding Covered Defense Information
- **ITAR (22 CFR 120-130)**: International Traffic in Arms Regulations
- **EAR (15 CFR 730-774)**: Export Administration Regulations
- **FAR 52.204-21**: Basic Safeguarding of Covered Contractor Information
- **Customer Security Requirements**: Program-specific security requirements (DD254, etc.)
- **Personnel Security**: Clearance requirements, foreign national restrictions

## Current Pain Points

### 1. Program-Based "Need to Know" Access Control
**Primary Pain**: Defense contracting requires strict "need to know" access that current tools can't enforce

**Current Situation**:
- Each defense program has its own access requirements
- Employees may work on multiple programs but can't "cross-contaminate" data
- "Need to know" is determined by program assignment, not job title
- Foreign national employees (even green card holders) restricted from certain data
- Clearance level doesn't equal data access - still need program assignment
- Subcontractor access must be limited to specific contract scope

**The Problem - Need to Know Complexity**:
- Started with ~50 AD groups for broad functional access
- Now have **350+ AD groups** mapped to programs, clearance levels, and citizenship
- Every new program, contract modification, or subcontractor requires new groups
- Examples of the proliferation:
  - `DEF_Program_ABC_Engineers_Cleared_USCitizen`
  - `DEF_Program_ABC_Analysts_Cleared_USCitizen_ITAR`
  - `DEF_Program_ABC_SubcontractorX_Limited`
  - `DEF_Program_XYZ_Managers_SCICleared`
  - `DEF_Enterprise_Finance_NonProgram`
  - `DEF_Enterprise_HR_ClearanceData`
  - `DEF_ITAR_Registered_Employees`
  - And hundreds more across programs and restrictions...

**Why This Happens**:
- No way to dynamically filter data based on program assignment
- Can't say "show this engineer only their assigned programs' data"
- Must create new group for each program × clearance × citizenship combination
- Subcontractor access multiplies complexity
- Program modifications change access requirements constantly
- Foreign national restrictions require separate access paths

**Business Impact**:
- Security team spending **60+ hours/week** managing program access
- New program starts delayed **3-4 weeks** for access setup
- CMMC assessment findings related to access controls
- DCMA/DCAA audit concerns about data segregation
- Risk of cross-program data contamination
- Subcontractor onboarding takes months
- Competitive disadvantage from slow program execution

### 2. CMMC 2.0 Compliance Pressure
**Primary Pain**: CMMC certification requires demonstrable access controls that current tools can't provide

**Current State**:
- CMMC 2.0 Level 2 requires implementing NIST 800-171 (110 controls)
- Access control family (3.1.x) has specific requirements
- Must demonstrate "least privilege" and "need to know" enforcement
- Audit logging requirements are extensive
- Self-assessment attestation requires defensible evidence
- Third-party assessment (Level 2/3) requires demonstrable controls

**Business Impact**:
- Risk of failing CMMC assessment (can't bid on contracts)
- Contract loss from non-compliance
- Remediation costs from assessment findings
- Leadership time consumed by compliance documentation
- Competitive disadvantage vs. compliant competitors

### 3. ITAR/EAR Export Control Enforcement
**Primary Pain**: Export-controlled technical data requires citizenship/authorization-based access

**Current State**:
- ITAR data can only be accessed by U.S. Persons
- "U.S. Person" definition includes citizens, green card holders, protected persons
- Foreign national employees (even long-term) cannot access ITAR data
- Dual nationals have complex status determination
- EAR controls vary by country and technology
- Technology control plans require documented access controls
- DDTC/BIS violations carry criminal penalties

**Business Impact**:
- Export control violations can result in criminal prosecution
- Debarment from government contracting
- Massive fines ($1M+ per violation)
- Reputational damage affecting all contracts
- Difficulty with international engineering teams
- Delays in hiring foreign national talent

### 4. Subcontractor and Supply Chain Access
**Primary Pain**: Can't safely enable data sharing with supply chain partners

**Current State**:
- Subcontractors need access to program data for their scope
- Must limit subcontractor access to only relevant data
- Supply chain partners have varying security maturity
- Prime is responsible for subcontractor compliance (flow-down)
- No automated enforcement of subcontractor access boundaries
- Data shared with subcontractors must be tracked for audits

**Business Impact**:
- Subcontractor onboarding takes months
- Risk of over-sharing data with supply chain
- Prime liability for subcontractor violations
- Difficulty implementing supply chain security requirements
- Program delays from access setup complexity

### 5. Inadequate Audit and Monitoring
**Primary Pain**: Can't demonstrate "need to know" enforcement to assessors and auditors

**Current State**:
- No centralized audit log across platforms
- Can't show who accessed what program data when
- CMMC/NIST 800-171 audit logging requirements not fully met
- Difficult to investigate potential spillage incidents
- Access reviews are manual and incomplete
- Can't prove export control compliance to DDTC/BIS

**Business Impact**:
- CMMC assessment findings on audit controls
- DCMA/DCAA audit concerns
- Lengthy investigations for potential spillage
- Unable to demonstrate compliance to customers
- Manual compliance documentation consuming security team

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS GovCloud or Azure Government (FedRAMP High)
- **Data Warehouse**: Snowflake (Government edition) or on-premises
  - 50+ databases (program-segregated)
  - 300+ schemas
  - 20,000+ tables
  - 400+ active users
- **Data Lakehouse**: Databricks (if adopted) for engineering analytics
  - 100+ active engineers and data scientists
  - Manufacturing analytics, test data analysis, predictive maintenance
- **Data Sources**: PLM (Windchill, Teamcenter), ERP, MES, test systems, CAD/CAE
- **BI Tools**: Tableau, Power BI
- **Identity Provider**: Active Directory with clearance/citizenship attributes

### Current Access Control Architecture
```
[Program Security Request] 
    → [Program Security Officer Approval]
    → [ITAR/Export Control Review (if applicable)]
    → [Clearance Verification]
    → [Citizenship Verification (for ITAR)]
    → [Security Team Creates/Updates AD Group]
    → [AD Group syncs to Snowflake Role]
    → [Manual grants in each system]
```

### Key Data Domains Requiring Protection
1. **Program Technical Data**: Engineering designs, specifications, test results
2. **Manufacturing Data**: Process data, quality data, supply chain
3. **Proposal Data**: Pricing, technical approaches, competitive intelligence
4. **Financial Data**: Program costs, contract data, subcontractor pricing
5. **Personnel Data**: Clearance status, citizenship, investigations
6. **Customer Data**: DoD/IC program data, deliverables
7. **Subcontractor Data**: Partner technical data, pricing

## Stakeholder Map

### Primary Buyer
- **Title**: CISO, VP of Information Security, or Chief Security Officer
- **Reports to**: CEO, CFO, or General Counsel
- **Budget**: $500K - $3M for security/compliance initiatives
- **Priorities**: CMMC certification, export control compliance, program security, customer confidence

### Key Influencers
1. **General Counsel / Chief Compliance Officer**
   - Cares about: Export control compliance, contract compliance, liability
   - Must satisfy: DDTC, BIS, DoJ, contracting officers
   
2. **VP of Programs / Program Management**
   - Cares about: Program execution, customer satisfaction, competitive win rate
   - Must satisfy: DoD customers, program schedules, margins
   
3. **VP of Engineering / CTO**
   - Cares about: Engineering productivity, data access, innovation
   - Must satisfy: Technical deliverables, engineering team
   
4. **Facility Security Officer (FSO)**
   - Cares about: Personnel security, clearance management, physical security
   - Must satisfy: DCSA, customer security requirements

5. **Export Control Officer**
   - Cares about: ITAR/EAR compliance, technology control plans
   - Must satisfy: DDTC, BIS, self-disclosure requirements

### Decision Process
- **Timeline**: 4-9 months (security purchases move faster than other enterprise)
- **Approval Path**: CISO → CFO/GC → Board (for significant investments)
- **Key Milestones**: Security review, compliance mapping, pilot, contract
- **Drivers**: CMMC timeline, customer requirements, audit findings

## Buying Triggers

### Immediate Triggers (Act Now)
1. **Failed CMMC assessment** or pre-assessment findings
2. **Export control violation** or near-miss incident
3. **Customer audit finding** (DCMA, DCAA, program security)
4. **Data spillage incident** requiring investigation
5. **New contract** with specific data protection requirements

### Near-Term Triggers (Next 6 Months)
1. **CMMC assessment scheduled** (Level 2 or 3)
2. **Major program win** requiring security infrastructure
3. **Customer security requirement** for new access controls
4. **Internal audit findings** on access management
5. **Subcontractor security initiative** requiring better controls

### Strategic Triggers (12+ Months)
1. **Portfolio growth** requiring scalable security
2. **International expansion** with export control complexity
3. **Supply chain security initiative** from DoD
4. **Digital transformation** of engineering and manufacturing
5. **Zero trust architecture** implementation

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when an engineer joins a new program and needs access to that program's data."
- "How do you currently enforce 'need to know' access across your programs?"
- "How do you handle ITAR-controlled data - ensuring only U.S. Persons can access it?"
- "What's your CMMC assessment timeline, and what are your biggest concerns about access controls?"
- "How do you manage subcontractor access to program data?"

### Mid Stage (Evaluation)
- Requests technical deep dive on GovCloud and FedRAMP considerations
- Asks about CMMC/NIST 800-171 control mapping
- Wants to understand ITAR enforcement capabilities
- Introduces FSO and Export Control Officer
- Asks about defense contractor references

### Late Stage (Decision)
- Proposes specific pilot scope (e.g., one program or business unit)
- Discusses CMMC timeline alignment
- Asks for defense contractor references
- Wants security documentation for customer approval
- Requests NIST 800-171 compliance mapping

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): Program-by-program access management
2. **Native platform features**: Snowflake Government RBAC
3. **Build in-house**: Custom access control layer
4. **Competitors**: Varonis, specialty defense GRC tools, Privacera

### Why Change Now?
- CMMC assessment deadline approaching
- Customer requiring improved access controls
- Export control close call creating urgency
- Program growth exceeding governance capacity
- New CUI requirements from DoD

## Success Metrics (What Good Looks Like)

### After 6 Months
- **CMMC readiness**: Access control (3.1.x) controls fully implemented
- **Program access**: < 1 day for new program access (from weeks)
- **ITAR enforcement**: Automated U.S. Person verification for controlled data
- **Audit capability**: Complete access logs for all program data
- **Coverage**: 100% of CUI under fine-grained controls

### After 12 Months
- **CMMC certification**: Pass Level 2/3 assessment
- **Export control**: Zero violations or near-misses
- **Subcontractor access**: Onboarding in days instead of months
- **Customer confidence**: Positive security audits
- **Operational efficiency**: 70% reduction in access management effort
- **Program execution**: Faster program starts from reduced access delays

## Questions This Persona Asks

### Discovery Phase
- "Walk me through what happens when an engineer needs access to a new program."
- "How do you enforce 'need to know' across your programs?"
- "How do you handle ITAR data access - ensuring citizenship compliance?"
- "What's your CMMC assessment timeline?"
- "How do you manage subcontractor access to program data?"
- "What did your last customer security audit find?"

### Evaluation Phase
- "Who else in defense is using this?"
- "Do you have FedRAMP authorization?"
- "How do you map to NIST 800-171 access control requirements?"
- "How does this handle ITAR/EAR enforcement?"
- "Can this integrate with our existing AD clearance attributes?"

### Decision Phase
- "Can we pilot with one program or business unit?"
- "What's the total cost including implementation?"
- "How quickly can we implement before our CMMC assessment?"
- "What certifications do you have (FedRAMP, etc.)?"
- "Can you provide 3 defense contractor references?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding their program security and CMMC posture:
- "Tell me about how you manage access across your programs today. How do you enforce 'need to know'?"
- "What's your CMMC assessment timeline, and what are your biggest concerns about access controls?"
- "How do you enforce ITAR restrictions - ensuring only U.S. Persons access controlled data?"
- "How do you handle subcontractor access to program data?"

**Key Discovery Goal**: Uncover the program-based access complexity and CMMC compliance pressure.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar contractor] solved this with attribute-based access..."
- "Need to know enforced automatically based on program assignment..."
- "ITAR access automatically restricted to U.S. Persons..."
- "Complete audit trail maps directly to NIST 800-171 requirements..."
- "Subcontractor access limited to their contract scope automatically..."

### Close (Next Steps)
Move toward pilot aligned with CMMC timeline:
- "Would it make sense to pilot with one program before your CMMC assessment?"
- "I'd like to bring our defense compliance team to discuss NIST 800-171 mapping."
- "What's your assessment timeline, and can we align implementation to support it?"
- "Can I show this to your Export Control Officer for their input on ITAR enforcement?"

## Key Talking Points (Product Positioning)

### CMMC/NIST 800-171 Compliance
- Direct mapping to access control family (3.1.x)
- Audit logging supporting AU controls
- Least privilege enforcement demonstrable to assessors
- Documentation for assessment evidence

### Program-Based "Need to Know" Enforcement
- Automatic filtering based on program assignment
- Cross-program data segregation enforced by policy
- Clearance + citizenship + program = access decision
- Audit trail proving need to know enforcement

### ITAR/EAR Export Control
- U.S. Person verification integrated into access decisions
- Citizenship and authorization status as policy attributes
- Complete audit trail for export compliance
- Technology control plan enforcement

### Defense-Specific Use Cases
- Engineers: Access only to assigned programs
- Program managers: Cross-program visibility with appropriate restrictions
- Subcontractors: Limited to contract scope automatically
- Foreign nationals: Excluded from ITAR data by policy
- Finance: Program cost data without technical data

## Red Flags (Deal Breakers)

1. **No CMMC pressure**: If already certified or not pursuing defense work
2. **Classified environment only**: If no unclassified analytics need
3. **Very small contractor**: <$50M may not have budget
4. **No cloud adoption**: If fully on-premises and resistant
5. **Recently implemented competitor**: May need to wait
6. **Customer dictating specific solution**: Sometimes DoD mandates specific tools

## Notes for AEs

- **Lead with CMMC** - Assessment deadline creates urgency
- **"Need to know" resonates** - This is their daily challenge
- **ITAR violations terrify them** - Criminal penalties get attention
- **Reference other contractors** - Peer validation essential in defense
- **Speak their language**: CUI, ITAR, DFARS, CMMC, 800-171, spillage, FSO
- **Understand assessment timeline** - Align implementation to support certification
- **GovCloud is assumed** - They expect FedRAMP High environment
- **Subcontractor angle** - Supply chain security is growing concern
- **Customer audit pressure** - DCMA/DCAA findings create urgency
- **Security sells differently** - CISO is both buyer and user

**Key Insight**: Defense contractors face existential risk from CMMC compliance requirements. Without certification, they can't bid on DoD contracts. The combination of CMMC deadlines, export control liability, and program security requirements creates compelling urgency for automated access controls. Manual processes can't scale and can't demonstrate compliance to assessors.

## Sample Value Proposition

"We help defense contractors implement 'need to know' access controls that satisfy CMMC requirements and protect ITAR-controlled data across Snowflake and Databricks. Instead of managing 350+ AD groups that grow with every new program and subcontractor, our platform provides attribute-based access control that automatically enforces program assignment, clearance level, and citizenship requirements. This means engineers get immediate access to their programs, ITAR data is automatically restricted to U.S. Persons, and your CMMC assessor sees demonstrable NIST 800-171 compliance. Contractors like [Reference Customer] passed their CMMC Level 2 assessment with zero access control findings while reducing program access setup time from weeks to hours."

**Alternative Short Version:**
"We solve the 'need to know' problem for defense contractors. Instead of hundreds of AD groups across programs, you define attribute-based policies that automatically enforce program assignment, clearance, and citizenship requirements. Engineers get faster access to their programs, ITAR compliance is automatic, and your CMMC assessor sees the evidence they need."

## Pilot / POC Recommendations

### Ideal Pilot Scope
- **Business Unit**: One program or engineering group
- **Users**: 30-50 engineers and analysts
- **Data Scope**: Program technical data, manufacturing data, or test data
- **Duration**: 45-60 days (aligned with CMMC timeline if applicable)
- **Success Criteria**:
  - Reduce program access setup time from weeks to <1 day
  - Demonstrate ITAR enforcement (U.S. Person verification)
  - Generate NIST 800-171 compliant audit logs
  - Achieve >4/5 user satisfaction rating
  - Zero data spillage incidents
  - Pass internal security review

### Pilot Approach
1. **Week 1-2**: Discovery, requirements, NIST 800-171 mapping
2. **Week 2-3**: Integration with AD, clearance systems, GovCloud environment
3. **Week 3-4**: Policy development for pilot program
4. **Week 4-5**: Testing with pilot users
5. **Week 5-6**: Production pilot, metrics collection
6. **Week 6-8**: Validation, CMMC evidence preparation, expansion planning

### Expansion Path
After successful pilot, expand to:
1. All programs in pilot business unit
2. Subcontractor access for pilot programs
3. Additional business units
4. Enterprise-wide rollout
5. Supply chain partner enablement

## CMMC Control Mapping (Access Control Family)

| NIST 800-171 Control | Requirement | How Immuta Addresses |
|---------------------|-------------|---------------------|
| 3.1.1 | Limit system access to authorized users | Attribute-based policies enforce authorization |
| 3.1.2 | Limit system access to authorized transactions/functions | Fine-grained access to specific data based on role |
| 3.1.3 | Control flow of CUI | Policies prevent unauthorized data movement |
| 3.1.5 | Employ least privilege | Dynamic policies enforce minimum necessary access |
| 3.1.6 | Use non-privileged accounts for non-security functions | Role-based access separates admin from user access |
| 3.1.7 | Prevent non-privileged users from executing privileged functions | Policy enforcement prevents unauthorized actions |
| 3.1.22 | Control CUI posted publicly | Policies prevent unauthorized external sharing |

## Export Control Compliance Features

### ITAR Enforcement
- **Citizenship Attribute**: U.S. Person status verified before access
- **Foreign National Blocking**: Automatic denial for non-U.S. Persons
- **Dual National Handling**: Complex status determination supported
- **Technology Control Plans**: Policy enforcement per TCP requirements
- **Audit Trail**: Complete log of ITAR data access for DDTC

### EAR Enforcement
- **Country-Based Restrictions**: Access based on destination country rules
- **License Exception Tracking**: Support for license exception compliance
- **Deemed Export Control**: Prevent access by foreign nationals in U.S.
- **End-Use Restrictions**: Policies based on intended use

## Competitive Positioning vs. DIY/Manual

| Capability | Manual Process | Immuta Solution |
|-----------|---------------|-----------------|
| New program access setup | 2-4 weeks | < 1 day |
| ITAR citizenship verification | Manual check each time | Automatic policy enforcement |
| Access review for CMMC | Weeks of spreadsheet work | Automated reports |
| Subcontractor onboarding | Months | Days |
| Audit log for assessors | Scattered across systems | Centralized, compliant |
| Cross-program segregation | AD groups per combination | Policy-based automatic |
| CMMC evidence collection | Manual documentation | System-generated evidence |

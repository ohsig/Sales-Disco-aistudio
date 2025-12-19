# ICP Profile: Director of Data Governance - Large University

## Overview
This profile represents a Director of Data Governance (or equivalent role in Institutional Research, IT, or Data Analytics) at a large research university managing Snowflake and/or Databricks platforms. They are responsible for enabling data access for faculty researchers, institutional analysts, and administrative staff while maintaining compliance with FERPA (student records), HIPAA (research data), and export control regulations.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while enabling research collaboration and institutional analytics.**

## Company Context

### Industry
- Large Research University (R1 or R2 Carnegie classification)
- Student population: 25,000-70,000 students
- Research expenditures: $500M - $3B annually
- Multiple schools/colleges with decentralized governance
- Hospital/medical school component (for academic medical centers)

### Data Environment
- **Primary Platforms**: Snowflake (enterprise data warehouse) and/or Databricks (for research analytics)
- **Cloud Provider**: AWS, Azure, or Google Cloud (varies; often multi-cloud)
- **Data Volume**: Petabyte-scale across administrative and research data
- **Sensitive Data Types**:
  - Student Education Records (FERPA): Grades, enrollment, financial aid, disciplinary
  - Research Data (various): Clinical trial data, human subjects research, survey responses
  - Health Data (HIPAA): For universities with medical schools/hospitals
  - Employee Data: HR records, payroll, benefits, performance
  - Financial Data: Grants, budgets, procurement, donations
  - Export-Controlled Data (ITAR/EAR): Certain research data with international restrictions
  - Genetic/Genomic Data: Research datasets with special protections

### Compliance Requirements
- **FERPA**: Family Educational Rights and Privacy Act for student records
- **HIPAA**: For medical schools, hospitals, and health-related research
- **IRB Requirements**: Institutional Review Board protocols for human subjects research
- **Export Controls (ITAR/EAR)**: International Traffic in Arms Regulations, Export Administration Regulations
- **FISMA**: For federally funded research with government data
- **NIH Data Sharing Policy**: Requirements for NIH-funded research
- **PCI DSS**: For payment processing (tuition, donations)
- **State Privacy Laws**: Additional state-specific requirements

## Current Pain Points

### 1. Decentralized Governance Across Schools and Departments
**Primary Pain**: Each school/college operates independently with no unified data governance model

**Current Situation**:
- University has 15-25 schools/colleges, each with own IT and data practices
- Central IT provides infrastructure but limited governance authority
- No unified approach to data access management
- Same data (student records, HR) accessed differently by each school
- Faculty researchers create own data silos
- Cross-institutional research collaborations extremely difficult to enable

**The Problem - Federated Chaos**:
- Started with per-system access (Banner, PeopleSoft, etc.)
- Now have **300+ AD groups** across central IT and school-level systems
- No visibility into who has access to what across the institution
- Examples of the proliferation:
  - `UNIV_CentralIT_StudentRecords_Registrar`
  - `UNIV_Engineering_StudentRecords_Advisors`
  - `UNIV_Business_StudentRecords_CareerServices`
  - `UNIV_Research_ClinicalTrial_StudyXYZ`
  - `UNIV_MedSchool_PHI_Researchers_IRB_Approved`
  - `UNIV_ExportControl_ITAR_Cleared`
  - And hundreds more across schools and departments...

**Business Impact**:
- Central administration can't answer "who has access to student data?"
- FERPA compliance is uncertain across schools
- Research collaborations delayed by access complexities
- Accreditation reviews raise data governance concerns
- Duplication of effort across schools
- OCR (Office for Civil Rights) complaints difficult to investigate

### 2. FERPA Compliance Across Decentralized Environment
**Primary Pain**: Student records accessed by hundreds of staff across dozens of systems without unified controls

**Current State**:
- FERPA requires limiting access to student education records
- "Legitimate educational interest" standard is subjective
- Different schools interpret FERPA differently
- No automated enforcement of FERPA access restrictions
- Directory information exceptions poorly managed
- Student consent for record release manually tracked

**Business Impact**:
- OCR complaint investigations consume months of effort
- Risk of FERPA enforcement and loss of federal funding
- Student trust erosion from perceived privacy violations
- Difficulty implementing "educational interest" standard
- Accreditation concerns about data governance

### 3. Research Data Governance Complexity
**Primary Pain**: Can't manage research data access at the pace research requires

**Current State**:
- Each IRB-approved study has specific data access requirements
- Faculty PIs control research data but lack governance tools
- External research collaborators need controlled access
- Data sharing agreements with other universities and sponsors
- Export-controlled research has special requirements
- NIH data sharing policy creating new compliance obligations

**Business Impact**:
- Research proposals delayed by data governance uncertainty
- Loss of research funding due to compliance concerns
- Difficulty attracting research partnerships
- Faculty frustration with "bureaucratic" data governance
- Risk of export control violations with severe penalties
- NIH funding at risk without compliant data sharing

### 4. Limited Central IT Authority and Resources
**Primary Pain**: Central IT has responsibility without authority or adequate staffing

**Current State**:
- Central IT mandated to ensure compliance but can't enforce
- Schools have autonomy to choose own systems and practices
- Limited budget for enterprise data governance
- Competing with schools for technical talent
- Faculty resistance to "top-down" governance
- Reliance on manual processes and goodwill

**Business Impact**:
- Governance initiatives met with resistance
- Can't implement institution-wide policies
- Key person dependencies create risk
- Technical debt accumulating
- Compliance posture uncertain

### 5. Export Control and International Research Complexity
**Primary Pain**: International research collaborations create export control risk

**Current State**:
- Certain research data (aerospace, defense, emerging tech) is export-controlled
- International students and faculty may be "foreign persons" under ITAR/EAR
- No automated way to enforce export control restrictions
- Sponsors (DOD, DOE) have specific data handling requirements
- Violations carry severe criminal and civil penalties
- Research security increasingly scrutinized by federal government

**Business Impact**:
- Export control violations can result in criminal charges
- Loss of eligibility for federal research funding
- Reputational damage from compliance failures
- Difficulty with international research partnerships
- Faculty hesitant to engage in controlled research

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS, Azure, or GCP (varies by institution)
- **Data Warehouse**: Snowflake or legacy on-premises (Oracle, SQL Server)
  - 20+ databases across administrative functions
  - 150+ schemas
  - 15,000+ tables
  - 400+ active users across central IT and schools
- **Data Lakehouse**: Databricks (if adopted) or school-specific solutions
  - 100+ faculty researchers and data scientists
  - Research analytics, institutional research, enrollment modeling
- **Administrative Systems**: Banner, PeopleSoft, Workday, Slate (admissions)
- **Research Systems**: REDCap, i2b2, various lab systems
- **BI Tools**: Tableau, Power BI, or institutional-specific
- **Identity Provider**: Azure AD, Okta, or Shibboleth (federated)

### Current Access Control Architecture
```
[Decentralized Request Processes] 
    → [School/Dept IT Approval (varies)]
    → [Central IT Approval (sometimes)]
    → [IRB Approval (for research)]
    → [Export Control Review (if applicable)]
    → [Manual Grant in System-Specific Way]
    → [No Unified View Across Institution]
```

### Key Data Domains Requiring Protection
1. **Student Records (FERPA)**: Enrollment, grades, financial aid, disciplinary
2. **Research Data (IRB)**: Human subjects data, clinical trials
3. **Health Data (HIPAA)**: Medical school, student health, research
4. **Employee Data**: HR, payroll, benefits
5. **Financial Data**: Grants, budgets, donor information
6. **Export-Controlled**: ITAR/EAR covered research data
7. **Admissions Data**: Applications, recruitment, yield data

## Stakeholder Map

### Primary Buyer
- **Title**: Director of Data Governance, CIO, Associate Provost for Institutional Research, or VP for IT
- **Reports to**: Provost, CFO, or President's Office
- **Budget**: $200K - $1M for data governance initiatives
- **Priorities**: Enable research, ensure compliance, improve institutional analytics, reduce risk

### Key Influencers
1. **General Counsel / Chief Compliance Officer**
   - Cares about: FERPA, export controls, research compliance, litigation risk
   - Must satisfy: Federal regulators, accreditors, board
   
2. **VP for Research / Provost**
   - Cares about: Research productivity, funding, faculty satisfaction
   - Must satisfy: Faculty, sponsors, rankings
   
3. **School Deans and Associate Deans**
   - Cares about: School autonomy, faculty needs, operational efficiency
   - Must satisfy: Faculty, students, school-specific requirements
   
4. **CISO / Chief Privacy Officer**
   - Cares about: Data protection, compliance, breach prevention
   - Must satisfy: Auditors, regulators, administration

5. **IRB Director**
   - Cares about: Human subjects protection, research compliance
   - Must satisfy: Federal research regulations, participants

### Decision Process
- **Timeline**: 6-18 months (academic procurement is slow, often tied to fiscal year)
- **Approval Path**: Director → CIO/Provost → Cabinet/Budget → Procurement
- **Key Milestones**: Requirements, stakeholder buy-in, RFP (sometimes), pilot, contract
- **Procurement**: Often requires competitive process; may use consortium contracts

## Buying Triggers

### Immediate Triggers (Act Now)
1. **OCR FERPA investigation** or complaint
2. **Export control violation or near-miss**
3. **Data breach** involving student or research data
4. **Accreditation review** with data governance findings
5. **Major federal audit** (NIH, NSF, DOD) with compliance concerns

### Near-Term Triggers (Next 6 Months)
1. **NIH data sharing policy compliance** deadline
2. **New research initiative** requiring data governance
3. **ERP modernization** (Banner to Workday, etc.)
4. **Institutional analytics initiative** from Provost/President
5. **Export control program** enhancement requirement

### Strategic Triggers (12+ Months)
1. **Research security initiative** from federal sponsors
2. **Cross-institutional research consortium** formation
3. **Data governance strategic plan** adoption
4. **Privacy regulation changes** requiring compliance
5. **Competitive pressure** from peer institutions

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through what happens when a faculty member needs access to student data for a research project."
- "How do you currently manage FERPA compliance across your schools and departments?"
- "How do you handle export-controlled research data - who can access it and how is that enforced?"
- "What's your process for setting up data access for an IRB-approved study?"
- "How do you handle external research collaborators who need access to your data?"

### Mid Stage (Evaluation)
- Requests technical deep dive on integration with existing systems
- Asks about FERPA and IRB-specific capabilities
- Wants to understand export control enforcement
- Introduces General Counsel and Research Compliance
- Asks about higher education references and consortium contracts

### Late Stage (Decision)
- Proposes specific pilot scope (e.g., one school or research center)
- Discusses procurement process and fiscal year timing
- Asks for higher education references
- Wants security documentation for institutional review
- Requests demonstration for faculty stakeholders

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): School-by-school access management
2. **Native platform features**: Snowflake RBAC, Unity Catalog
3. **Build in-house**: Custom development (common in higher ed)
4. **Competitors**: Limited competition in higher ed governance space

### Why Change Now?
- OCR investigation or accreditation findings
- NIH data sharing policy deadline
- Export control concerns from research security
- New research initiative requiring governance
- ERP modernization creating opportunity

## Success Metrics (What Good Looks Like)

### After 6 Months
- **FERPA visibility**: Complete view of who has access to student records
- **Research setup time**: < 1 week for new IRB-approved study access (from months)
- **Manual effort**: 40% reduction in access provisioning work
- **Export control**: Automated enforcement for controlled data
- **Pilot success**: One school or research center on unified governance

### After 12 Months
- **Institution-wide**: 3+ schools on unified governance model
- **Compliance posture**: Clean OCR response capability
- **Research collaboration**: External access provisioning in days
- **Self-service**: 50% of access requests automated
- **NIH compliance**: Data sharing requirements met
- **Faculty satisfaction**: Improved research support experience

## Questions This Persona Asks

### Discovery Phase
- "What happens when a faculty member needs access to student data for research?"
- "How do you manage FERPA compliance across your schools?"
- "How do you handle export-controlled research data?"
- "What's your process for IRB-approved study data access?"
- "How do you enable external research collaborators?"

### Evaluation Phase
- "Who else in higher education is using this?"
- "How does this integrate with our existing systems (Banner, Workday)?"
- "How do you handle the decentralized nature of universities?"
- "Are you on any consortium purchasing contracts?"
- "How do you handle faculty who resist governance?"

### Decision Phase
- "Can we start with a pilot in one school or research center?"
- "What's the total cost including implementation?"
- "How does this work with our fiscal year and procurement process?"
- "What references can you provide from similar institutions?"
- "How do you support institutions with limited IT staff?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding the decentralized challenge:
- "Tell me about how data governance works across your schools today. Who's responsible for FERPA compliance?"
- "Walk me through what happens when a faculty member needs student data for an IRB-approved research project."
- "How do you handle export-controlled research data - who can access it and how do you enforce that?"
- "What's your biggest data governance challenge right now?"

**Key Discovery Goal**: Uncover the federated governance problem and research enablement needs.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar university] solved this with attribute-based access..."
- "FERPA restrictions automatically enforced based on role and educational interest..."
- "Research data access tied to IRB approval status..."
- "Export controls enforced by citizenship and clearance attributes..."
- "Schools maintain autonomy while central IT has visibility..."

### Close (Next Steps)
Move toward pilot:
- "Would it make sense to do a pilot with your School of Engineering or a research center?"
- "I'd like to bring our higher ed compliance team to discuss FERPA and export controls."
- "What's your fiscal year timeline for procurement?"
- "Can I show this to your research compliance team?"

## Key Talking Points (Product Positioning)

### Federated Governance for Decentralized Institutions
- Schools maintain operational autonomy
- Central IT gains visibility and compliance assurance
- Unified policy model with school-specific customization
- Reduce duplication of effort across schools

### FERPA Compliance Automation
- "Legitimate educational interest" enforced by policy
- Complete visibility into student record access
- Audit trail for OCR investigations
- Directory information exceptions properly managed

### Research Data Governance
- IRB-defined access boundaries enforced automatically
- External collaborator access with appropriate controls
- Export control restrictions based on user attributes
- NIH data sharing requirements supported

### Higher Ed-Specific Use Cases
- Faculty: Research data access tied to IRB approval
- Advisors: Student records for assigned students only
- External collaborators: Controlled research data sharing
- Institutional Research: De-identified analytics
- Export-controlled: Citizenship and clearance-based access

## Red Flags (Deal Breakers)

1. **No compliance pressure**: Without OCR concerns or audit findings, may not be urgent
2. **Very small institution**: <10,000 students may not justify investment
3. **No central IT authority**: If schools are completely autonomous, no buyer
4. **No research program**: Teaching-focused institutions have different needs
5. **Major ERP migration underway**: May need to wait for stability
6. **No budget authority**: Academic institutions have complex budgeting

## Notes for AEs

- **Lead with research enablement** - Faculty care about research, not governance
- **Understand academic culture** - Governance is a dirty word; frame as enablement
- **FERPA and IRB resonance** - Compliance concerns get attention
- **Decentralized reality** - Central IT can't mandate; need school buy-in
- **Long sales cycles** - 6-18 months is normal; tied to fiscal years
- **Consortium contracts** - Internet2, EDUCAUSE, state systems help procurement
- **Pilot with one school** - Don't try to boil the ocean
- **Export control is hot topic** - Research security increasingly important
- **Reference peer institutions** - Academic institutions look to peers
- **NIH data sharing deadline** - Creates urgency for research data governance

**Key Insight**: Universities face unique challenges from decentralized governance, faculty autonomy, and the combination of administrative compliance (FERPA) with research compliance (IRB, export controls). They need governance that enables research while ensuring compliance, not governance that creates bureaucratic barriers.

## Sample Value Proposition

"We help research universities enable data access for faculty and administrators while ensuring FERPA, IRB, and export control compliance across decentralized schools and departments. Instead of manual processes that delay research and create compliance uncertainty, our platform provides attribute-based access control that schools can adopt while central IT maintains visibility. This means faculty get faster access to research data, advisors automatically see only their students' records, export-controlled data is protected by clearance status, and your OCR response capability is dramatically improved. Universities like [Reference Institution] have reduced research data access setup time by 70% while achieving institution-wide FERPA visibility for the first time."

**Alternative Short Version:**
"We solve the federated data governance problem for universities. Schools maintain autonomy while central IT gains compliance visibility. Faculty get faster research data access because IRB and export control compliance is built into the platform. Your FERPA posture improves without creating bureaucratic barriers to research."

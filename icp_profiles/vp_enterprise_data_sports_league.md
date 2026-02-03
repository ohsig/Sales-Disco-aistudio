# ICP Profile: VP of Enterprise Data - Major National Sports League or Team Ownership Group

## Overview
This profile represents a VP of Enterprise Data at a major professional sports league (NFL, NBA, MLB, NHL, MLS) or large multi-team ownership group managing Databricks as their primary platform with Snowflake for business intelligence. They are responsible for enabling data access for team operations, player personnel, sponsorship/partnerships, ticketing, and media teams while maintaining competitive balance protections, player data privacy (CBA requirements), and sponsor confidentiality across highly competitive environments.

## Core Need
**Ensure the right people get access to the right data, and when they do get access, they can only see what they are authorized for - down to the row, column, and cell level - while maintaining competitive integrity and protecting highly sensitive player and business data.**

## Company Context

### Industry
- Major Professional Sports League or Multi-Team Ownership Group
- $500M - $15B in annual revenue (league) or $500M - $3B (ownership group)
- 15-32 teams (league) or 3-10 teams (ownership group)
- Thousands of players, coaches, scouts, and front office personnel
- Millions of fans, season ticket holders, and digital users
- Extensive media rights, sponsorship, and partnership relationships

### Data Environment
- **Primary Platforms**: Databricks (primary for advanced analytics, ML) and Snowflake (business intelligence, ticketing)
- **Cloud Provider**: AWS (common) or Azure
- **Data Volume**: Terabyte to petabyte scale with real-time game data and fan engagement
- **Sensitive Data Types**:
  - Player Data: Performance metrics, medical/injury, contracts, scouting evaluations
  - Team Competitive Data: Game plans, analytics, draft strategies
  - Fan/Ticket Data: Purchase history, preferences, demographics
  - Sponsorship Data: Deal terms, activation metrics, confidential valuations
  - Media Data: Ratings, viewership, digital engagement
  - Gambling/Integrity Data: Betting patterns, integrity monitoring
  - Financial Data: Team valuations, revenue sharing, salary cap

### Compliance Requirements
- **CBA (Collective Bargaining Agreement)**: Player data rights and protections
- **League Constitution/Bylaws**: Competitive balance and information sharing rules
- **State Gambling Regulations**: Data integrity for legal sports betting
- **CCPA/State Privacy**: Fan data privacy requirements
- **GDPR**: For international operations and fans
- **HIPAA-adjacent**: Medical data handling (not technically HIPAA but treated similarly)
- **Children's Privacy (COPPA)**: For youth engagement programs

## Current Pain Points

### 1. Competitive Balance and Team Data Separation
**Primary Pain**: League-wide analytics must maintain strict separation of team competitive data

**Current Situation**:
- League office needs enterprise visibility for league-wide analytics
- Individual teams' competitive data (draft boards, game plans, scouting) must be strictly separated
- Multi-team ownership groups face additional scrutiny on data separation
- Analytics shared for league purposes can't advantage any team
- Media and broadcast data must not reveal competitive intelligence
- Gambling/integrity data requires special handling

**The Problem - Combinatorial Explosion**:
- Started with ~40 AD groups for league functions and teams
- Now have **180+ AD groups** and growing
- Every combination of team, department, data type, and sensitivity level requires groups
- Examples of the proliferation:
  - `LEAGUE_TeamA_Football_Scouting_Restricted`
  - `LEAGUE_TeamA_Football_Analytics_Internal`
  - `LEAGUE_TeamB_PlayerPersonnel_DraftBoard`
  - `LEAGUE_Central_LeagueAnalytics_Aggregated`
  - `LEAGUE_Central_Officiating_AllTeams_Restricted`
  - `LEAGUE_Media_Broadcast_PublicStats_Only`
  - `LEAGUE_Integrity_BettingPatterns_Restricted`
  - `LEAGUE_Sponsorship_TeamA_DealTerms_Confidential`
  - And many more across teams and departments...

**Why This Happens**:
- No way to dynamically filter data based on team affiliation
- Can't say "show this scout only data from their team's evaluations"
- League analytics requires access to all teams but with aggregation/anonymization
- Multi-team ownership creates additional conflict-of-interest concerns
- Gambling integrity monitoring requires special access paths
- Competitive data separation is existential to league integrity

**Business Impact**:
- League IT spending **35+ hours/week** on access management
- New team employees wait **2-3 weeks** for appropriate access
- **Competitive integrity concerns** from inadequate data separation
- Multi-team ownership scrutinized for potential data sharing
- League-wide analytics initiatives blocked by data access complexity
- Gambling integrity data handling creating regulatory concern
- Fan analytics underutilized due to team/league data boundaries

### 2. Player Data Rights (CBA Compliance)
**Primary Pain**: Collective bargaining agreements specify player data rights that are difficult to enforce technically

**Current State**:
- CBA specifies what player data teams can collect and share
- Medical data has enhanced protections
- Player tracking data (wearables) has negotiated restrictions
- Contract and salary data has specific access rules
- Players have data rights including access and portability
- No automated enforcement of CBA data provisions

**Business Impact**:
- Grievance risk from player data mishandling
- CBA negotiation leverage affected by data handling practices
- Player association scrutiny of data practices
- Difficulty demonstrating compliance to NFLPA/NBPA/MLBPA
- Medical data handling creating liability exposure

### 3. Multi-Team Ownership Compliance
**Primary Pain**: Ownership groups with multiple teams face enhanced scrutiny on data separation

**Current State**:
- Several ownership groups own teams in multiple leagues or same league
- League rules prohibit sharing competitive information between owned teams
- Financial and business data may be shared; competitive data cannot
- Shared services (ticketing, analytics) create data mingling risks
- No technical enforcement of multi-team ownership data boundaries
- League investigators may audit data handling

**Business Impact**:
- League investigation risk for data sharing violations
- Forced divestiture risk for compliance failures
- Difficulty realizing synergies from multi-team ownership
- Excessive manual controls limiting shared services efficiency
- Reputation risk from appearance of impropriety

### 4. Sponsorship and Partnership Confidentiality
**Primary Pain**: Sponsor deal terms are highly confidential between teams and sponsors

**Current State**:
- Sponsorship valuations and terms are closely guarded
- Teams can't see other teams' sponsor deals
- League needs aggregate sponsorship data for revenue sharing
- Sponsor activation data reveals competitive advantages
- Media rights data has similar confidentiality concerns
- No systematic protection of sponsor deal information

**Business Impact**:
- Sponsor trust erosion from data exposure concerns
- Negotiation leverage compromised by potential data leaks
- Difficulty enabling league-wide sponsorship analytics
- Internal team competition for sponsors complicated by data access
- Media partner concerns about confidential terms

### 5. Gambling Integrity and Data Governance
**Primary Pain**: Legal sports betting creates new data governance requirements

**Current State**:
- Official league data distributed to sportsbooks
- Integrity monitoring requires access to betting patterns
- Player performance data takes on new sensitivity
- Potential for insider trading with advance information
- Regulatory scrutiny of data handling for betting integrity
- No comprehensive framework for gambling-related data governance

**Business Impact**:
- Regulatory exposure in multiple states
- Integrity scandal risk from data mishandling
- Sportsbook partner concerns about data security
- Player concerns about data use in betting contexts
- League reputation risk from betting-related incidents

## Technical Environment

### Current Data Stack
- **Cloud Provider**: AWS (common) or Azure
- **Data Lakehouse**: Databricks Enterprise
  - Unity Catalog adoption in progress
  - 100+ analysts and data scientists across teams/league
  - Player performance analytics, fan engagement, revenue optimization
- **Data Warehouse**: Snowflake Enterprise Edition
  - 30+ databases (often team-specific)
  - 200+ schemas
  - 10,000+ tables
  - 250+ active users
- **Sports Systems**: Player tracking (Second Spectrum, Hawk-Eye), ticketing (Ticketmaster), CRM
- **Data Sources**: Game statistics, player tracking, ticketing, digital, broadcast
- **BI Tools**: Tableau, Power BI
- **Data Catalog**: None or basic documentation
- **Identity Provider**: Azure AD or Okta

### Current Access Control Architecture
```
[Request via Email/Ticket]
    → [Team/Department Head Approval]
    → [League Compliance Review (if cross-team)]
    → [IT Creates AD Group (if new pattern)]
    → [AD Group syncs to Databricks/Snowflake]
    → [Manual tracking for compliance]
    → [Periodic audit by league integrity]
```

### Key Data Domains Requiring Protection
1. **Player Performance Data**: Statistics, tracking, scouting evaluations
2. **Player Personnel Data**: Contracts, medical, personal information
3. **Team Competitive Data**: Analytics, game plans, draft strategies
4. **Fan/Ticket Data**: Purchase history, preferences, demographics
5. **Sponsorship Data**: Deal terms, valuations, activation
6. **Media Data**: Ratings, rights terms, digital engagement
7. **Integrity Data**: Betting patterns, monitoring alerts

## Stakeholder Map

### Primary Buyer
- **Title**: VP of Enterprise Data, Chief Data Officer, or VP of Technology
- **Reports to**: Commissioner/CEO (league) or Team President (ownership group)
- **Budget**: $300K - $1.5M for data governance initiatives
- **Priorities**: Enable analytics innovation, protect competitive integrity, ensure compliance

### Key Influencers
1. **General Counsel / Chief Legal Officer**
   - Cares about: CBA compliance, competitive integrity, liability
   - Must satisfy: Player associations, league governance, regulators
   
2. **VP/SVP of Football/Basketball Operations** (per team)
   - Cares about: Competitive advantage, player analytics, scouting
   - Must satisfy: Winning, draft success, player development
   
3. **Chief Revenue Officer / VP of Partnerships**
   - Cares about: Sponsorship analytics, fan engagement, revenue growth
   - Must satisfy: Sponsors, revenue targets
   
4. **VP of Integrity / Security**
   - Cares about: Gambling compliance, data security, competitive balance
   - Must satisfy: Gaming regulators, league rules, law enforcement

5. **Commissioner's Office / League Governance** (for leagues)
   - Cares about: Competitive balance, league reputation, owner compliance
   - Must satisfy: Owners, players association, fans, media

### Decision Process
- **Timeline**: 4-8 months (varies by governance structure)
- **Approval Path**: VP → Executive committee → Finance → Board/Commissioner (for league-wide)
- **Key Milestones**: Technical evaluation, legal review, compliance assessment, pilot
- **Special Considerations**: May require owner approval or board vote for significant initiatives

## Buying Triggers

### Immediate Triggers (Act Now)
1. **Competitive integrity incident** or investigation
2. **Player/union grievance** about data handling
3. **Multi-team ownership scrutiny** from league
4. **Gambling-related inquiry** from regulators
5. **Sponsor complaint** about data confidentiality

### Near-Term Triggers (Next 6 Months)
1. **League-wide analytics initiative** blocked by data access complexity
2. **New CBA negotiation** with data provisions
3. **Gambling expansion** to new states with new requirements
4. **Multi-team acquisition** requiring data governance framework
5. **Fan data platform** modernization project

### Strategic Triggers (12+ Months)
1. **Next-gen analytics** initiative requiring comprehensive data access
2. **Media rights negotiation** requiring viewership data governance
3. **International expansion** with new data requirements
4. **Web3/NFT initiatives** with new data considerations
5. **Player tracking technology** expansion with data rights implications

## Conversation Starters by Stage

### Early Stage (Discovery)
- "Walk me through how you ensure Team A's scouting evaluations stay separate from Team B's data."
- "How do you handle data access when an ownership group owns multiple teams?"
- "What's your approach to player data rights under the CBA?"
- "How do you manage sponsor deal confidentiality across the league?"
- "How has legalized sports betting changed your data governance requirements?"

### Mid Stage (Evaluation)
- Requests technical deep dive on team data separation
- Asks about CBA compliance enforcement capabilities
- Wants to understand multi-team ownership controls
- Introduces General Counsel and VP of Integrity
- Asks about sports industry references

### Late Stage (Decision)
- Proposes specific POC scope (e.g., one team or one data domain)
- Discusses governance approval requirements
- Asks for sports/entertainment references
- Wants executive briefing for leadership
- Requests compliance documentation for CBA and gambling regulations

## Competitive Landscape

### Current State / Alternatives
1. **Manual processes** (status quo): AD groups + manual compliance verification
2. **Native platform features**: Unity Catalog, Snowflake RBAC
3. **Build in-house**: Custom team-based access controls
4. **Competitors**: Privacera, BigID (limited sports experience)

### Why Build In-House Is Challenging
- Sports data governance has unique requirements (competitive balance)
- Multi-team ownership creates conflict scenarios
- CBA compliance requires specialized knowledge
- Gambling integrity is evolving rapidly
- Limited IT resources relative to enterprise scale
- **Key Challenge**: Sports-specific requirements that enterprise tools don't address natively

### Why Change Now?
- Competitive integrity incident creating urgency
- Multi-team ownership scrutiny increasing
- Gambling expansion requiring better data governance
- CBA negotiations highlighting data issues
- Fan/sponsor analytics initiatives blocked by access complexity

## Success Metrics (What Good Looks Like)

### After 6 Months
- **Team separation**: Automated enforcement of competitive data boundaries
- **CBA compliance**: Player data access per bargaining agreement
- **Manual effort**: 60% reduction in access provisioning work
- **Integrity readiness**: Gambling data governance demonstrable to regulators
- **Coverage**: 100% of player and team competitive data under controls

### After 12 Months
- **Competitive integrity**: Pass league audits with zero data separation findings
- **Multi-team compliance**: Ownership groups demonstrably compliant
- **League analytics**: Enterprise insights enabled with team data protection
- **Sponsor confidence**: Deal confidentiality technically enforced
- **Self-service**: 55% of access requests automated
- **Player trust**: CBA data compliance demonstrable to players association

## Questions This Persona Asks

### Discovery Phase
- "How do you ensure Team A's scouting data stays separate from Team B?"
- "What happens when an ownership group acquires another team?"
- "How do you handle player data rights under the CBA?"
- "How do you protect sponsor deal terms from being visible across teams?"
- "What's your approach to gambling integrity data governance?"
- "How do you enable league-wide analytics without exposing team competitive data?"

### Evaluation Phase
- "Who else in professional sports is using this?"
- "How do you enforce team data boundaries automatically?"
- "Can this handle our multi-team ownership requirements?"
- "How does this work with our existing Databricks/Snowflake setup?"
- "What does implementation look like for a league vs. individual team?"

### Decision Phase
- "Can we pilot with one team or one data domain?"
- "What are the total costs for league-wide implementation?"
- "What compliance documentation can you provide for CBA and gambling regulations?"
- "Can you provide sports industry references?"
- "How do you handle the unique governance structure of sports leagues?"

## Ideal Conversation Flow

### Opening (Discovery)
Start by understanding competitive balance and data separation challenges:
- "Tell me about how you handle data separation between teams today."
- "How many AD groups do you have? How has that grown with analytics expansion?"
- "Walk me through what happens when an ownership group owns multiple teams."
- "How do you protect player data per CBA requirements?"
- "How has legalized gambling changed your data governance requirements?"

**Key Discovery Goal**: Uncover the competitive integrity concerns and multi-stakeholder complexity.

### Middle (Solution Fit)
Connect pain to capabilities:
- "Here's how [similar sports organization] solved this with attribute-based access control..."
- "Let me show you what a policy looks like for team data separation..."
- "Multi-team ownership data boundaries are enforced automatically..."
- "Player data access is governed per CBA provisions..."
- "League analytics gets aggregate insights without exposing team competitive data..."

### Close (Next Steps)
Move toward pilot or evaluation:
- "Would it make sense to do a pilot with one team or one data domain like fan analytics?"
- "I'd like to bring our sports data specialist to talk with your integrity team."
- "Can I show this to your General Counsel to discuss CBA compliance?"
- "What would success look like before your next league compliance audit?"

## Key Talking Points (Product Positioning)

### Competitive Integrity Protection
- Team competitive data automatically separated
- League analytics enabled with aggregation/anonymization
- Multi-team ownership boundaries enforced by policy
- Audit trail for league integrity investigations
- Scouting and draft data strictly controlled

### Player Data Rights (CBA Compliance)
- Medical data with enhanced protections
- Player tracking data per negotiated restrictions
- Contract and salary data per access rules
- Player data portability and access rights supported
- Complete audit trail for grievance defense

### Multi-Team Ownership Governance
- Automatic enforcement of inter-team data boundaries
- Shared services enabled with competitive data protection
- League investigator evidence on demand
- Demonstrable compliance for league governance
- Business data sharing enabled where permitted

### Sports-Specific Use Cases
- Team analysts: Only their team's competitive data
- League analytics: Aggregate insights, no team-specific competitive data
- Player personnel: Scouting evaluations protected within team
- Sponsorship: Deal terms confidential between team and sponsor
- Integrity: Betting pattern monitoring with appropriate controls
- Multi-team owners: Clear boundaries between owned teams

## Red Flags (Deal Breakers)

1. **Single team without league relationship**: May lack complexity
2. **No competitive integrity pressure**: Without league scrutiny, may lack urgency
3. **Very limited analytics adoption**: May not have data platform investment
4. **Governance unwilling to invest**: Sports politics may block initiatives
5. **Recent major platform change**: May want to stabilize first

## Notes for AEs

- **Lead with competitive integrity** - This is existential for sports leagues
- **Understand multi-team ownership dynamics** - Increasing scrutiny
- **Use CBA compliance** - Player associations are powerful stakeholders
- **Emphasize gambling integrity** - Rapidly evolving regulatory landscape
- **Use sports-specific language**: Draft board, salary cap, CBA, waivers, integrity
- **Bring sports expertise** - General enterprise references may not resonate
- **Understand governance structure** - Leagues have unique decision-making
- **Sponsor confidentiality resonates** - Major revenue implications
- **Player data is sensitive** - Union involvement in data discussions

**Key Insight**: Professional sports organizations face unique pressure from the combination of competitive balance requirements, CBA-mandated player data rights, multi-team ownership scrutiny, and the explosion of legalized gambling. The AD group model that worked for basic team separation cannot scale to the complex data governance needs of modern sports analytics while maintaining competitive integrity.

## Sample Value Proposition

"We help professional sports leagues and teams eliminate the unsustainable proliferation of AD groups while ensuring competitive integrity and CBA compliance. Instead of managing 180+ AD groups that grow with every analytics initiative, our platform provides attribute-based access control that works across Databricks and Snowflake. This means team competitive data stays strictly separated, multi-team ownership boundaries are enforced automatically, and player data rights under the CBA are technically protected. Sports organizations like [Reference Customer] have enabled league-wide fan analytics while maintaining competitive data separation and passing integrity audits with confidence."

**Alternative Short Version:**
"We solve the competitive data separation problem for professional sports. Instead of 180+ AD groups across teams and departments, you define attribute-based policies that automatically enforce team boundaries, CBA player data rights, and multi-team ownership compliance. Teams protect their competitive advantage, the league gets enterprise insights, and integrity is demonstrable."

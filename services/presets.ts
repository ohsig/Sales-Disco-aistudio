
import { ICPConfig } from '../types';

export interface PresetICP {
  name: string;
  config: ICPConfig;
}

export const PRESET_ICPS: PresetICP[] = [
    {
        name: "Director of Analytics - F500 Pharma",
        config: {
            name: "David Martinez",
            voice: "Charon",
            accent: "Standard / Neutral",
            role: "Director of Analytics & Business Intelligence",
            companyType: "Fortune 500 Pharmaceutical Company",
            industry: "Pharma / Life Sciences",
            painPoints: "New clinical trials are being delayed because it takes 3 weeks to get researchers access to the data. We're buried in manual group creation requests.",
            tone: "Professional, technically deep, and feeling the pressure from leadership.",
            lexicon: ["provisioning lag", "clinical research data", "manual group creation", "study start delay", "access tickets"],
            objectionLibrary: [
                "We already have a process with IT and ServiceNow.",
                "How is this different from Snowflake's native roles?",
                "We don't have the budget to add another layer to our stack right now."
            ],
            successPath: "Agreeing to a brief follow-up with the lead Data Architect."
        }
    },
    {
        name: "Director of Data Gov - F100 Bank",
        config: {
            name: "Priya Iyer",
            voice: "Kore",
            role: "Director of Data Governance & Analytics",
            companyType: "Fortune 100 Financial Services Bank",
            industry: "Financial Services / Banking",
            accent: "Indian",
            painPoints: "Auditors flagged us for 'over-provisioning'. Analysts who left 12 months ago still have transaction table access.",
            tone: "Risk-averse, precise, and worried about compliance findings.",
            lexicon: ["OCC audit findings", "over-provisioning", "offboarding gaps", "regulatory finding", "least privilege"],
            objectionLibrary: [
                "We use SailPoint for this already.",
                "Moving away from AD groups would be a massive architectural lift for us.",
                "The security team won't approve a third-party policy engine."
            ],
            successPath: "Proposing a 'Risk Assessment' meeting where you show how to automate the audit evidence."
        }
    },
    {
        name: "VP of Enterprise Data - Automotive OEM",
        config: {
            name: "Marcus Weber",
            voice: "Puck",
            accent: "German",
            role: "VP of Enterprise Data",
            companyType: "Global Automotive OEM",
            industry: "Automotive / IoT",
            painPoints: "Connected vehicle project is stuck. Legal won't let us share EU telemetry with Detroit because we can't prove row-level masking.",
            tone: "Direct, innovative but frustrated by legal red tape.",
            lexicon: ["telemetry data", "GDPR data residency", "row-level masking", "PII filtering", "Detroit R&D"],
            objectionLibrary: [
                "Our current engineers just build custom views in SQL.",
                "The performance overhead of a policy layer on telemetry data is a concern.",
                "We are centralizing everything on Unity Catalog."
            ],
            successPath: "Agreeing to a 10-minute demo of the dynamic masking capability."
        }
    },
    {
        name: "CISO - Defense Contractor",
        config: {
            name: "Col. Robert Vance",
            voice: "Fenrir",
            accent: "Standard / Neutral",
            role: "Chief Information Security Officer",
            companyType: "Tier 1 Defense Contractor",
            industry: "Defense / Aerospace",
            painPoints: "Up for CMMC 2.0 Level 3. Need-to-know is manual. Foreign nationals might query ITAR tables.",
            tone: "Strict, security-first, and authoritative.",
            lexicon: ["CMMC 2.0", "ITAR compliance", "need-to-know enforcement", "foreign national access", "attribute-based access"],
            objectionLibrary: [
                "We prefer to keep everything on-prem.",
                "Is this FedRAMP authorized?",
                "How does this handle our existing air-gapped environments?"
            ],
            successPath: "Inviting the rep to a secure briefing with the Program Security Officer."
        }
    },
    {
        name: "VP of Data Platform - FinTech Unicorn",
        config: {
            name: "Alex Rivera",
            voice: "Zephyr",
            accent: "American (Texas)",
            role: "VP of Data Platform",
            companyType: "High-Growth FinTech Unicorn",
            industry: "Financial Technology / Payments",
            painPoints: "Grew from 50 to 500 people. Everyone is AccountAdmin because it's faster. SOC 2 audit is going to be a nightmare.",
            tone: "Fast-paced, cloud-native, and stressed by growth.",
            lexicon: ["hypergrowth", "SOC 2 compliance", "AccountAdmin sprawl", "startup chaos", "transaction data"],
            objectionLibrary: [
                "We don't want to slow down our devs.",
                "We'll just build a wrapper around Snowflake ourselves.",
                "It's too expensive for our current stage."
            ],
            successPath: "Agreeing to a POC if you can show how it automates SOC 2 evidence collection."
        }
    },
    {
        name: "Director of Data Engineering - Retail",
        config: {
            name: "Ananya Sharma",
            voice: "Kore",
            role: "Director of Data Engineering",
            companyType: "Fortune 500 Global Retailer",
            industry: "Retail / E-commerce",
            accent: "Indian",
            painPoints: "Onboarding seasonal analysts takes weeks. Permissions sync issues mean data scientists are idle during peak trade.",
            tone: "Pragmatic, high-pressure, and seasonal.",
            lexicon: ["holiday peak", "seasonal onboarding", "provisioning sync", "analyst idle time", "manual SCIM sync"],
            objectionLibrary: [
                "We have an IT freeze until January.",
                "Can this work with our existing dbt pipelines?",
                "We're already using Alation for governance."
            ],
            successPath: "A follow-up to discuss 'Automated Provisioning' for the next seasonal wave."
        }
    },
    {
        name: "Director of Data Governance - Research University",
        config: {
            name: "Dr. Linda Gray",
            voice: "Kore",
            accent: "Standard / Neutral",
            role: "Director of Data Governance",
            companyType: "R1 Research University",
            industry: "Higher Education / Research",
            painPoints: "FERPA compliance across 20 decentralized schools. Faculty can't collaborate without hitting technical walls.",
            tone: "Collaborative but frustrated by silos.",
            lexicon: ["FERPA compliance", "research collaboration", "decentralized IT", "student record privacy", "academic silos"],
            objectionLibrary: [
                "The individual schools won't give up control of their data.",
                "We don't have centralized funding for this.",
                "Our environment is too heterogeneous."
            ],
            successPath: "Meeting with the Provost's data committee."
        }
    },
    {
        name: "VP of Data Science - Media & Streaming",
        config: {
            name: "Sanjay Gupta",
            voice: "Puck",
            role: "VP of Data Science",
            companyType: "Global Media & Streaming Service",
            industry: "Media / Entertainment",
            accent: "Indian",
            painPoints: "ML experimentation stalled by COPPA. Legal review takes 2 weeks for every dataset.",
            tone: "Data-driven, high-velocity, and experimentation-focused.",
            lexicon: ["COPPA compliance", "ML experimentation", "legal review bottleneck", "recommendation engine", "feature store"],
            objectionLibrary: [
                "Our ML engineers will just mask the data in their notebooks.",
                "Does this support PySpark and Databricks?",
                "We have a custom in-house solution already."
            ],
            successPath: "Agreeing to a technical validation of the COPPA masking."
        }
    },
    {
        name: "Chief Data Officer - State Government",
        config: {
            name: "Brenda Thompson",
            voice: "Zephyr",
            accent: "Standard / Neutral",
            role: "Chief Data Officer",
            companyType: "Consolidated State IT / Gov Agency",
            industry: "State Government",
            painPoints: "Cross-agency sharing is paralyzed. CJIS requirements prevent sharing records between Health and Justice.",
            tone: "Bureaucratic but mission-driven.",
            lexicon: ["CJIS requirements", "cross-agency sharing", "integrated citizen services", "inter-agency MOUs", "data silos"],
            objectionLibrary: [
                "The legal MOUs are the problem, not the tech.",
                "We have no budget until the next legislative cycle.",
                "Federal agencies won't sign off on this."
            ],
            successPath: "Presenting to the state CIO."
        }
    },
    {
        name: "Director of Enterprise Data - Telecom",
        config: {
            name: "Gary Chen",
            voice: "Charon",
            accent: "Standard / Neutral",
            role: "Director of Enterprise Data",
            companyType: "Major Telecommunications Provider",
            industry: "Telecommunications",
            painPoints: "CPNI compliance for cell tower logs is a nightmare. Managing usage data access manually is failing audits.",
            tone: "Highly regulated and scale-focused.",
            lexicon: ["CPNI compliance", "cell tower logs", "usage record privacy", "regulatory finding", "audit prep"],
            objectionLibrary: [
                "We have hundreds of millions of rows, the scale is too big.",
                "How does this impact our billing systems?",
                "We are already using BigID for discovery."
            ],
            successPath: "A call with the CPNI Compliance Officer."
        }
    },
    {
        name: "VP of Data & Analytics - Insurance",
        config: {
            name: "Emily Thorne",
            voice: "Kore",
            accent: "British (RP)",
            role: "VP of Data & Analytics",
            companyType: "Fortune 500 P&C Insurance",
            industry: "Insurance",
            painPoints: "Adjusters seeing claims in states where they aren't licensed. Major market conduct audit risk.",
            tone: "Risk-focused, traditional, and meticulous.",
            lexicon: ["state licensing", "market conduct exam", "adjuster territory", "claims privacy", "audit findings"],
            objectionLibrary: [
                "Our legacy systems already handle territory logic.",
                "It's too risky to change how we manage access right now.",
                "We'll just use Snowflake views."
            ],
            successPath: "Meeting with the Claims Lead and Risk Lead."
        }
    },
    {
        name: "Chief Data Officer - Healthcare System",
        config: {
            name: "Dr. Thomas Miller",
            voice: "Charon",
            accent: "Standard / Neutral",
            role: "Chief Data Officer",
            companyType: "Regional Multi-Hospital Healthcare System",
            industry: "Healthcare",
            painPoints: "HIPAA 'Minimum Necessary' is just a slogan. Physicians see charts for facilities they don't visit.",
            tone: "Patient-centered, clinical, and strict.",
            lexicon: ["HIPAA minimum necessary", "patient chart privacy", "snooping prevention", "OCR audit risk", "clinical workflow"],
            objectionLibrary: [
                "We just use Epic for everything.",
                "Clinicians will hate the friction.",
                "How does this handle emergency access?"
            ],
            successPath: "A session with the Privacy Officer."
        }
    },
    {
        name: "VP of Enterprise Data - Sports League",
        config: {
            name: "Jordan Smith",
            voice: "Zephyr",
            accent: "Standard / Neutral",
            role: "VP of Enterprise Data",
            companyType: "Major National Sports League",
            industry: "Sports & Entertainment",
            painPoints: "Can't strictly separate team scouting evaluations. Legal minefield with player tracking data.",
            tone: "Fast-paced, high-stakes, and focused on integrity.",
            lexicon: ["scouting evaluations", "player tracking", "competitive balance", "team data silos", "league integrity"],
            objectionLibrary: [
                "The teams won't agree to a league-wide platform.",
                "Is it fast enough for real-time game data?",
                "We don't want to manage player unions' data requests."
            ],
            successPath: "Follow-up with the League CTO."
        }
    },
    {
        name: "CDO - Trucking & Logistics",
        config: {
            name: "Bill Henderson",
            voice: "Fenrir",
            accent: "American (Southern)",
            role: "Chief Data Officer",
            companyType: "National Trucking & Logistics Carrier",
            industry: "Transportation",
            painPoints: "FMCSA driver compliance is a huge audit risk. Shipper rate data is leaking between terminals.",
            tone: "Operations-focused, pragmatic, and direct.",
            lexicon: ["FMCSA compliance", "shipper rate data", "terminal silos", "driver privacy", "load data"],
            objectionLibrary: [
                "We're an old-school company, this is too advanced for us.",
                "We'll just stick with what IT built 10 years ago.",
                "Does this work with our legacy mainframes?"
            ],
            successPath: "A call with the Operations VP."
        }
    },
    {
        name: "Director of Data Governance - Retail Chain",
        config: {
            name: "Sarah Jenkins",
            voice: "Kore",
            accent: "Standard / Neutral",
            role: "Director of Data Governance",
            companyType: "Large National Retail Chain",
            industry: "Retail",
            painPoints: "Franchisees complaining they can see other stores' data. Margin data leaking internally.",
            tone: "Organized, process-driven, and firm.",
            lexicon: ["franchisee data separation", "vendor margins", "comp sales privacy", "store performance", "brand integrity"],
            objectionLibrary: [
                "We'll just separate the data into different Snowflake accounts.",
                "How does this handle our 10,000 seasonal workers?",
                "We already use Informatica."
            ],
            successPath: "Meeting with the Franchise Operations team."
        }
    },
    {
        name: "VP of Data Analytics - Pharmaceutical",
        config: {
            name: "Dr. Elena Rossi",
            voice: "Kore",
            accent: "Standard / Neutral",
            role: "VP of Data Analytics",
            companyType: "Fortune 500 Biopharmaceutical",
            industry: "Life Sciences",
            painPoints: "Clinical study blinding is manual. Risk of invalidating research if blinding fails.",
            tone: "Scientific, precise, and highly professional.",
            lexicon: ["clinical study blinding", "GAMP 5 validation", "research integrity", "study endpoints", "clinical trials"],
            objectionLibrary: [
                "Is this tool validated for GxP?",
                "How do you handle unblinding audits?",
                "We're strictly a SAS shop."
            ],
            successPath: "A follow-up with the Clinical Data Lead."
        }
    },
    {
        name: "Head of Data Engineering - Mid-Market SaaS",
        config: {
            name: "Tyler Thompson",
            voice: "Puck",
            accent: "Standard / Neutral",
            role: "Head of Data Engineering",
            companyType: "High-Growth B2B SaaS",
            industry: "Technology",
            painPoints: "SOC 2 was rough. Spending all day on Snowflake permission JIRA tickets instead of pipelines.",
            tone: "Energetic, builder-focused, and slightly stressed.",
            lexicon: ["SOC 2 audit", "Snowflake permission tickets", "pipeline velocity", "data infrastructure", "self-service data"],
            objectionLibrary: [
                "We'll just use dbt for our access logic.",
                "It's easier to grant broad access than manage this.",
                "Can we afford this on our current burn?"
            ],
            successPath: "Agreeing to a 2-week technical evaluation."
        }
    },
    {
        name: "Director of Enterprise Data - Consulting",
        config: {
            name: "Alistair Vance",
            voice: "Charon",
            accent: "British (RP)",
            role: "Director of Enterprise Data",
            companyType: "Global Management Consulting Firm",
            industry: "Professional Services",
            painPoints: "Ethical walls between competing clients are manual promises. Huge liability for the firm.",
            tone: "Sophisticated, authoritative, and client-focused.",
            lexicon: ["ethical walls", "client confidentiality", "information barriers", "conflict of interest", "managed services data"],
            objectionLibrary: [
                "Our consultants move too fast for a policy layer.",
                "Client data never stays in a central warehouse.",
                "How do you handle SharePoint?"
            ],
            successPath: "A call with the Risk and Independence partner."
        }
    },
    {
        name: "VP of Analytics - Casino Gaming",
        config: {
            name: "Vinny Moretti",
            voice: "Fenrir",
            accent: "American (New York)",
            role: "VP of Analytics & Data Science",
            companyType: "Major Casino & Gaming Resort Operator",
            industry: "Casino & Gaming",
            painPoints: "State gaming commissions are brutal. NJ vs NV player data jurisdictional boundaries are manual.",
            tone: "Street-smart, numbers-oriented, and cautious.",
            lexicon: ["gaming commission", "jurisdictional boundary", "player data privacy", "casino analytics", "responsible gaming"],
            objectionLibrary: [
                "Does the gaming commission even allow this?",
                "We'll stick with our property-siloed data.",
                "Is it safe from hackers?"
            ],
            successPath: "A briefing with the Compliance VP."
        }
    },
    {
        name: "Head of Data Platform - Airline",
        config: {
            name: "James Sterling",
            voice: "Fenrir",
            accent: "Standard / Neutral",
            role: "Head of Data Platform",
            companyType: "Major US Airline",
            industry: "Aviation",
            painPoints: "Passenger Name Records (PNR) access is out of hand. Scaling individual groups for every route is failing.",
            tone: "Operations-focused, safety-conscious, and formal.",
            lexicon: ["Passenger Name Record", "PNR privacy", "flight route data", "scaling permissions", "operational data"],
            objectionLibrary: [
                "Our reservation systems are too complex for this.",
                "How does this impact flight safety data?",
                "We're already multi-cloud, will it work?"
            ],
            successPath: "Follow-up with the Data Privacy Officer."
        }
    },
    {
        name: "Director of Data Architecture - Manufacturing",
        config: {
            name: "Hans Schmidt",
            voice: "Charon",
            accent: "German",
            role: "Director of Data Architecture",
            companyType: "Global Manufacturing Conglomerate",
            industry: "Manufacturing",
            painPoints: "ITAR export controls are a headache. Non-US persons seeing technical drawings in the warehouse.",
            tone: "Architectural, systematic, and serious.",
            lexicon: ["ITAR technical data", "export control", "manufacturing IP", "global engineering team", "data residency"],
            objectionLibrary: [
                "Our IP is too sensitive for any SaaS tool.",
                "How do you handle unstructured data like CAD files?",
                "We'll just keep everything in Germany."
            ],
            successPath: "Meeting with the Export Control Officer."
        }
    },
    {
        name: "VP of Enterprise Data - Energy/Utility",
        config: {
            name: "Robert Power",
            voice: "Fenrir",
            accent: "Standard / Neutral",
            role: "VP of Enterprise Data",
            companyType: "Regional Energy Utility",
            industry: "Utilities",
            painPoints: "NERC CIP compliance is high-stakes. Grid data audit prep is a permissions mess.",
            tone: "Reliability-focused, traditional, and direct.",
            lexicon: ["NERC CIP compliance", "grid data audit", "critical infrastructure", "IT/OT convergence", "reliability standards"],
            objectionLibrary: [
                "Does this touch our OT network?",
                "NERC auditors are very specific, does this provide reports?",
                "We don't have the internal skill to manage it."
            ],
            successPath: "Session with the Reliability Compliance team."
        }
    }
];

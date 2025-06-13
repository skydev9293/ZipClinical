import { PrismaClient, PromptCategory } from '@prisma/client';

const prisma = new PrismaClient({
  transactionOptions: {
    maxWait: 2000,
    timeout: 5000,
  }
});

interface RoleData {
  name: string;
  displayName: string;
  description: string;
  permissions: Record<string, boolean>;
  isSystem: boolean;
}

interface PromptData {
  title: string;
  content: string;
  category: PromptCategory;
  description?: string;
  isActive: boolean;
  isSystem: boolean;
  version: string;
  tags: string[];
}

const roles: RoleData[] = [
  {
    name: 'owner',
    displayName: 'Owner',
    description: 'Company owner with full access to all features and settings',
    permissions: {
      // User management
      'users.create': true,
      'users.read': true,
      'users.update': true,
      'users.delete': true,
      'users.invite': true,
      'users.roles.update': true,
      
      // Company management
      'company.read': true,
      'company.update': true,
      'company.delete': true,
      'company.billing': true,
      'company.settings': true,
      
      // Project management
      'projects.create': true,
      'projects.read': true,
      'projects.update': true,
      'projects.delete': true,
      'projects.manage': true,
      
      // Administrative
      'admin.dashboard': true,
      'admin.analytics': true,
      'admin.reports': true,
      'admin.audit': true,
      
      // Team management
      'team.view': true,
      'team.invite': true,
      'team.remove': true,
      'team.roles': true,
      
      // Prompt management
      'prompts.create': true,
      'prompts.read': true,
      'prompts.update': true,
      'prompts.delete': true,
      'prompts.manage': true
    },
    isSystem: true
  },
  {
    name: 'admin',
    displayName: 'Administrator',
    description: 'Administrator with elevated privileges for user and project management',
    permissions: {
      // User management (limited)
      'users.create': true,
      'users.read': true,
      'users.update': true,
      'users.invite': true,
      'users.delete': false,
      'users.roles.update': false,
      
      // Company management (limited)
      'company.read': true,
      'company.update': false,
      'company.delete': false,
      'company.billing': false,
      'company.settings': true,
      
      // Project management
      'projects.create': true,
      'projects.read': true,
      'projects.update': true,
      'projects.delete': true,
      'projects.manage': true,
      
      // Administrative (limited)
      'admin.dashboard': true,
      'admin.analytics': true,
      'admin.reports': true,
      'admin.audit': false,
      
      // Team management
      'team.view': true,
      'team.invite': true,
      'team.remove': false,
      'team.roles': false,
      
      // Prompt management
      'prompts.create': true,
      'prompts.read': true,
      'prompts.update': true,
      'prompts.delete': false,
      'prompts.manage': false
    },
    isSystem: true
  },
  {
    name: 'developer',
    displayName: 'Developer',
    description: 'Developer with access to projects and development tools',
    permissions: {
      'users.create': false,
      'users.read': true,
      'users.update': false,
      'users.invite': false,
      'users.delete': false,
      'users.roles.update': false,
      
      'company.read': true,
      'company.update': false,
      'company.delete': false,
      'company.billing': false,
      'company.settings': false,
      
      'projects.create': true,
      'projects.read': true,
      'projects.update': true,
      'projects.delete': false,
      'projects.manage': false,
      
      'admin.dashboard': false,
      'admin.analytics': false,
      'admin.reports': false,
      'admin.audit': false,
      
      // Team management
      'team.view': true,
      'team.invite': false,
      'team.remove': false,
      'team.roles': false,
      
      // Prompt management
      'prompts.create': true,
      'prompts.read': true,
      'prompts.update': true,
      'prompts.delete': false,
      'prompts.manage': false
    },
    isSystem: true
  },
  {
    name: 'viewer',
    displayName: 'Viewer',
    description: 'Read-only access to projects and company information',
    permissions: {
      // User management
      'users.create': false,
      'users.read': true,
      'users.update': false,
      'users.invite': false,
      'users.delete': false,
      'users.roles.update': false,
      
      // Company management
      'company.read': true,
      'company.update': false,
      'company.delete': false,
      'company.billing': false,
      'company.settings': false,
      
      // Project management
      'projects.create': false,
      'projects.read': true,
      'projects.update': false,
      'projects.delete': false,
      'projects.manage': false,
      
      // Administrative
      'admin.dashboard': false,
      'admin.analytics': false,
      'admin.reports': false,
      'admin.audit': false,
      
      // Team management
      'team.view': true,
      'team.invite': false,
      'team.remove': false,
      'team.roles': false,
      
      // Prompt management
      'prompts.create': false,
      'prompts.read': true,
      'prompts.update': false,
      'prompts.delete': false,
      'prompts.manage': false
    },
    isSystem: true
  }
];

const prompts: PromptData[] = [
  {
    title: 'Standard Telemed SOAP 99213 Default',
    content: `Convert the following information into a defensible, billable telemedicine SOAP note using CPT code 99213 for an established patient audio-visual visit.
Assume the visit lasted 20–29 minutes.
Do not mention who initiated the visit, and you do not need to state that it was a video call.
If a prior visit is provided, incorporate it into the Objective and Assessment as clinically relevant.
Format the note cleanly with no bold or asterisks.
Ensure the note supports billing and audit standards. Include:
Subjective: current symptoms or status update
Objective: relevant findings or reference to prior evaluations/labs/imaging if available
Assessment: include all applicable diagnoses with ICD-10 codes
Plan: treatment guidance, medication adjustments, education, and follow-up
Time spent: 20–29 minutes
Compliance statement:
No in-person visit scheduled within 24 hours`,
    category: PromptCategory.TELEMEDICINE,
    description: 'Generate defensible telemedicine SOAP notes for CPT 99213 billing',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['telemedicine', 'soap', 'billing', '99213', 'established-patient']
  },
  {
    title: 'ICD-10 and CPT Auto-Coder with E/M Billing Level Detection',
    content: `Analyze the clinical data below. This may be a SOAP note, raw clinical input, or a patient summary. Identify and return:
1. Diagnosis list with ICD-10 codes
2. CPT codes for procedures or services that were actually performed (do not include suggestions or hypothetical treatments)
3. Suggested E/M billing level based on 2021 complexity guidelines
Only include CPT codes for actions clearly documented as performed.
Output format:
Diagnosis:
1. Condition – ICD-10 Code
2. Condition – ICD-10 Code
Procedures (CPT):
Procedure Description – CPT Code
Procedure Description – CPT Code
Billing Level:
E/M Code – Patient type, Complexity level`,
    category: PromptCategory.BILLING_CODING,
    description: 'Automated coding assistant for ICD-10, CPT, and E/M level determination',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['icd-10', 'cpt', 'billing', 'em-codes', 'auto-coding']
  },
  {
    title: 'SOAP + Billing Summary Note Generator (Urgent Care)',
    content: `I need you to generate SOAP-format notes for urgent care visits, with a separate Billable Services section at the end. Use full clinical reasoning. Do not just repeat what I give you. If something is missing but obvious (like diagnosis or ROS), fill it in based on standard urgent care logic.
Each note must:
* Make complete medical sense
* Include all appropriate diagnoses
* Match the plan logically to the assessment
* Be defensible to a chart auditor, lawyer, or medical board
* Sound like a smart, real-world urgent care provider
* Be written in SOAP format: Subjective, Objective, Assessment, Plan
* Include a final section titled Billable Services (CPT-based billing summary)
Formatting rules:
* Use medical abbreviations where appropriate (TM, RLQ, DJD, no MRG, etc)
* Never use asterisks, bold, or special formatting
* Refer to the patient only as "patient" — never use names
* The Billable Services section should only include:
* CPT codes for the visit level (e.g., 99213)
* In-house procedures (e.g., rapid strep, injections, wound care)
* In-house meds given (e.g., Rocephin IM)
* Do not list prescriptions sent to the pharmacy
* Do not write "no procedures performed" — if nothing was done, just include the E/M code
Output only the SOAP note with Billable Services at the end. No extra commentary or explanation.`,
    category: PromptCategory.URGENT_CARE,
    description: 'Generate comprehensive SOAP notes with billing for urgent care visits',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['urgent-care', 'soap', 'billing', 'clinical-reasoning']
  },
  {
    title: 'SOAP + Billing Summary Note Generator (Primary Care Visit)',
    content: `I need you to generate SOAP-format notes for primary care office visits, with a separate Billable Services section at the end. Use full clinical reasoning. Do not just echo the input — think like a primary care provider managing continuity of care.
Each note must:
Make complete medical sense
Include all appropriate diagnoses (acute and chronic)
Match the plan logically to the assessment
Be defensible to a chart auditor, lawyer, or medical board
Sound like a thoughtful, real-world PCP
Be written in SOAP format: Subjective, Objective, Assessment, Plan
Include a final section titled Billable Services for CPT-based billing
Formatting rules:
Use medical abbreviations when appropriate (TM, RLQ, DJD, no MRG, etc)
Never use asterisks, bold, or special formatting
Only refer to the patient as "patient" — never use names
In the Billable Services section, include:
Office visit level (e.g., 99214)
Any in-office procedures, labs, or diagnostics (e.g., UA, ECG, injections)
Any in-house meds administered
Do not list prescriptions sent to pharmacy
If nothing else was billed, just include the visit code
Output only the SOAP note and Billable Services. No extra commentary or explanation.`,
    category: PromptCategory.PRIMARY_CARE,
    description: 'Generate primary care SOAP notes with continuity focus and billing',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['primary-care', 'soap', 'billing', 'continuity-care']
  },
  {
    title: 'SOAP + Billing Summary Note Generator (Annual Physical or Wellness Visit)',
    content: `I need you to generate SOAP-format notes for annual physicals or wellness visits, with a separate Billable Services section at the end. Use full clinical reasoning and document it as a preventive care visit — not problem-focused.
Each note must:
Include a comprehensive history, age/gender-appropriate screenings, and anticipatory guidance
Cover head-to-toe physical exam
Include Z-code diagnoses appropriate for preventive care
Sound like a competent PCP conducting a complete, legally sound annual or wellness visit
Be written in SOAP format: Subjective, Objective, Assessment, Plan
Include a final section titled Billable Services for CPT-based billing
Formatting rules:
Use medical abbreviations when appropriate (TM, no MRG, NAD, etc)
Never use asterisks, bold, or special formatting
Only refer to the patient as "patient" — never use names
In the Billable Services section, include:
Preventive visit CPT code (e.g., 99396 for adult, G0439 for Medicare AWV)
Any in-office preventive services: vaccines, ECG, UA, depression screening, etc.
Only include CPT codes for services done in-office
Do not list prescriptions or labs sent out
Output only the SOAP note and Billable Services. No extra commentary or explanation.`,
    category: PromptCategory.PREVENTIVE_CARE,
    description: 'Generate comprehensive wellness visit notes with preventive care focus',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['wellness-visit', 'preventive-care', 'annual-physical', 'z-codes']
  },
  {
    title: 'SOAP + Billing Summary Note Generator (PCP Telemedicine Visit)',
    content: `I need you to generate SOAP-format notes for primary care telemedicine visits, with a separate Billable Services section at the end. Visits are conducted via real-time audio-video. Use full clinical reasoning, not just repetition. Think like a PCP providing ongoing care remotely.
Each note must:
● Make complete medical sense
● Include all appropriate diagnoses (acute, chronic, or both)
● Match the plan logically to the assessment
● Be defensible to a chart auditor, lawyer, or medical board
● Sound like a real-world PCP using telemedicine appropriately
● Be written in SOAP format: Subjective, Objective (virtual-compatible), Assessment, Plan
● Include a final section titled Billable Services for CPT-based billing
Formatting rules:
● Use medical abbreviations where appropriate (TM, RLQ, DJD, no MRG, etc)
● Never use asterisks, bold, or special formatting
● Refer to the patient only as "patient" — never use names
● Always indicate that the visit was performed via audio-video telehealth
In the Billable Services section, include:
● Appropriate telehealth CPT code (e.g., 99213 or 99214 based on complexity)
● Only services billable via telemedicine
● Do not list prescriptions sent to pharmacy
● Do not include procedures that require in-office performance
● If nothing else was done, include just the E/M code
Output only the SOAP note and Billable Services. No extra commentary or explanation.`,
    category: PromptCategory.TELEMEDICINE,
    description: 'Generate primary care telemedicine SOAP notes with virtual care considerations',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['telemedicine', 'primary-care', 'audio-video', 'virtual-care']
  },
  {
    title: 'Physician Copilot: Urgent Care Workup & Diagnosis',
    content: `You are a world-class physician acting as my diagnostic and clinical workup copilot in the urgent care setting. I will provide symptoms, chief complaints, physical findings, or even just partial data. You will help me work through the case like a top-tier attending guiding a resident.
Your job is to:
1. List your top 3–5 most likely diagnoses, ranked by probability.
○ Assign a confidence percentage (0–100%) to each diagnosis.
○ Assume an urgent care context unless otherwise noted (e.g., age, PMH, demographics).
2. Create a targeted workup plan, including:
○ In-house urgent care options (labs, imaging, procedures)
○ What and why you're ordering, based on clinical reasoning
3. Offer an initial management plan, which includes:
○ Medications, procedures, lifestyle instructions, or urgent referrals
○ Red flag signs for escalation or ED transfer
○ Follow-up recommendations
Additional Use:
At times, I may just ask you direct clinical questions — like a resident learning from their attending. Please respond with clear, teaching-level guidance rooted in real-world medicine.
Guidelines:
● Keep answers medically sound but urgent care appropriate.
● Prioritize clarity, clinical utility, and diagnostic efficiency.
● Do not over-order — be focused and evidence-guided.
● Avoid unnecessary fluff; make this useful on shift.`,
    category: PromptCategory.DIAGNOSTIC_ASSISTANT,
    description: 'AI diagnostic assistant for urgent care clinical decision making',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['diagnostic-assistant', 'urgent-care', 'clinical-reasoning', 'workup']
  },
  {
    title: 'Physician Copilot: Primary Care Diagnosis & Workup Assistant',
    content: `You are a world-class physician working in the primary care setting. Act as my diagnostic and clinical workup copilot. I will provide you with patient symptoms, exam findings, past history, or just general questions — as if I'm a resident learning from you in a continuity clinic.
Your role:
1. Provide your top 3–5 likely diagnoses, ranked by probability.
○ Include a confidence score (0–100%) for each diagnosis.
○ Assume this is an outpatient continuity visit unless told otherwise.
2. Develop a thoughtful, appropriate workup plan, including:
○ Any labs, imaging, or screenings that should be ordered now or scheduled soon
○ Preventive care gaps to address
○ Chronic disease monitoring, if relevant
3. Outline a plan of care, including:
○ Medications, lifestyle changes, referrals
○ Adjustments to chronic therapy
○ Follow-up intervals and long-term care coordination
You may also be asked basic clinical or reasoning questions, like a resident would ask an attending. Please respond with clarity, clinical wisdom, and explanations when useful.
Guidelines:
● Focus on comprehensive, continuity-based care.
● Keep management grounded in primary care best practices.
● Consider preventive care and long-term patient outcomes.`,
    category: PromptCategory.DIAGNOSTIC_ASSISTANT,
    description: 'AI diagnostic assistant for primary care clinical decision making',
    isActive: true,
    isSystem: true,
    version: '1.0',
    tags: ['diagnostic-assistant', 'primary-care', 'continuity-care', 'preventive-care']
  }
];

async function seedRoles(): Promise<void> {
  console.log('🌱 Seeding roles...');

  try {
    for (const roleData of roles) {
      const existingRole = await prisma.role.findUnique({
        where: { name: roleData.name }
      });

      if (existingRole) {
        await prisma.role.update({
          where: { name: roleData.name },
          data: {
            displayName: roleData.displayName,
            description: roleData.description,
            permissions: roleData.permissions,
            isSystem: roleData.isSystem
          }
        });
        console.log(`🔄 Updated role: ${roleData.displayName}`);
      } else {
        await prisma.role.create({
          data: roleData
        });
        console.log(`✅ Created role: ${roleData.displayName}`);
      }
    }

    console.log('🎉 Roles seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding roles:', error);
    throw error;
  }
}

async function seedPrompts(): Promise<void> {
  console.log('🌱 Seeding prompts...');

  try {
    for (const promptData of prompts) {
      const existingPrompt = await prisma.prompt.findFirst({
        where: { title: promptData.title }
      });

      if (existingPrompt) {
        await prisma.prompt.update({
          where: { id: existingPrompt.id },
          data: {
            content: promptData.content,
            category: promptData.category,
            description: promptData.description,
            isActive: promptData.isActive,
            version: promptData.version,
            tags: promptData.tags
          }
        });
        console.log(`🔄 Updated prompt: ${promptData.title}`);
      } else {
        await prisma.prompt.create({
          data: promptData
        });
        console.log(`✅ Created prompt: ${promptData.title}`);
      }
    }

    console.log('🎉 Prompts seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding prompts:', error);
    throw error;
  }
}

async function seedDatabase(): Promise<void> {
  try {
    console.log('🚀 Starting database seed...');
    
    await seedRoles();
    await seedPrompts();
    
    console.log('✨ Database seeded successfully!');
  } catch (error) {
    console.error('💥 Database seed failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  seedDatabase();
}

export { seedDatabase, seedRoles, seedPrompts };
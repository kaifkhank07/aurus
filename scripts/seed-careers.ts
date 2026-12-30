import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectToDatabase from "../src/lib/mongodb";
import { CareerVacancy } from "../src/models/career-vacancy.model";
import { createBaseSlug } from "../src/lib/slug";
import { CreateCareerVacancyInput } from "../src/types/career-vacancy.types";

const STATIC_CAREER_VACANCIES: CreateCareerVacancyInput[] = [
  {
    title: "Operations Manager",
    team: "Operations",
    location: "Mumbai",
    type: "Full-time",
    salary: {
      min: 60000,
      max: 80000,
      description: "in-hand",
      frequency: "month",
    },
    experience: "7–8 years in hospitality",
    preference: "male",
    summary: "The ease a resident feels is the order someone keeps behind it.",
    remit: [
      "Day-to-day operations across the residence",
      "Vendor and facility management, and operational planning",
      "Resolving operational challenges so the property runs smoothly",
      "Leading and developing on-ground teams",
    ],
    lookFor: [
      "Seven to eight years in the hospitality industry",
      "Experience leading and managing teams",
      "Strong problem-solving, communication and leadership",
    ],
    isActive: true,
  },
  {
    title: "HR Head",
    team: "People",
    location: "Mumbai",
    type: "Full-time",
    salary: {
      min: 1100000,
      max: 1400000,
      description: "CTC",
      frequency: "year",
    },
    experience: "Leadership role",
    preference: "all",
    summary: "The character of a residence is set by whoever shapes its people.",
    remit: [
      "End-to-end HR management and people leadership",
      "Talent acquisition, HR operations and employee relations",
      "Performance management and HR compliance",
      "HR policy, processes and people strategy",
    ],
    lookFor: [
      "An MBA in Human Resources, or equivalent",
      "Strong leadership, communication and stakeholder management",
      "A record of building and managing high-performing teams",
    ],
    isActive: true,
  },
  {
    title: "HR Manager",
    team: "People",
    location: "Mumbai",
    type: "Full-time",
    salary: {
      min: 50000,
      max: 60000,
      description: "",
      frequency: "month",
    },
    experience: "5+ years in HR",
    preference: "all",
    summary: "A residence is only as considered as the people who run it.",
    remit: [
      "Recruitment and the full employee lifecycle, end to end",
      "HR operations, employee relations and performance management",
      "HR policy, compliance and statutory requirements",
      "Partnering with leaders across the organisation",
    ],
    lookFor: [
      "A minimum of five years of relevant HR experience",
      "An MBA in Human Resources, preferred",
      "Strong communication, leadership and stakeholder management",
    ],
    isActive: true,
  },
  {
    title: "Accounts Manager",
    team: "Finance",
    location: "Mumbai",
    type: "Full-time",
    salary: {
      min: 70000,
      max: 80000,
      description: "in-hand",
      frequency: "month",
    },
    experience: "8+ years in accounts and finance",
    preference: "male",
    summary: "The confidence behind every residence is a set of books kept exact.",
    remit: [
      "Financial reporting, reconciliations and month-end close",
      "Vendor payments and expense management",
      "GST, TDS, taxation and statutory compliance",
      "Managing accounts operations and timely compliance",
    ],
    lookFor: [
      "A minimum of eight years in accounting and finance",
      "Strong knowledge of GST, TDS and taxation",
      "Strong analytical, leadership and team-management skills",
    ],
    isActive: true,
  },
  {
    title: "Accounts Executive",
    team: "Finance",
    location: "Mumbai",
    type: "Full-time",
    salary: {
      min: null,
      max: 50000,
      description: "in-hand",
      frequency: "month",
    },
    experience: "4+ years",
    preference: "male",
    summary: "Every bill paid on time is one a resident never has to think about.",
    remit: [
      "Expense management and accounting",
      "Vendor and utility payments",
      "Employee reimbursement processing",
      "Credit card payment and reconciliation",
    ],
    lookFor: [
      "A minimum of four years of relevant experience",
      "Working knowledge of TDS and related compliance",
    ],
    isActive: true,
  },
  {
    title: "Site / Project Engineer",
    team: "Projects",
    location: "Mumbai",
    type: "Full-time",
    salary: {
      min: null,
      max: 60000,
      description: "",
      frequency: "month",
    },
    experience: "5+ years in civil and site works",
    preference: "male",
    summary: "A residence is only as sound as the site that raised it.",
    remit: [
      "Site execution, project coordination and civil works",
      "Site supervision to construction and quality standards",
      "Coordinating contractors, vendors and internal teams",
      "Project planning, monitoring and timely execution",
    ],
    lookFor: [
      "A bachelor’s degree or diploma in Civil Engineering",
      "A minimum of five years of relevant experience",
      "Strong knowledge of construction processes and quality standards",
    ],
    isActive: true,
  },
];

async function seedCareers() {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  try {
    await connectToDatabase();

    for (const item of STATIC_CAREER_VACANCIES) {
      const slug = createBaseSlug(item.title);
      const existing = await CareerVacancy.findOne({ slug }).exec();

      if (!existing) {
        await CareerVacancy.create({
          ...item,
          slug,
        });
        inserted++;
        continue;
      }

      const nextPreference = item.preference ?? "all";
      const nextIsActive = item.isActive ?? true;
      const isSame =
        existing.title === item.title &&
        existing.team === item.team &&
        existing.location === item.location &&
        existing.type === item.type &&
        JSON.stringify(existing.salary) === JSON.stringify(item.salary) &&
        existing.experience === item.experience &&
        existing.preference === nextPreference &&
        existing.summary === item.summary &&
        JSON.stringify(existing.remit) === JSON.stringify(item.remit) &&
        JSON.stringify(existing.lookFor) === JSON.stringify(item.lookFor) &&
        existing.isActive === nextIsActive;

      if (isSame) {
        skipped++;
        continue;
      }

      existing.title = item.title;
      existing.team = item.team;
      existing.location = item.location;
      existing.type = item.type;
      existing.salary = item.salary;
      existing.experience = item.experience;
      existing.preference = nextPreference;
      existing.summary = item.summary;
      existing.remit = item.remit;
      existing.lookFor = item.lookFor;
      existing.isActive = nextIsActive;

      await existing.save();
      updated++;
    }

    console.log(
      `[seed:careers] Completed. Inserted: ${inserted}, Updated: ${updated}, Skipped: ${skipped}`
    );
  } catch (error) {
    console.error("[seed:careers] Failed:", error);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
  }
}

seedCareers();

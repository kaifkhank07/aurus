import mongoose, { Schema, Document, Model } from "mongoose";
import {
  CAREER_PREFERENCES,
  CAREER_SALARY_FREQUENCIES,
  CareerPreference,
  CareerSalary,
} from "@/types/career-vacancy.types";

export interface ICareerVacancyDocument extends Document {
  title: string;
  slug: string;
  team: string;
  location: string;
  type: string;
  salary: CareerSalary;
  experience: string;
  preference: CareerPreference;
  summary: string;
  remit: string[];
  lookFor: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CareerSalarySchema = new Schema<CareerSalary>(
  {
    min: {
      type: Number,
      min: [0, "Minimum salary cannot be negative"],
      default: null,
    },
    max: {
      type: Number,
      min: [0, "Maximum salary cannot be negative"],
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [100, "Salary description cannot exceed 100 characters"],
      default: "",
    },
    frequency: {
      type: String,
      required: [true, "Salary frequency is required"],
      enum: {
        values: CAREER_SALARY_FREQUENCIES,
        message: "Salary frequency must be 'month' or 'year'",
      },
      default: "month",
    },
  },
  { _id: false }
);

const CareerVacancySchema = new Schema<ICareerVacancyDocument>(
  {
    title: {
      type: String,
      required: [true, "Vacancy title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [180, "Slug cannot exceed 180 characters"],
      index: true,
    },
    team: {
      type: String,
      required: [true, "Team is required"],
      trim: true,
      maxlength: [80, "Team cannot exceed 80 characters"],
      index: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: [100, "Location cannot exceed 100 characters"],
      index: true,
    },
    type: {
      type: String,
      required: [true, "Employment type is required"],
      trim: true,
      maxlength: [60, "Employment type cannot exceed 60 characters"],
    },
    salary: {
      type: CareerSalarySchema,
      required: [true, "Salary details are required"],
    },
    experience: {
      type: String,
      required: [true, "Experience is required"],
      trim: true,
      maxlength: [120, "Experience cannot exceed 120 characters"],
    },
    preference: {
      type: String,
      required: true,
      enum: {
        values: CAREER_PREFERENCES,
        message: "Candidate preference must be 'all', 'male', or 'female'",
      },
      default: "all",
    },
    summary: {
      type: String,
      required: [true, "Summary is required"],
      trim: true,
      maxlength: [500, "Summary cannot exceed 500 characters"],
    },
    remit: {
      type: [String],
      required: [true, "Role responsibilities (remit) are required"],
      default: [],
    },
    lookFor: {
      type: [String],
      required: [true, "Requirements (lookFor) are required"],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

CareerVacancySchema.index({ isActive: 1, createdAt: 1 });
CareerVacancySchema.index({ team: 1, isActive: 1 });

export const CareerVacancy: Model<ICareerVacancyDocument> =
  (mongoose.models.CareerVacancy as Model<ICareerVacancyDocument>) ||
  mongoose.model<ICareerVacancyDocument>("CareerVacancy", CareerVacancySchema);

export default CareerVacancy;

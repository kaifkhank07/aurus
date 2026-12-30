import mongoose, { Schema, Document, Model } from "mongoose";
import { IFileOption } from "@/types/general.types";
import {
  CAREER_LEAD_STATUSES,
  CareerLeadStatus,
} from "@/types/career-lead.types";
import "./career-vacancy.model";

export interface ICareerLeadDocument extends Document {
  name: string;
  mobile: string;
  email: string;
  experience: number;
  vacancy?: mongoose.Types.ObjectId | null;
  role: string;
  cv: IFileOption;
  message?: string | null;
  status: CareerLeadStatus;
  remarks?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const CareerCvSchema = new Schema<IFileOption>(
  {
    url: { type: String, trim: true, default: "" },
    publickey: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const CareerLeadSchema = new Schema<ICareerLeadDocument>(
  {
    name: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      maxlength: [20, "Mobile number cannot exceed 20 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      maxlength: [150, "Email cannot exceed 150 characters"],
    },
    experience: {
      type: Number,
      required: [true, "Years of experience is required"],
      min: [0, "Experience cannot be negative"],
      max: [50, "Experience cannot exceed 50 years"],
    },
    vacancy: {
      type: Schema.Types.ObjectId,
      ref: "CareerVacancy",
      default: null,
      index: true,
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      trim: true,
      maxlength: [150, "Role cannot exceed 150 characters"],
      index: true,
    },
    cv: {
      type: CareerCvSchema,
      default: () => ({ url: "", publickey: "" }),
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1500, "Message cannot exceed 1500 characters"],
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: CAREER_LEAD_STATUSES,
        message: "Invalid career lead status",
      },
      default: "new",
      index: true,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [2000, "Remarks cannot exceed 2000 characters"],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

CareerLeadSchema.index({ createdAt: -1 });
CareerLeadSchema.index({ status: 1, createdAt: -1 });
CareerLeadSchema.index({ vacancy: 1, createdAt: -1 });

export const CareerLead: Model<ICareerLeadDocument> =
  (mongoose.models.CareerLead as Model<ICareerLeadDocument>) ||
  mongoose.model<ICareerLeadDocument>("CareerLead", CareerLeadSchema);

export default CareerLead;

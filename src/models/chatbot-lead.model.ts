import mongoose, { Schema, Document, Model } from "mongoose";
import {
  CHATBOT_LEAD_INTENTS,
  CHATBOT_LEAD_STATUSES,
  CHATBOT_MESSAGE_SENDERS,
  CHATBOT_REQUEST_TYPES,
  ChatbotLeadIntent,
  ChatbotLeadStatus,
  ChatbotMessageSender,
  ChatbotRequestType,
} from "@/types/chatbot-lead.types";

export interface IChatbotTranscriptMessage {
  from: ChatbotMessageSender;
  text: string;
  typed: boolean;
  at: Date;
}

export interface IChatbotRequestItem {
  type: ChatbotRequestType;
  residence?: string;
  collegeName?: string;
  moveIn?: string;
  at: Date;
}

export interface IChatbotLeadDocument extends Document {
  sessionId: string;
  name: string;
  number: string;
  city?: string;
  collegeName?: string;
  residence?: string;
  moveIn?: string;
  intent: ChatbotLeadIntent;
  requests: IChatbotRequestItem[];
  transcript: IChatbotTranscriptMessage[];
  lastMessage?: string;
  messageCount: number;
  page?: string;
  status: ChatbotLeadStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IChatbotTranscriptMessage>(
  {
    from: {
      type: String,
      enum: CHATBOT_MESSAGE_SENDERS,
      required: true,
    },
    text: {
      type: String,
      maxlength: [1500, "Transcript message cannot exceed 1500 characters"],
      default: "",
    },
    typed: {
      type: Boolean,
      default: false,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const RequestSchema = new Schema<IChatbotRequestItem>(
  {
    type: {
      type: String,
      enum: CHATBOT_REQUEST_TYPES,
      required: true,
    },
    residence: { type: String, trim: true, maxlength: 120 },
    collegeName: { type: String, trim: true, maxlength: 120 },
    moveIn: { type: String, trim: true, maxlength: 40 },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const ChatbotLeadSchema = new Schema<IChatbotLeadDocument>(
  {
    sessionId: {
      type: String,
      required: [true, "Session ID is required"],
      unique: true,
      trim: true,
      maxlength: [64, "Session ID cannot exceed 64 characters"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    number: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      index: true,
    },
    city: {
      type: String,
      trim: true,
      maxlength: [40, "City cannot exceed 40 characters"],
    },
    collegeName: {
      type: String,
      trim: true,
      maxlength: [120, "College name cannot exceed 120 characters"],
    },
    residence: {
      type: String,
      trim: true,
      maxlength: [120, "Residence cannot exceed 120 characters"],
    },
    moveIn: {
      type: String,
      trim: true,
      maxlength: [40, "Move-in timeframe cannot exceed 40 characters"],
    },
    intent: {
      type: String,
      enum: {
        values: CHATBOT_LEAD_INTENTS,
        message: "Intent must be 'chat', 'callback', or 'visit'",
      },
      default: "chat",
      index: true,
    },
    requests: {
      type: [RequestSchema],
      default: [],
    },
    transcript: {
      type: [MessageSchema],
      default: [],
    },
    lastMessage: {
      type: String,
      trim: true,
      maxlength: [300, "Last message cannot exceed 300 characters"],
    },
    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    page: {
      type: String,
      trim: true,
      maxlength: [300, "Page URL cannot exceed 300 characters"],
    },
    status: {
      type: String,
      enum: {
        values: CHATBOT_LEAD_STATUSES,
        message:
          "Status must be 'new', 'contacted', 'visit_scheduled', 'converted', or 'closed'",
      },
      default: "new",
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, "Notes cannot exceed 2000 characters"],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for admin listing, filtering, and sorting
ChatbotLeadSchema.index({ updatedAt: -1 });
ChatbotLeadSchema.index({ createdAt: -1 });
ChatbotLeadSchema.index({ status: 1, updatedAt: -1 });
ChatbotLeadSchema.index({ intent: 1, updatedAt: -1 });

export const ChatbotLead: Model<IChatbotLeadDocument> =
  (mongoose.models.ChatbotLead as Model<IChatbotLeadDocument>) ||
  mongoose.model<IChatbotLeadDocument>("ChatbotLead", ChatbotLeadSchema);

export default ChatbotLead;

import React from "react";
import ChatbotLeadDetailView from "@/components/admin/chatbot-leads/ChatbotLeadDetailView";

export default async function ChatbotLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ChatbotLeadDetailView leadId={id} />;
}

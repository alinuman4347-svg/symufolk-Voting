import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Celebration } from "@/components/vote/Celebration";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Thank you for voting" };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const voter = await backend.getVoter();
  if (!voter) redirect("/verify");
  if (!voter.hasVoted) redirect("/vote");
  const { new: fresh } = await searchParams;
  return <Celebration fresh={fresh === "1"} firstName={voter.fullName.split(" ")[0] ?? ""} />;
}

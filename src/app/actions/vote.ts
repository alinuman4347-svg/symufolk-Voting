"use server";

import { revalidatePath } from "next/cache";
import { backend } from "@/lib/backend";
import { run } from "@/lib/action";
import { AppError } from "@/lib/types";
import { uuidSchema } from "@/lib/validation";

/** All rules are enforced again on the server and in the database (cast_vote). */
export async function castVoteAction(nomineeId: string) {
  return run(async () => {
    if (!uuidSchema.safeParse(nomineeId).success) throw new AppError("INVALID_NOMINEE");
    const voter = await backend.getVoter();
    if (!voter) throw new AppError("NOT_REGISTERED");
    if (voter.hasVoted) throw new AppError("ALREADY_VOTED");
    if (voter.employeeId === nomineeId) throw new AppError("SELF_VOTE");
    await backend.castVote(nomineeId);
    revalidatePath("/vote");
  });
}

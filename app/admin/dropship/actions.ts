"use server"

import { auth, currentUser } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { convexClient, convexFns } from "@/lib/convex"
import { importAliExpressCandidates } from "@/lib/supplier-catalog"

async function requireAdminIdentity() {
  const { userId } = await auth()
  if (!userId) {
    throw new Error("Unauthorized")
  }
  const user = await currentUser()
  const email = user?.emailAddresses[0]?.emailAddress?.toLowerCase()
  if (!email) {
    throw new Error("Missing admin email")
  }
  return { userId, email }
}

export async function importAliExpressCandidatesAction(formData: FormData) {
  await requireAdminIdentity()
  const raw = formData.get("sourceUrls")?.toString() ?? ""
  const urls = raw
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)

  await importAliExpressCandidates(urls)
  revalidatePath("/admin/dropship")
}

export async function approveCandidateAction(formData: FormData) {
  const { email } = await requireAdminIdentity()
  const candidateId = formData.get("candidateId")?.toString()
  const localProductId = formData.get("localProductId")?.toString()
  const reviewNotes = formData.get("reviewNotes")?.toString() || undefined

  if (!candidateId || !localProductId) {
    throw new Error("Missing candidate approval fields")
  }

  const convex = convexClient()
  await convex.mutation(convexFns.approveCandidate, {
    candidateId,
    localProductId,
    reviewedBy: email,
    reviewNotes,
  })

  revalidatePath("/admin/dropship")
}

export async function denyCandidateAction(formData: FormData) {
  const { email } = await requireAdminIdentity()
  const candidateId = formData.get("candidateId")?.toString()
  const reviewNotes = formData.get("reviewNotes")?.toString() || undefined

  if (!candidateId) {
    throw new Error("Missing candidateId")
  }

  const convex = convexClient()
  await convex.mutation(convexFns.denyCandidate, {
    candidateId,
    reviewedBy: email,
    reviewNotes,
  })

  revalidatePath("/admin/dropship")
}

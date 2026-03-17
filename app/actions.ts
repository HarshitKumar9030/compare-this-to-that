"use server"

import { compareFromUrls, type CompareFromUrlsResult } from "./lib/ai"

export async function compareItems(urlA: string, urlB: string): Promise<{ success: boolean; data?: CompareFromUrlsResult; error?: string }> {
  try {
    const result = await compareFromUrls(urlA, urlB)
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
}
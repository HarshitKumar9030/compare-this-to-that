/**
 * app/lib/ai.ts
 *
 * Core AI + crawler module for "Compare This to That".
 * Uses Gemini 2.0 Flash (set MODEL below) to analyse products and produce
 * structured comparisons.  Includes an SSRF-safe crawler that fetches any
 * Amazon / Flipkart / other e-commerce URL and uses Gemini to extract the
 * structured product data — no third-party HTML parser required.
 *
 * Server-side only (Next.js API routes / Server Actions).
 */

import { GoogleGenAI } from "@google/genai"
import axios, { type AxiosError } from "axios"

// ─── Config ──────────────────────────────────────────────────────────────────

/**
 * Change to "gemini-2.5-flash" etc. when needed.
 * User originally requested "gemini-3-flash"; update here once that model
 * is available in your project.
 */
const MODEL = "gemini-3-flash-preview"

function getApiKey(): string {
    const key = process.env.GEMINI_API_KEY
    if (!key) {
        throw new Error(
            "GEMINI_API_KEY is not set. Add it to your .env.local file."
        )
    }
    return key
}

// Lazy singleton so the key is only resolved at call-time, not at module load.
let _ai: GoogleGenAI | null = null
function getAi(): GoogleGenAI {
    if (!_ai) _ai = new GoogleGenAI({ apiKey: getApiKey() })
    return _ai
}

// ─── Public Types ─────────────────────────────────────────────────────────────

/** Everything you know (or the crawler found) about a single product. */
export interface ProductSpec {
    name: string
    brand?: string
    /** Numeric price in the given currency (e.g. 29999). */
    price?: number
    /** ISO 4217 currency code, e.g. "USD" or "INR". */
    currency?: string
    category?: string
    /** Short human-readable description (≤ 300 chars). */
    description?: string
    /** Key technical specs as key→value pairs. */
    specs?: Record<string, string>
    imageUrl?: string
    productUrl?: string
    /** Aggregate rating on the source site, e.g. 4.5. */
    rating?: number
    reviewCount?: number
}

/** Six-axis score rubric for one product, all values 0–10 (one decimal). */
export interface ProductScore {
    overall: number
    valueForMoney: number
    performance: number
    design: number
    features: number
    durability: number
}

/** Gemini's full analysis for one side of the comparison. */
export interface ComparisonSide {
    product: ProductSpec
    pros: string[]
    cons: string[]
    score: ProductScore
    /** Two-to-three sentence narrative. */
    summary: string
}

/** Full result returned by `compareProducts` / `compareFromUrls`. */
export interface ComparisonResult {
    productA: ComparisonSide
    productB: ComparisonSide
    /** Which product wins, or "tie". */
    winner: "A" | "B" | "tie"
    /** Display name of the winner, or "Tie". */
    winnerName: string
    /** Three-to-five sentence verdict explaining the decision. */
    verdict: string
    useCases: {
        /** Situations where Product A is the smarter purchase. */
        chooseA: string[]
        /** Situations where Product B is the smarter purchase. */
        chooseB: string[]
    }
    /** Inferred product category (e.g. "Smartphones", "Laptops"). */
    category: string
    comparedAt: string
}

export type SupportedPlatform = "amazon" | "flipkart" | "other"

/** Returned by `crawlProduct`. */
export interface CrawlResult {
    product: ProductSpec
    platform: SupportedPlatform
    rawUrl: string
    crawledAt: string
}

// ─── Internal Helpers ─────────────────────────────────────────────────────────

/** Strip all HTML tags, collapse whitespace, decode common entities. */
function stripHtml(html: string): string {
    return html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s{2,}/g, " ")
        .trim()
}

/** Hard-cap text sent to Gemini to stay well within the context window. */
function truncate(text: string, maxChars = 14_000): string {
    return text.length > maxChars
        ? text.slice(0, maxChars) + "\n[… truncated]"
        : text
}

function detectPlatform(url: string): SupportedPlatform {
    const lower = url.toLowerCase()
    if (/amazon\.(com|in|co\.uk|de|fr|ca|com\.au|com\.br|co\.jp)/.test(lower))
        return "amazon"
    if (/flipkart\.com/.test(lower)) return "flipkart"
    return "other"
}

/**
 * Extract the first JSON object or array from a Gemini response string.
 * When `responseMimeType: "application/json"` is set the model returns raw
 * JSON, but we defend against the occasional markdown fence anyway.
 */
function extractJson(text: string): string {
    // Remove markdown fences if present
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
    if (fenced) return fenced[1].trim()

    // Find the outermost JSON object or array
    const objectStart = text.indexOf("{")
    const arrayStart = text.indexOf("[")
    const start =
        objectStart === -1
            ? arrayStart
            : arrayStart === -1
              ? objectStart
              : Math.min(objectStart, arrayStart)

    if (start === -1) throw new Error("No JSON found in Gemini response")

    const opener = text[start] === "{" ? ["{", "}"] : ["[", "]"]
    let depth = 0
    let end = start
    for (let i = start; i < text.length; i++) {
        if (text[i] === opener[0]) depth++
        else if (text[i] === opener[1]) {
            depth--
            if (depth === 0) {
                end = i
                break
            }
        }
    }
    return text.slice(start, end + 1)
}

/** Call Gemini and return the raw text response. */
async function callGemini(prompt: string): Promise<string> {
    const response = await getAi().models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
            temperature: 0.3,
            responseMimeType: "application/json",
        },
    })
    const text = response.text
    if (!text?.trim()) throw new Error("Gemini returned an empty response.")
    return text
}

/** Call Gemini and parse the response as `T`. */
async function callGeminiJson<T>(prompt: string): Promise<T> {
    const raw = await callGemini(prompt)
    try {
        return JSON.parse(extractJson(raw)) as T
    } catch (err) {
        throw new Error(
            `Failed to parse Gemini JSON response: ${(err as Error).message}\n\nRaw response:\n${raw.slice(0, 500)}`
        )
    }
}

// ─── SSRF Guard ───────────────────────────────────────────────────────────────

const BLOCKED_HOSTNAMES = /^(localhost|0\.0\.0\.0)$/i
const BLOCKED_PREFIXES = ["127.", "10.", "192.168.", "172.16.", "169.254.", "::1", "fc00:", "fd"]

function assertSafeUrl(raw: string): URL {
    let url: URL
    try {
        url = new URL(raw)
    } catch {
        throw new Error(`Invalid URL: "${raw}"`)
    }
    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.")
    }
    const h = url.hostname.toLowerCase()
    if (BLOCKED_HOSTNAMES.test(h) || BLOCKED_PREFIXES.some((p) => h.startsWith(p))) {
        throw new Error(
            "Crawling internal or private IP addresses is not permitted."
        )
    }
    return url
}

// ─── Crawler ─────────────────────────────────────────────────────────────────

const BROWSER_HEADERS = {
    "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Cache-Control": "no-cache",
}

type RawExtracted = Omit<ProductSpec, "productUrl" | "imageUrl">

const EXTRACT_SCHEMA = `{
  "name": "string — full product title",
  "brand": "string | null",
  "price": "number | null — numeric value only",
  "currency": "string | null — ISO 4217 code e.g. USD, INR",
  "category": "string | null — e.g. Smartphones, Laptops",
  "description": "string | null — max 250 chars plain text summary",
  "specs": { "<key>": "<value>" },
  "rating": "number | null — e.g. 4.5",
  "reviewCount": "number | null"
}`

/**
 * Fetch any e-commerce URL, extract structured product data using Gemini,
 * and return a `CrawlResult`.
 *
 * Supports Amazon, Flipkart, and generic product pages.
 */
export async function crawlProduct(url: string): Promise<CrawlResult> {
    const safeUrl = assertSafeUrl(url)
    const platform = detectPlatform(url)

    // Fetch raw HTML
    let html: string
    try {
        const { data } = await axios.get<string>(safeUrl.toString(), {
            headers: BROWSER_HEADERS,
            timeout: 20_000,
            maxRedirects: 5,
            responseType: "text",
        })
        html = data
    } catch (err) {
        const e = err as AxiosError
        const status = e.response?.status
        const msg = status
            ? `HTTP ${status} from ${safeUrl.hostname}`
            : e.message ?? "Network error"
        throw new Error(`Failed to fetch product page: ${msg}`)
    }

    const pageText = truncate(stripHtml(html))

    const platformHint =
        platform === "amazon"
            ? "This is an Amazon product listing page."
            : platform === "flipkart"
              ? "This is a Flipkart product listing page."
              : "This is an e-commerce product listing page."

    const prompt = `${platformHint}

Extract product information from the page text below and return ONLY a valid JSON object matching this exact schema (use null for any field you cannot find):

${EXTRACT_SCHEMA}

--- PAGE TEXT ---
${pageText}
--- END ---`

    const extracted = await callGeminiJson<RawExtracted>(prompt)

    if (!extracted.name?.trim()) {
        throw new Error(
            "Could not extract a product name from the page. The URL may require a login or be bot-protected."
        )
    }

    return {
        product: {
            ...extracted,
            productUrl: safeUrl.toString(),
        },
        platform,
        rawUrl: url,
        crawledAt: new Date().toISOString(),
    }
}

// ─── Comparison ───────────────────────────────────────────────────────────────

type GeminiComparisonPayload = {
    productA: Omit<ComparisonSide, "product">
    productB: Omit<ComparisonSide, "product">
    winner: "A" | "B" | "tie"
    winnerName: string
    verdict: string
    useCases: { chooseA: string[]; chooseB: string[] }
    category: string
}

const COMPARISON_SCHEMA = `{
  "productA": {
    "pros": ["string — clear benefit"],
    "cons": ["string — clear drawback"],
    "score": {
      "overall": 0-10,
      "valueForMoney": 0-10,
      "performance": 0-10,
      "design": 0-10,
      "features": 0-10,
      "durability": 0-10
    },
    "summary": "2-3 sentence narrative for Product A"
  },
  "productB": {
    "pros": ["..."],
    "cons": ["..."],
    "score": {
      "overall": 0-10,
      "valueForMoney": 0-10,
      "performance": 0-10,
      "design": 0-10,
      "features": 0-10,
      "durability": 0-10
    },
    "summary": "2-3 sentence narrative for Product B"
  },
  "winner": "A" | "B" | "tie",
  "winnerName": "display name of the winner, or 'Tie'",
  "verdict": "3-5 sentence detailed explanation of the decision",
  "useCases": {
    "chooseA": ["scenario where A is the better buy"],
    "chooseB": ["scenario where B is the better buy"]
  },
  "category": "detected product category"
}`

/**
 * Ask Gemini to compare two products and return a full `ComparisonResult`.
 *
 * @param productA - Spec object for the first product.
 * @param productB - Spec object for the second product.
 */
export async function compareProducts(
    productA: ProductSpec,
    productB: ProductSpec
): Promise<ComparisonResult> {
    if (!productA.name?.trim()) throw new Error("Product A must have a name.")
    if (!productB.name?.trim()) throw new Error("Product B must have a name.")

    const prompt = `You are an expert, unbiased consumer product analyst. Compare the two products below thoroughly.

Return ONLY a valid JSON object matching this exact schema. All score values must be numbers between 0 and 10 with one decimal place. Provide 3–6 pros and cons each. The "chooseA" and "chooseB" arrays should have 2–4 items each.

SCHEMA:
${COMPARISON_SCHEMA}

--- PRODUCT A ---
${JSON.stringify(productA, null, 2)}

--- PRODUCT B ---
${JSON.stringify(productB, null, 2)}
---`

    const payload = await callGeminiJson<GeminiComparisonPayload>(prompt)

    // Validate required top-level keys
    for (const key of ["productA", "productB", "winner", "verdict", "useCases"] as const) {
        if (!(key in payload)) {
            throw new Error(
                `Gemini response is missing required field: "${key}". Try again.`
            )
        }
    }

    return {
        ...payload,
        productA: { ...payload.productA, product: productA },
        productB: { ...payload.productB, product: productB },
        comparedAt: new Date().toISOString(),
    }
}

// ─── Convenience: Compare directly from URLs ─────────────────────────────────

export interface CompareFromUrlsResult {
    comparison: ComparisonResult
    crawlA: CrawlResult
    crawlB: CrawlResult
}

/**
 * One-shot: crawl both URLs in parallel, then compare.
 * Throws if either crawl or the comparison fails.
 */
export async function compareFromUrls(
    urlA: string,
    urlB: string
): Promise<CompareFromUrlsResult> {
    const [crawlA, crawlB] = await Promise.all([
        crawlProduct(urlA),
        crawlProduct(urlB),
    ])

    const comparison = await compareProducts(crawlA.product, crawlB.product)
    return { comparison, crawlA, crawlB }
}


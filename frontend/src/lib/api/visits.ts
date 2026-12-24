import { z } from "zod";
import { type VisitSummary, visitSummarySchema } from "@/types/content";
import { apiGet, apiPost } from "./client";

const responseSchema = z.object({ data: visitSummarySchema });

/** 来場者数を取得する。毎回変わるのでキャッシュしない */
export async function getVisits(): Promise<VisitSummary> {
  const { data } = await apiGet("/visits", responseSchema, {
    tags: [],
    revalidate: 0,
  });
  return data;
}

/** 今日の来場者数を 1 増やし、増えた後の数を返す */
export async function countVisit({
  clientIp,
}: {
  clientIp?: string | null;
} = {}): Promise<VisitSummary> {
  const { data } = await apiPost("/visits", {}, responseSchema, { clientIp });
  return data;
}

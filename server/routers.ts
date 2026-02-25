import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  getYearlyData,
  getRankingByAP,
  getQuarterlyData,
  getMonthlyData,
  getRankingByHorta,
  getRankingByPercapta,
  getAllHortas,
  getHortaDetails,
  AP_NAMES,
  type HortaData,
  type HortaType,
} from "./sheets";

function getAvailableYears(): number[] {
  return [2023, 2024, 2025, 2026];
}

// Input schema for year and type filter
const yearFilterInput = z.object({
  year: z.number().min(2020).max(2030).default(2024),
  tipo: z.enum(["Escolar", "Comunitária", "Todas"]).optional(),
});

// Helper function to get yearly comparison
async function getYearlyComparison(tipo?: HortaType) {
  const years = getAvailableYears();
  const results = [];
  
  for (const year of years) {
    const data = await getYearlyData(year, tipo);
    if (data) {
      results.push({
        year,
        totalKg: data.totalKg,
        totalHortas: data.totalHortas,
      });
    }
  }
  
  return results.sort((a, b) => a.year - b.year);
}

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Production data endpoints (protected - requires login)
  production: router({
    // Get available years
    availableYears: protectedProcedure.query(() => {
      return getAvailableYears();
    }),

    // Get annual production summary
    annual: protectedProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getYearlyData(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get production by AP
    byAP: protectedProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getRankingByAP(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get quarterly production
    quarterly: protectedProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getQuarterlyData(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get monthly production
    monthly: protectedProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getMonthlyData(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get top producing hortas
    topHortas: protectedProcedure
      .input(z.object({ 
        limit: z.number().min(1).max(100).default(10),
        year: z.number().min(2020).max(2030).default(2024),
        tipo: z.enum(["Escolar", "Comunitária", "Todas"]).optional(),
      }))
      .query(async ({ input }) => {
        return await getRankingByHorta(input.year, input.tipo as HortaType, input.limit);
      }),

    // Get AP names mapping
    apNames: publicProcedure.query(() => {
      return AP_NAMES;
    }),

    // Get horta details by name
    hortaDetails: protectedProcedure
      .input(z.object({ 
        nome: z.string(),
        year: z.number().min(2020).max(2030).default(2024),
      }))
      .query(async ({ input }) => {
        return await getHortaDetails(input.nome, input.year);
      }),

    // Get all hortas for listing
    allHortas: protectedProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getAllHortas(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get ranking by per capita production
    rankingByPercapta: protectedProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).default(20),
        year: z.number().min(2020).max(2030).default(2025),
        tipo: z.enum(["Escolar", "Comunit\u00e1ria", "Todas"]).optional(),
      }))
      .query(async ({ input }) => {
        return await getRankingByPercapta(input.year, input.tipo as HortaType, input.limit);
      }),

    // Get yearly comparison across all available years
    yearlyComparison: protectedProcedure
      .input(z.object({
        tipo: z.enum(["Escolar", "Comunitária", "Todas"]).optional(),
      }).optional())
      .query(async ({ input }) => {
        return await getYearlyComparison(input?.tipo as HortaType);
      }),
  }),

  // Demo endpoints (public - no login required)
  demo: router({
    // Get available years
    availableYears: publicProcedure.query(() => {
      return getAvailableYears();
    }),

    // Get demo annual production summary
    annual: publicProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getYearlyData(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get demo production by AP
    byAP: publicProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getRankingByAP(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get demo quarterly production
    quarterly: publicProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getQuarterlyData(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get demo monthly production
    monthly: publicProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getMonthlyData(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get demo top producing hortas
    topHortas: publicProcedure
      .input(z.object({ 
        limit: z.number().min(1).max(100).default(10),
        year: z.number().min(2020).max(2030).default(2024),
        tipo: z.enum(["Escolar", "Comunitária", "Todas"]).optional(),
      }))
      .query(async ({ input }) => {
        return await getRankingByHorta(input.year, input.tipo as HortaType, input.limit);
      }),

    // Get horta details by name (public for demo)
    hortaDetails: publicProcedure
      .input(z.object({ 
        nome: z.string(),
        year: z.number().min(2020).max(2030).default(2024),
      }))
      .query(async ({ input }) => {
        return await getHortaDetails(input.nome, input.year);
      }),

    // Get all hortas for listing
    allHortas: publicProcedure
      .input(yearFilterInput.optional())
      .query(async ({ input }) => {
        return await getAllHortas(input?.year || 2024, input?.tipo as HortaType);
      }),

    // Get ranking by per capita production (public)
    rankingByPercapta: publicProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).default(20),
        year: z.number().min(2020).max(2030).default(2025),
        tipo: z.enum(["Escolar", "Comunit\u00e1ria", "Todas"]).optional(),
      }))
      .query(async ({ input }) => {
        return await getRankingByPercapta(input.year, input.tipo as HortaType, input.limit);
      }),

    // Get yearly comparison
    yearlyComparison: publicProcedure
      .input(z.object({
        tipo: z.enum(["Escolar", "Comunitária", "Todas"]).optional(),
      }).optional())
      .query(async ({ input }) => {
        return await getYearlyComparison(input?.tipo as HortaType);
      }),
  }),
});

export type AppRouter = typeof appRouter;

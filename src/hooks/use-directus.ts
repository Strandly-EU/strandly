import { useQuery } from "@tanstack/react-query";
import { directusApi } from "@/lib/directus";

export const usePwaStylists = () =>
  useQuery({
    queryKey: ["pwa-stylists"],
    queryFn: () => directusApi.fetchStylists(),
    staleTime: 5 * 60 * 1000,
  });

export const usePwaFeaturedStylists = () =>
  useQuery({
    queryKey: ["pwa-featured-stylists"],
    queryFn: () => directusApi.fetchFeaturedStylists(),
    staleTime: 5 * 60 * 1000,
  });

export const usePwaStylist = (id: string) =>
  useQuery({
    queryKey: ["pwa-stylist", id],
    queryFn: () => directusApi.fetchStylist(id),
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  });

export const usePwaServices = (id: string) =>
  useQuery({
    queryKey: ["pwa-services", id],
    queryFn: () => directusApi.fetchServices(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const usePwaReviews = (id: string) =>
  useQuery({
    queryKey: ["pwa-reviews", id],
    queryFn: () => directusApi.fetchReviews(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const usePwaSkills = (ids: number[] | undefined) =>
  useQuery({
    queryKey: ["pwa-skills", ids?.join(",") || "none"],
    queryFn: () => directusApi.fetchSkillsByIds(ids || []),
    enabled: Array.isArray(ids) && ids.length > 0,
    staleTime: 60 * 60 * 1000,
  });


